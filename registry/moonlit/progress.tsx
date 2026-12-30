"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./progress.css";

/*
 * Progress, counted like a print run.
 *
 * The count climbs in tabular figures as an ink hairline fills along the
 * track on a critically damped spring (k170 c26: no overshoot, because a bar
 * that runs ahead of the work is lying). Batch ticks rule the track; each one
 * takes ink the moment the fill reaches it. Only when the value truly reaches
 * max does a small tick draw itself beside the count, once.
 *
 * Every move is interruptible: a new value retargets the spring from where the
 * fill is, with the speed it has. Nothing animates on first render. With no
 * known endpoint (value null) a short ink segment glides along the track;
 * under reduced motion the track turns to a still dotted rule instead.
 */

/** Filling: critically damped, ~700 ms to settle. Never runs past the real value. */
const FILL = { type: "spring" as const, stiffness: 170, damping: 26, restDelta: 0.0005 };
/** Going back (a reset, a new job) is a little quicker than going forward. */
const REWIND = { type: "spring" as const, stiffness: 260, damping: 32.5, restDelta: 0.0005 };
const percentOf = (value: number, min: number, max: number) => (max === min ? 1 : Math.min(1, Math.max(0, (value - min) / (max - min))));

/** Fill position as a spring: jumps on first render, springs afterwards, retargets with velocity. */
function useFill(target: number | null) {
  const reduce = useReducedMotion();
  const fill = useMotionValue(target ?? 0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      fill.jump(target ?? 0);
      return;
    }
    const to = target ?? 0;
    if (reduce) {
      fill.jump(to);
      return;
    }
    const controls = animate(fill, to, to >= fill.get() ? FILL : REWIND);
    return () => controls.stop();
  }, [target, reduce, fill]);
  return fill;
}

/**
 * Tracks the moment of real completion. `drawn` is true from mount when the
 * job is already done (no animation), and `fresh` is true only when completion
 * arrived while mounted, so the tick draws once.
 */
function useCompletion(complete: boolean) {
  const [state, setState] = useState({ drawn: complete, fresh: false });
  const prev = useRef(complete);
  useEffect(() => {
    if (prev.current === complete) return;
    prev.current = complete;
    setState({ drawn: complete, fresh: complete });
  }, [complete]);
  return state;
}

/** The figure, read off the ink itself: it counts as the line fills, and stops where the line stops. */
function Figure({ fill, at, print }: { fill: MotionValue<number>; at: number; print: (p: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const write = () => {
    // a spring closes on its end without quite reaching it
    const p = Math.abs(fill.get() - at) < 0.002 ? at : fill.get();
    if (ref.current) ref.current.textContent = print(p);
  };
  useMotionValueEvent(fill, "change", write);
  useLayoutEffect(write);
  return (
    <span ref={ref} className="text-foreground">
      {print(at)}
    </span>
  );
}

/** The tick that marks real completion. Draws once (one-shot), fades out if the job restarts. */
function DoneTick({ drawn, fresh, className }: { drawn: boolean; fresh: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden
      data-slot="moon-progress-tick"
      data-drawn={drawn || undefined}
      data-fresh={fresh || undefined}
      className={cn("moon-progress-tick size-3 shrink-0 overflow-visible", className)}
    >
      <path d="M2.25 6.4 4.9 9 9.75 3.25" pathLength={1} />
    </svg>
  );
}

export type ProgressProps = Omit<React.ComponentProps<typeof BaseProgress.Root>, "value" | "children" | "className" | "render"> & {
  /** Work done, between min and max. `null` means there is no known endpoint yet. */
  value: number | null;
  /** Visible label. Without one, pass aria-label. */
  label?: React.ReactNode;
  /** What the readout shows: the count against max, a percentage, or nothing. Default `percent`. */
  counter?: "count" | "percent" | "none";
  /** Printed after the count, and read out: "1,240 of 4,000 sheets". */
  unit?: string;
  /** Rule a tick on the track every `batch` units of value, e.g. 500 sheets. */
  batch?: number;
  /** Shown in the readout while the value is null, e.g. "Counting pages". */
  pendingLabel?: React.ReactNode;
  /** Announced politely when the work completes. Default "Complete". */
  doneLabel?: string;
  className?: string;
};

/**
 * A measured progress bar. An ink hairline fills on a spring and the figure
 * counts with it, batch ticks take ink as the fill passes, and a tick is drawn only
 * at true completion. `value={null}` shows a quiet indeterminate sweep.
 */
export function Progress({
  value,
  min = 0,
  max = 100,
  label,
  counter = "percent",
  unit,
  batch,
  pendingLabel,
  doneLabel = "Complete",
  locale,
  className,
  getAriaValueText,
  ...props
}: ProgressProps) {
  const known = value != null && Number.isFinite(value);
  const clamped = known ? Math.min(max, Math.max(min, value)) : null;
  const pct = clamped == null ? null : percentOf(clamped, min, max);
  const complete = clamped != null && clamped === max;
  const fill = useFill(pct);
  const done = useCompletion(complete);

  const fmt = useMemo(() => new Intl.NumberFormat(locale as Intl.LocalesArgument), [locale]);
  const percent = useMemo(() => new Intl.NumberFormat(locale as Intl.LocalesArgument, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const ariaText =
    getAriaValueText ??
    ((formatted: string, v: number | null) => {
      if (v == null) return typeof pendingLabel === "string" ? pendingLabel : "Working, no estimate yet";
      if (counter === "count") return `${fmt.format(Math.min(max, Math.max(min, v)))} of ${fmt.format(max)}${unit ? ` ${unit}` : ""}`;
      return formatted;
    });

  // Batch ticks, thinned so they never crowd into a grey smear.
  const ticks = useMemo(() => {
    if (!batch || batch <= 0 || max <= min) return [];
    const count = Math.floor((max - min) / batch);
    const every = Math.max(1, Math.ceil(count / 40));
    const out: number[] = [];
    for (let k = every; k * batch < max - min; k += every) out.push((k * batch) / (max - min));
    return out;
  }, [batch, min, max]);

  const inkRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => (width.current = el.clientWidth));
    ro.observe(el);
    width.current = el.clientWidth;
    return () => ro.disconnect();
  }, []);
  // A tick takes ink over the last 3 px as the fill reaches it: opacity only, written straight to the node.
  const inkTicks = (p: number) => {
    const ramp = width.current ? 3 / width.current : 0.01;
    ticks.forEach((t, i) => {
      const node = inkRefs.current[i];
      if (node) node.style.opacity = String(Math.min(1, Math.max(0, (p - t) / ramp + 1)));
    });
  };
  useMotionValueEvent(fill, "change", inkTicks);
  useLayoutEffect(() => inkTicks(fill.get()));

  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    if (done.fresh) setAnnounce(doneLabel);
    else if (!complete) setAnnounce("");
  }, [done.fresh, complete, doneLabel]);

  return (
    <BaseProgress.Root
      data-slot="moon-progress"
      value={clamped}
      min={min}
      max={max}
      locale={locale}
      getAriaValueText={ariaText}
      className={cn("group/progress grid w-full gap-2.5", className)}
      {...props}
    >
      {(label || counter !== "none") && (
        <div className="flex min-w-0 items-baseline justify-between gap-4">
          {label ? (
            <BaseProgress.Label data-slot="moon-progress-label" className="min-w-0 truncate text-sm text-foreground">
              {label}
            </BaseProgress.Label>
          ) : (
            <span />
          )}
          {counter !== "none" && (
            <span aria-hidden data-slot="moon-progress-value" className="flex shrink-0 items-center gap-1.5 text-[13px]/[18px] text-muted-foreground tabular-nums">
              {/* before the figure, so the figure always ends where the bar does */}
              <DoneTick drawn={done.drawn} fresh={done.fresh} className="text-foreground" />
              <span className="relative grid [&>*]:col-start-1 [&>*]:row-start-1">
                <span className={cn("moon-progress-swap flex items-baseline justify-end gap-1", !known && "moon-progress-swap-out")}>
                  <Figure fill={fill} at={pct ?? 0} print={(p) => (counter === "count" ? fmt.format(Math.round(min + p * (max - min))) : percent.format(p))} />
                  {counter === "count" && (
                    <span>
                      / {fmt.format(max)}
                      {unit ? ` ${unit}` : ""}
                    </span>
                  )}
                </span>
                {pendingLabel != null && (
                  <span className={cn("moon-progress-swap justify-self-end whitespace-nowrap", known && "moon-progress-swap-out")}>{pendingLabel}</span>
                )}
              </span>
            </span>
          )}
        </div>
      )}
      <BaseProgress.Track ref={trackRef} data-slot="moon-progress-track" className="progress-track relative h-[9px] w-full">
        {/* the rule */}
        <span aria-hidden className="progress-rule absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-(--moon-border-strong)" />
        {/* batch ticks, then their inked copies */}
        {ticks.map((t, i) => (
          <span key={i} aria-hidden className="absolute top-0 h-full w-px -translate-x-1/2 bg-(--moon-border-strong)" style={{ left: `${t * 100}%` }}>
            <span ref={(n) => void (inkRefs.current[i] = n)} className="absolute inset-0 bg-[var(--moon-progress-ink,var(--foreground))] opacity-0" />
          </span>
        ))}
        {/* the end of the run */}
        <span aria-hidden className="absolute top-0 right-0 h-full w-px bg-(--moon-border-strong)" />
        {/* ink fill: a scaled 2 px rule, transform only */}
        <motion.span
          aria-hidden
          data-slot="moon-progress-fill"
          className={cn(
            "progress-fill absolute inset-x-0 top-1/2 -mt-px h-[2px] origin-left bg-[var(--moon-progress-ink,var(--foreground))]",
            "transition-opacity duration-(--moon-tempo-swap) ease-(--moon-ease-quiet)",
            !known && "opacity-0",
          )}
          style={{ scaleX: fill }}
        />
        {/* no endpoint yet: a short segment glides along */}
        <span aria-hidden className={cn("moon-progress-sweep", known && "moon-progress-sweep-off")}>
          <span />
        </span>
      </BaseProgress.Track>
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </BaseProgress.Root>
  );
}

export type ProgressRingProps = Omit<React.ComponentProps<typeof BaseProgress.Root>, "value" | "children" | "className" | "render"> & {
  /** Work done, between min and max. `null` means no known endpoint. */
  value: number | null;
  /** Diameter in px. Default 20. */
  size?: number;
  /** Announced politely when the work completes. Default "Complete". */
  doneLabel?: string;
  className?: string;
};

/**
 * The compact form: a hairline ring whose ink arc fills on the same spring.
 * At true completion a tick draws inside it. Give it an aria-label, or
 * aria-labelledby pointing at the text beside it.
 */
export function ProgressRing({ value, min = 0, max = 100, size = 20, doneLabel = "Complete", className, ...props }: ProgressRingProps) {
  const known = value != null && Number.isFinite(value);
  const clamped = known ? Math.min(max, Math.max(min, value)) : null;
  const pct = clamped == null ? null : percentOf(clamped, min, max);
  const complete = clamped != null && clamped === max;
  const fill = useFill(pct);
  const offset = useTransform(fill, (p) => 1 - p);
  const done = useCompletion(complete);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    if (done.fresh) setAnnounce(doneLabel);
    else if (!complete) setAnnounce("");
  }, [done.fresh, complete, doneLabel]);

  const r = 7.25;
  // a 1.25 px hairline at any size
  const stroke = (1.25 * 16) / size;
  return (
    <BaseProgress.Root
      data-slot="moon-progress-ring"
      value={clamped}
      min={min}
      max={max}
      className={cn("relative inline-grid shrink-0 place-items-center text-foreground", className)}
      style={{ width: size, height: size, ["--ring-stroke" as string]: stroke }}
      {...props}
    >
      <svg viewBox="0 0 16 16" aria-hidden className="col-start-1 row-start-1 size-full overflow-visible">
        <circle cx="8" cy="8" r={r} className="moon-progress-ring-track" />
        <g className={cn("moon-progress-ring-arc transition-opacity duration-(--moon-tempo-swap) ease-(--moon-ease-quiet)", !known && "opacity-0", done.drawn && "moon-progress-ring-arc-done")}>
          <motion.circle
            cx="8"
            cy="8"
            r={r}
            pathLength={1}
            strokeDasharray="1 1"
            style={{ strokeDashoffset: offset }}
            transform="rotate(-90 8 8)"
          />
        </g>
        <g className={cn("moon-progress-ring-spin", known && "moon-progress-sweep-off")}>
          <circle cx="8" cy="8" r={r} pathLength={1} strokeDasharray="0.22 0.78" />
        </g>
      </svg>
      <DoneTick drawn={done.drawn} fresh={done.fresh} className="col-start-1 row-start-1 size-[55%]" />
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </BaseProgress.Root>
  );
}
