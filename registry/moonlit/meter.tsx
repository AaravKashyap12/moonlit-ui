"use client";

import { Meter as BaseMeter } from "@base-ui/react/meter";
import NumberFlow, { type Format } from "@number-flow/react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./meter.css";

/*
 * Capacity meter, printed as one ink bar.
 *
 * Each share of the capacity is set in its own texture: solid ink, a dashed
 * rule or a hatch. What is left stays bare paper inside a hairline. A fine
 * rule marks the threshold. Texture is never the only cue: the legend names
 * every segment with its value, and "used / capacity" is printed in figures.
 *
 * The first time the meter is seen, the segments are laid down left to right,
 * each growing from its own start edge, 70 ms apart (640 ms, soft at both ends).
 * After that a new value moves the boundaries (520 ms) and the figures roll with
 * them.
 * Segments are clipped, never scaled, so the textures don't stretch, and every
 * change is a transition, so a value that changes mid-move turns from where it
 * is. Under reduced motion the meter is still.
 */

export type MeterPattern = "solid" | "dashed" | "hatched";

export type MeterSegment = {
  /** Stable key. Defaults to the label. */
  id?: string;
  label: string;
  value: number;
  /** The texture it is printed in. Defaults by position: solid, dashed, hatched. */
  pattern?: MeterPattern;
};

export type MeterProps = {
  /** Names the meter. */
  label: React.ReactNode;
  segments: MeterSegment[];
  /** The capacity. */
  max: number;
  /** A mark on the bar, e.g. a warning level. Passing it is announced in words, not only by colour. */
  threshold?: { value: number; label: string };
  /** Number format for every figure (Intl.NumberFormat options; notation "standard" or "compact"). */
  format?: Format;
  /** Printed after "used / capacity" and in the spoken value, e.g. "GB". */
  unit?: string;
  locale?: Intl.LocalesArgument;
  /** Legend label for the space left. Default "Free". */
  remainingLabel?: string;
  /** Grow the segments in the first time the meter is seen. Default true. */
  entrance?: boolean;
  className?: string;
};

const PATTERNS: MeterPattern[] = ["solid", "dashed", "hatched"];
/** Paper left between two segments, in px. */
const GAP = 2;
const STAGGER = 70;
/** Follows --moon-tempo-drift in meter.css. */
const GROW = 640;
const ROLL = { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

/** A small sample of a segment's texture, for the legend. */
export function MeterSwatch({ pattern, className }: { pattern: MeterPattern | "remaining"; className?: string }) {
  return <span aria-hidden data-slot="moon-meter-swatch" data-pattern={pattern} className={cn("moon-meter-swatch", className)} />;
}

/**
 * A capacity meter with a breakdown. The bar is a `role="meter"` (Base UI
 * Meter) whose spoken value is "172.4 of 200 GB used"; the legend beside it is
 * a plain list of each segment and its value, plus what is left.
 */
export function Meter({
  label,
  segments,
  max,
  threshold,
  format,
  unit,
  locale,
  remainingLabel = "Free",
  entrance = true,
  className,
}: MeterProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const seen = useInView(ref, { once: true, amount: 0.6 });

  // entrance: "idle" until first seen, then "growing" (staggered), then "settled" (no stagger)
  const [phase, setPhase] = useState<"idle" | "growing" | "settled">(entrance ? "idle" : "settled");
  useEffect(() => {
    if (phase !== "idle") return;
    if (reduced) {
      setPhase("settled");
      return;
    }
    if (!seen) return;
    // one frame at the start state so the transition has somewhere to come from
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setPhase("growing")));
    return () => cancelAnimationFrame(raf);
  }, [phase, seen, reduced]);
  useEffect(() => {
    if (phase !== "growing") return;
    const t = window.setTimeout(() => setPhase("settled"), GROW + STAGGER * segments.length + 40);
    return () => window.clearTimeout(t);
  }, [phase, segments.length]);

  const fmt = useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  // rounded, so float sums never reach the spoken value ("172.40000000000003")
  const used = Math.round(segments.reduce((s, x) => s + Math.max(0, x.value), 0) * 1e6) / 1e6;
  const remaining = Math.max(0, max - used);
  const over = used > max;

  // segment boundaries as fractions of the capacity; past capacity they share the bar in proportion
  const scale = max > 0 ? Math.max(max, used) : 1;
  let at = 0;
  const laid = segments.map((s, i) => {
    const start = at / scale;
    at += Math.max(0, s.value);
    return { ...s, key: s.id ?? s.label, pattern: s.pattern ?? PATTERNS[i % PATTERNS.length], start, end: at / scale };
  });

  const crossed = threshold != null && used >= threshold.value;
  const tPct = threshold ? Math.min(1, Math.max(0, threshold.value / scale)) : 0;
  const unitText = unit ? ` ${unit}` : "";
  const spoken = `${fmt.format(used)} of ${fmt.format(max)}${unitText} used${over ? ", over capacity" : ""}${
    crossed ? `, ${threshold.label} passed` : ""
  }`;

  return (
    <div
      ref={ref}
      data-slot="moon-meter"
      data-phase={phase}
      role="group"
      aria-labelledby={labelId}
      className={cn("grid w-full gap-3", className)}
    >
      <div className="flex min-w-0 items-baseline justify-between gap-4">
        <span id={labelId} data-slot="moon-meter-label" className="min-w-0 truncate text-sm font-medium text-foreground">
          {label}
        </span>
        <span data-slot="moon-meter-value" aria-hidden className="flex shrink-0 items-baseline gap-1 text-sm text-muted-foreground tabular-nums">
          <NumberFlow
            value={used}
            format={format}
            locales={locale as Intl.LocalesArgument}
            animated={!reduced}
            transformTiming={ROLL}
            spinTiming={ROLL}
            className="font-medium text-foreground"
          />
          <span>
            / {fmt.format(max)}
            {unitText}
          </span>
        </span>
      </div>

      <BaseMeter.Root
        value={Math.min(used, max)}
        min={0}
        max={max}
        aria-labelledby={labelId}
        aria-valuetext={spoken}
        data-slot="moon-meter-bar"
        className="meter-bar relative"
      >
        <div aria-hidden className="moon-meter-track">
          <div className="moon-meter-lane">
          {laid.map((s, i) => (
            <span
              key={s.key}
              data-slot="moon-meter-segment"
              data-pattern={s.pattern}
              className="moon-meter-segment"
              style={
                {
                  "--start": `${(s.start * 100).toFixed(3)}%`,
                  "--end": `${(s.end * 100).toFixed(3)}%`,
                  "--gap": `${i === laid.length - 1 && remaining === 0 ? 0 : GAP}px`,
                  "--delay": `${i * STAGGER}ms`,
                } as React.CSSProperties
              }
            />
          ))}
          {threshold && (
            <span
              data-slot="moon-meter-threshold"
              data-crossed={crossed || undefined}
              className="moon-meter-threshold"
              style={{ left: `${(tPct * 100).toFixed(3)}%` }}
            />
          )}
          </div>
        </div>
      </BaseMeter.Root>

      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[13px]/[18px] text-muted-foreground">
        <span data-slot="moon-meter-remaining" className="tabular-nums">
          {over ? (
            <span className="text-foreground">
              {fmt.format(used - max)}
              {unitText} over capacity
            </span>
          ) : (
            <>
              {fmt.format(remaining)}
              {unitText} left
            </>
          )}
        </span>
        {threshold && (
          <span data-slot="moon-meter-threshold-label" className={cn("flex items-center gap-1.5", crossed && "text-foreground")}>
            <span aria-hidden className="moon-meter-threshold-key" />
            <span>
              {threshold.label}
              {crossed ? " passed" : ""}
            </span>
            <span className="tabular-nums">
              {fmt.format(threshold.value)}
              {unitText}
            </span>
          </span>
        )}
      </div>

      <ul data-slot="moon-meter-legend" aria-label="Breakdown" className="grid gap-x-6 gap-y-1.5 border-t border-border pt-3 sm:grid-cols-2">
        {laid.map((s) => (
          <li key={s.key} className="flex min-w-0 items-center gap-2.5 text-[13px]/[18px]">
            <MeterSwatch pattern={s.pattern} />
            <span className="min-w-0 flex-1 truncate text-foreground">{s.label}</span>
            <span className="inline-flex shrink-0 items-baseline gap-[0.25em] text-muted-foreground tabular-nums">
              <NumberFlow
                value={s.value}
                format={format}
                locales={locale as Intl.LocalesArgument}
                animated={!reduced}
                transformTiming={ROLL}
                spinTiming={ROLL}
              />
              {unit && <span>{unit}</span>}
            </span>
          </li>
        ))}
        <li className="flex min-w-0 items-center gap-2.5 text-[13px]/[18px]">
          <MeterSwatch pattern="remaining" />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{remainingLabel}</span>
          <span className="inline-flex shrink-0 items-baseline gap-[0.25em] text-muted-foreground tabular-nums">
            <NumberFlow
              value={remaining}
              format={format}
              locales={locale as Intl.LocalesArgument}
              animated={!reduced}
              transformTiming={ROLL}
              spinTiming={ROLL}
            />
            {unit && <span>{unit}</span>}
          </span>
        </li>
      </ul>
    </div>
  );
}
