"use client";

import NumberFlow, { NumberFlowGroup, type Format } from "@number-flow/react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./stat.css";

/*
 * Stat: a headline number with its change and its recent shape.
 *
 * When the value changes (a filter, a refresh), the digits roll to the new
 * number in tabular figures, so nothing beside them shifts. The change arrow is
 * one arrow that tilts: up for a rise, down for a fall, level for no change. It
 * turns on a soft spring rather than being swapped for another icon. The
 * sparkline draws itself once, the first time it is seen; after that a new
 * series reshapes the line in place.
 *
 * The visual parts are hidden from assistive technology. A single sentence
 * ("Revenue: £48,210, up 12.4% on last month") stands in for them, and with
 * `live` it is announced politely when it changes.
 */

/** --moon-ease-quiet (off at once, a long settle) and --moon-ease-turn (a pen: soft at both ends). */
const QUIET = [0.2, 0.8, 0.12, 1] as const;
const TURN = [0.5, 0, 0.12, 1] as const;
/** The digit roll: a deliberate change, so it takes its time. */
const ROLL = { duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
const FADE = { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

/** The sign is written beside it: a hyphen is too short to be a minus. */
const CHANGE_FORMAT: Format = { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1 };

export type SparklineProps = Omit<ComponentProps<"div">, "children"> & {
  data: number[];
};

/**
 * A small line of recent values. It fills its box (set the height with a
 * class) and draws itself once, the first time it scrolls into view.
 */
export function Sparkline({ data, className, ...props }: SparklineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = `sp${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion() ?? false;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s && s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { d, under, end } = useMemo(() => {
    const w = size?.w ?? 100;
    const h = size?.h ?? 32;
    const pad = 3; // room for the stroke and the end dot
    if (data.length < 2) return { d: `M0 ${h / 2}L${w} ${h / 2}`, under: "", end: { x: w, y: h / 2 } };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const pts = data.map((v, i) => ({ x: 0.5 + (i / (data.length - 1)) * (w - pad - 0.5), y: pad + (1 - (v - min) / span) * (h - pad * 2) }));
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");
    const end = pts[pts.length - 1]!;
    return { d: line, under: `${line}L${end.x.toFixed(2)} ${h}L0.5 ${h}Z`, end };
  }, [data, size]);
  const drawn = (seen || reduced) && !!size;
  // a resize re-lays the line at once; only a change of data moves it
  const prevData = useRef(data);
  const moving = prevData.current !== data;
  useEffect(() => {
    prevData.current = data;
  }, [data]);
  const reshape = { duration: reduced || !moving ? 0 : 0.64, ease: TURN };
  return (
    <div ref={ref} aria-hidden data-slot="moon-sparkline" className={cn("moon-stat-spark", className)} {...props}>
      {size && (
        <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="absolute inset-0 overflow-visible">
          <defs>
            <linearGradient id={uid} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={0} y2={size.h}>
              <stop className="moon-stat-spark-ground" offset={0} />
              <stop className="moon-stat-spark-ground" offset={1} stopOpacity={0} />
            </linearGradient>
          </defs>
          {under && (
            <motion.path
              fill={`url(#${uid})`}
              initial={reduced ? false : { opacity: 0, d: under }}
              animate={{ opacity: drawn ? 1 : 0, d: under }}
              transition={{ opacity: { duration: 0.7, ease: QUIET, delay: drawn && !reduced ? 0.5 : 0 }, d: reshape }}
            />
          )}
          <motion.path
            className="moon-stat-spark-line"
            initial={reduced ? false : { pathLength: 0, d }}
            animate={{ pathLength: drawn ? 1 : 0, d }}
            transition={{ pathLength: { duration: 1.1, ease: TURN }, d: reshape }}
          />
        </svg>
      )}
      {/* the latest value: lands once the line has drawn up to it */}
      {size && (
        <motion.span
          className="moon-stat-spark-dot"
          initial={reduced ? false : { opacity: 0, scale: 0.6, x: end.x, y: end.y }}
          animate={{ opacity: drawn ? 1 : 0, scale: drawn ? 1 : 0.6, x: end.x, y: end.y }}
          transition={{
            opacity: { duration: 0.36, ease: QUIET, delay: drawn && !reduced ? 0.8 : 0 },
            scale: { duration: 0.36, ease: QUIET, delay: drawn && !reduced ? 0.8 : 0 },
            x: reshape,
            y: reshape,
          }}
        />
      )}
    </div>
  );
}

export type StatProps = Omit<ComponentProps<"div">, "children"> & {
  /** What is measured, such as "Revenue". */
  label: string;
  value: number;
  /** Intl number format for the value, such as { style: "currency", currency: "GBP" }. */
  format?: Format;
  locale?: string;
  /** Change as a fraction: 0.124 is +12.4%. Leave out to hide the change line. */
  change?: number;
  /** What it changed from, as it is read after the figure: "on last month". */
  period?: string;
  /** Recent values for the sparkline, oldest first. */
  data?: number[];
  /** Lower is better (costs, churn): a fall reads as good. The arrow still points the way the number went. */
  invert?: boolean;
  /** Announce the summary politely when it changes. */
  live?: boolean;
  /** Roll the digits to a new value. On by default; turn it off while the value follows a drag, so it can be read. */
  animated?: boolean;
};

/**
 * A headline number: label, value, change and sparkline. The value rolls when
 * it changes; the arrow tilts with the sign; the sparkline draws once.
 */
export function Stat({ label, value, format, locale, change, period, data, invert, live, animated = true, className, ...props }: StatProps) {
  const reduced = useReducedMotion() ?? false;
  /** A change too small to be written is none. */
  const tenths = Math.round((change ?? 0) * 1000);
  const trend = tenths === 0 ? "flat" : tenths > 0 ? "up" : "down";
  const tone = trend === "flat" ? "neutral" : (trend === "up") !== !!invert ? "positive" : "negative";

  const summary = useMemo(() => {
    const v = new Intl.NumberFormat(locale, format).format(value);
    if (change == null) return `${label}: ${v}.`;
    const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(Math.abs(change));
    const how = trend === "flat" ? "unchanged" : `${trend} ${pct}`;
    return `${label}: ${v}, ${how}${period ? ` ${period}` : ""}.`;
  }, [label, value, format, locale, change, period, trend]);

  return (
    <div data-slot="moon-stat" data-trend={trend} data-tone={tone} className={cn("moon-stat", className)} {...props}>
      <p aria-hidden className="moon-stat-label">
        {label}
      </p>
      <NumberFlowGroup>
        <div aria-hidden className="moon-stat-value">
          <NumberFlow value={value} format={format} locales={locale} animated={animated && !reduced} transformTiming={ROLL} spinTiming={ROLL} opacityTiming={FADE} />
        </div>
        {change != null && (
          <p aria-hidden className="moon-stat-change">
            <span className="moon-stat-arrow">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </span>
            <NumberFlow
              value={Math.abs(change)}
              prefix={trend === "flat" ? "" : trend === "up" ? "+" : "−"}
              format={CHANGE_FORMAT}
              locales={locale}
              animated={animated && !reduced}
              transformTiming={ROLL}
              spinTiming={ROLL}
              opacityTiming={FADE}
              className="moon-stat-delta"
            />
            {period && <span className="moon-stat-period">{period}</span>}
          </p>
        )}
      </NumberFlowGroup>
      {data && data.length > 1 && <Sparkline data={data} className="mt-4 h-8" />}
      <span className="sr-only" aria-live={live ? "polite" : undefined} aria-atomic={live ? true : undefined}>
        {summary}
      </span>
    </div>
  );
}
