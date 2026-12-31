"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./slider.css";

/*
 * Slider, set as a composing rule.
 *
 * The track is a printer's rule: minor and major ticks spaced by unit,
 * thinned out when the rule gets narrow so it never turns to a grey smear.
 * Ticks up to the value carry a little more ink. The thumb is a light paper
 * slip with a fine index line and a small edge, and the value reads above
 * in tabular mono. Pointer and keys move it at once; nothing eases.
 *
 * The wake: when the hand moves the thumb, the few ticks it has just passed
 * rise 2–4 px (more for a faster sweep) at once and sink back slowly, so a
 * sweep leaves a short trail behind it, 480 ms long.
 * Keys, assistive input and reduced motion get no wake.
 */

/** Ticks closer than this (px) are thinned out. */
const MIN_PITCH = 5;
/** Numerals closer than this (px) are thinned out. */
const MIN_LABEL_PITCH = 32;

/* ---- the wake ---- */
/** Printed tick heights (px), matching registry/styles/slider.css. */
const TICK_H = { minor: 6, half: 9, major: 13 } as const;
/** Share of the lift for the ticks just passed, nearest the thumb first: at most four rise. */
const WAKE = [1, 0.72, 0.48, 0.28];
/** Lift in px: 2 for a slow move, up to 4 for a fast sweep (thumb speed in px/ms, clamped). */
const liftFor = (speed: number) => 2 + 2 * Math.min(1, Math.max(0, (speed - 0.1) / 1.4));
/** Rise with the hand, then sink back into the rule on a long, soft tail: 60 + 420 = 480 ms. */
const RISE = 60;
const SETTLE = 420;
type Wave = { from: number; amp: number; t0: number; h: number };
function liftAt(w: Wave, t: number) {
  const e = Math.max(0, t - w.t0);
  if (e < RISE) return w.from + (w.amp - w.from) * (1 - (1 - e / RISE) ** 3);
  const p = Math.min(1, (e - RISE) / SETTLE);
  // a soft start off the peak, then a tail: slowest as it meets the rule
  return w.amp * 0.5 * (1 + Math.cos(Math.PI * (1 - (1 - p) ** 1.8)));
}

export type SliderProps = Omit<React.ComponentProps<typeof BaseSlider.Root>, "value" | "defaultValue" | "onValueChange"> & {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: BaseSlider.Root.ChangeEventDetails) => void;
  /** Visible label. Without one, pass aria-label. */
  label?: React.ReactNode;
  "aria-label"?: string;
  /** Tick spacing in value units. Defaults: minor = step, major = 10 × minor. */
  ticks?: { minor?: number; major?: number };
  /** Print numerals under the major ticks. Default true. */
  numerals?: boolean;
  /** A unit printed after the value, e.g. "pt". */
  unit?: string;
  /** Writes a value in words of its own, such as a time of day: over the ruler, under its marks and to a screen reader. */
  print?: (value: number) => string;
};

/**
 * A single-value slider drawn as a ruler. Arrow keys step, Shift steps by
 * largeStep, Home/End jump; every change is immediate.
 */
export function Slider({
  label,
  className,
  value: valueProp,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  ticks,
  numerals = true,
  unit,
  print,
  "aria-label": ariaLabel,
  ...props
}: SliderProps) {
  const [inner, setInner] = useState(defaultValue ?? min);
  const value = valueProp ?? inner;
  const trackRef = useRef<HTMLDivElement>(null);
  // until the track is measured (server render, first paint) ticks use percentages
  const [width, setWidth] = useState(0);
  const [dpr, setDpr] = useState(2);
  const [left, setLeft] = useState(0);
  const [snap, setSnap] = useState(false);
  const tickRefs = useRef(new Map<number, HTMLSpanElement>());
  const waves = useRef(new Map<HTMLSpanElement, Wave>());
  const frame = useRef(0);
  const last = useRef<{ value: number; at: number } | null>(null);
  const change = useRef<{ value: number; reason: string } | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      // under a scale or rotate transform there is no pixel grid to snap to: keep percentages
      const plain = Math.abs(r.width - el.offsetWidth) < 0.5;
      setWidth(el.offsetWidth);
      setSnap(plain);
      setLeft(r.left);
      setDpr(window.devicePixelRatio || 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const marks = useMemo(() => {
    const span = max - min;
    if (span <= 0) return [];
    let minor = ticks?.minor ?? step;
    const major = ticks?.major ?? minor * 10;
    // never draw more than ~200 marks
    while (span / minor > 200) minor *= 2;
    const count = Math.round(span / minor);
    const pitch = (width || 320) / count;
    // thin the minor ticks: keep every k-th
    const k = [1, 2, 5, 10, 20, 50].find((n) => pitch * n >= MIN_PITCH) ?? 100;
    const majorEvery = Math.max(1, Math.round(major / minor));
    const majorPitch = pitch * majorEvery;
    // words of its own are wider than a number or two
    const labelEvery = Math.max(1, Math.ceil((print ? 48 : MIN_LABEL_PITCH) / majorPitch));
    // majors sit on round values (multiples of `major`), not on min + n × major
    const on = (v: number, unit: number) => Math.abs(v / unit - Math.round(v / unit)) < 1e-6;
    const out: { v: number; x: string; kind: "major" | "half" | "minor"; numeral: boolean }[] = [];
    for (let i = 0; i <= count; i++) {
      const v = Number((min + i * minor).toFixed(10));
      const isMajor = on(v, major);
      const end = i === 0 || i === count;
      const isHalf = !isMajor && ((majorEvery % 2 === 0 && on(v, major / 2)) || end);
      if (!isMajor && !isHalf && i % k !== 0) continue;
      if (isHalf && !end && majorPitch / 2 < MIN_PITCH) continue;
      // snap each hairline to a device pixel on the page so it stays crisp at 1x and 2x
      const pct = ((v - min) / span) * 100;
      const x = width && snap ? `${Math.round((left + (pct / 100) * width - 0.5) * dpr) / dpr - left}px` : `calc(${pct}% - 0.5px)`;
      out.push({ v, x, kind: isMajor ? "major" : isHalf ? "half" : "minor", numeral: isMajor && Math.round(v / major) % labelEvery === 0 });
    }
    return out;
  }, [min, max, step, ticks?.minor, ticks?.major, width, dpr, left, snap, !print]);

  // The wake. One writer per frame: each lifting tick's scale, straight to the element.
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    const prev = last.current;
    const now = performance.now();
    last.current = { value, at: now };
    if (!prev || prev.value === value) return;
    // keys and assistive input step; they never leave a wake
    const c = change.current;
    if (c && c.value === value && (c.reason === "keyboard" || c.reason === "input-change")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dir = Math.sign(value - prev.value);
    const passed = marks
      .filter((m) => (dir > 0 ? m.v > prev.value && m.v <= value : m.v < prev.value && m.v >= value))
      .sort((a, b) => dir * (b.v - a.v))
      .slice(0, WAKE.length);
    if (!passed.length) return;
    const px = (Math.abs(value - prev.value) / (max - min || 1)) * (width || 320);
    const peak = liftFor(px / Math.max(16, now - prev.at));
    passed.forEach((m, rank) => {
      const el = tickRefs.current.get(m.v);
      if (!el) return;
      const held = waves.current.get(el);
      const from = held ? liftAt(held, now) : 0;
      // a tick still rising or settling is caught where it is, never restarted from the rule
      waves.current.set(el, { from, amp: Math.max(peak * WAKE[rank]!, from), t0: now, h: TICK_H[m.kind] });
    });
    if (frame.current) return;
    const step = (t: number) => {
      frame.current = 0;
      waves.current.forEach((w, el) => {
        if (t - w.t0 >= RISE + SETTLE) {
          el.style.scale = "";
          waves.current.delete(el);
        } else el.style.scale = `1 ${(1 + liftAt(w, t) / w.h).toFixed(4)}`;
      });
      if (waves.current.size) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [value, marks, min, max, width]);

  return (
    <BaseSlider.Root
      data-slot="moon-slider"
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={(v, details) => {
        const next = Array.isArray(v) ? v[0] : v;
        change.current = { value: next, reason: details.reason };
        if (valueProp === undefined) setInner(next);
        onValueChange?.(next, details);
      }}
      className={cn("flex w-full flex-col gap-1", className)}
      {...props}
    >
      <div data-slot="moon-slider-header" className="flex items-baseline justify-between gap-4">
        {label ? (
          <BaseSlider.Label data-slot="moon-slider-label" className="text-sm font-medium text-foreground">
            {label}
          </BaseSlider.Label>
        ) : (
          <span />
        )}
        <BaseSlider.Value data-slot="moon-slider-value" className="shrink-0 text-sm font-medium whitespace-nowrap text-foreground tabular-nums">
          {(formatted) => (
            <>
              {print ? print(value) : formatted[0]}
              {unit && <span className="text-muted-foreground"> {unit}</span>}
            </>
          )}
        </BaseSlider.Value>
      </div>
      <BaseSlider.Control
        data-slot="moon-slider-control"
        className={cn("relative flex touch-none items-start px-3 pt-1.5 select-none", numerals ? "pb-5" : "pb-1.5")}
      >
        <BaseSlider.Track ref={trackRef} data-slot="moon-slider-track" className="relative h-7 w-full">
          <span aria-hidden data-slot="moon-slider-rule" className="moon-slider-rule">
            {marks.map((m) => (
              <span
                key={m.v}
                ref={(el) => {
                  if (el) tickRefs.current.set(m.v, el);
                  else tickRefs.current.delete(m.v);
                }}
                className="moon-slider-tick"
                data-kind={m.kind}
                data-inked={m.v <= value ? "" : undefined}
                style={{ left: m.x }}
              />
            ))}
            {/* numerals sit beside their ticks, not inside them, so a lifting tick never stretches its number */}
            {numerals &&
              marks.map(
                (m) =>
                  m.numeral && (
                    <span key={`n${m.v}`} className="moon-slider-numeral" style={{ left: m.x }}>
                      {print ? print(m.v) : m.v}
                    </span>
                  ),
              )}
          </span>
          <BaseSlider.Indicator data-slot="moon-slider-indicator" className="moon-slider-inked-rule" />
          <BaseSlider.Thumb aria-label={label ? undefined : ariaLabel} getAriaValueText={print && ((_, v) => print(v))} data-slot="moon-slider-thumb" className="moon-slider-thumb moon-target" />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
