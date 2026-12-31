"use client";

import { animate, useInView } from "motion/react";
import type { Format } from "@number-flow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, compact, minus, PlotAxis, PlotTable, roundScale, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./waterfall.css";

/*
 * Waterfall that works backwards.
 *
 * It shows how one figure became another, a step at a time. The question people bring to it
 * is the other way round: what would it have taken to end up there instead? So the end can be
 * pulled to a goal. Each step then shows what it would have to be to get there by itself, and
 * the ones that never could say so. The easiest comes first, in words.
 *
 * Press a step and it takes up whatever is missing; or drag a few of them a little each, and
 * watch what the others would still have to do. It lies on its side, so that names of any
 * length can be read and it is the same chart on a phone.
 */

export type WaterfallStep = {
  key: string;
  label: string;
  /** What it adds, or takes away if below zero. */
  value: number;
  /** The furthest it could go, if there is a limit. By itself a step may shrink to nothing, but not change sides. */
  least?: number;
  most?: number;
};

export type WaterfallProps = Omit<React.ComponentProps<"figure">, "children"> & {
  steps: WaterfallStep[];
  /** Where it begins. Leave it out to begin at nothing. */
  start?: { label: string; value: number };
  /** What the end is called. */
  endLabel?: string;
  /** Names the chart for assistive technology. */
  label: string;
  format?: Format;
  locale?: string;
  formatTick?: (value: number) => string;
  /** Where you want to end up; null for nowhere in particular. Controlled. */
  goal?: number | null;
  defaultGoal?: number | null;
  onGoalChange?: (goal: number | null) => void;
  /** What has been tried: new values by key. Controlled. */
  tried?: Record<string, number>;
  onTriedChange?: (tried: Record<string, number>) => void;
  /** The line under it before anything is pulled. false hides the row. */
  hint?: React.ReactNode | false;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 0 };
const ROW = 38;
const BAR = 20;
const FLAG = 28;
const SETTLE = { type: "spring", stiffness: 210, damping: 27 } as const;

/** A bar from one place to another, eased at the corners. */
function slab(a: number, b: number, top: number, high = BAR) {
  const [l, r] = [Math.min(a, b), Math.max(a, b)];
  const c = Math.min(4, (r - l) / 2);
  return `M${(l + c).toFixed(2)} ${top}H${(r - c).toFixed(2)}q${c} 0 ${c} ${c}V${top + high - c}q0 ${c} ${-c} ${c}H${(l + c).toFixed(2)}q${-c} 0 ${-c} ${-c}V${top + c}q0 ${-c} ${c} ${-c}Z`;
}

/**
 * How one figure became another, step by step. Pull the end to a goal to see what each step would have to be.
 */
export function Waterfall({
  steps,
  start,
  endLabel = "End",
  label,
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  formatTick = compact,
  goal: goalProp,
  defaultGoal = null,
  onGoalChange,
  tried: triedProp,
  onTriedChange,
  hint = "Pull the end to where you would like it to be",
  className,
  ...props
}: WaterfallProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const keep = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.25 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const written = useMemo(() => {
    const by = new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions);
    return { format: (v: number) => minus(by.format(v)) };
  }, [locale, format]);
  const [ownGoal, setOwnGoal] = useState<number | null>(defaultGoal);
  const goal = goalProp !== undefined ? goalProp : ownGoal;
  const [ownTried, setOwnTried] = useState<Record<string, number>>({});
  const tried = triedProp ?? ownTried;
  const [held, setHeld] = useState<string | null>(null);

  const from = start?.value ?? 0;
  const values = steps.map((s) => tried[s.key] ?? s.value);
  const sums = [from];
  for (const v of values) sums.push(sums[sums.length - 1]! + v);
  const end = sums[sums.length - 1]!;
  const wasEnd = steps.reduce((sum, s) => sum + s.value, from);

  /* ---- the scale: room for a goal past anything in the data, and it never moves under the hand ---- */
  const scale = useMemo(() => {
    let sum = from;
    const all = [0, from];
    for (const s of steps) all.push((sum += s.value));
    const [lo, hi] = [Math.min(...all, defaultGoal ?? 0), Math.max(...all, defaultGoal ?? 0)];
    return roundScale(lo < 0 ? lo * 1.12 : 0, hi + (hi - lo || 1) * 0.14, { rows: 8 });
  }, [steps, from, defaultGoal]);
  const tight = w < 440;
  const side = tight ? 84 : clamp(w * 0.2, 104, 150);
  const last = tight ? 60 : 78;
  const plot = Math.max(1, w - side - last);
  const x = (v: number) => side + ((v - scale.min) / (scale.max - scale.min)) * plot;
  const unit = 10 ** Math.floor(Math.log10((scale.max - scale.min) / 200));
  const round = (v: number) => Number((Math.round(v / unit) * unit).toPrecision(12));

  const setGoal = (to: number | null) => {
    if (goalProp === undefined) setOwnGoal(to);
    if (to !== goal) onGoalChange?.(to);
  };
  const setTried = (to: Record<string, number>) => {
    if (triedProp === undefined) setOwnTried(to);
    onTriedChange?.(to);
  };
  const limits = (s: WaterfallStep): [number, number] => [Math.max(s.least ?? -Infinity, s.value < 0 ? -Infinity : 0), Math.min(s.most ?? Infinity, s.value < 0 ? 0 : Infinity)];
  const tryStep = (s: WaterfallStep, v: number) => {
    const next = { ...tried, [s.key]: clamp(v, ...limits(s)) };
    if (Math.abs(next[s.key]! - s.value) < unit / 2) delete next[s.key];
    setTried(next);
  };

  /* ---- shown once, by itself: the end slides out, every step says what that would take, and it goes home ---- */
  const [peek, setPeek] = useState(0);
  const peeked = useRef(false);
  const stop = useRef(() => {});
  useEffect(() => {
    if (!seen || still || peeked.current || goalProp !== undefined || goal !== null || !steps.length) return;
    let run: { stop: () => void } | undefined;
    const go = (from: number, to: number, wait: number, then?: () => void) => (run = animate(from, to, { duration: 0.78, delay: wait, ease: [0.3, 0, 0.12, 1], onUpdate: setPeek, onComplete: then }));
    go(0, 1, 0.75 + steps.length * 0.07, () => go(1, 0, 0.9, () => (peeked.current = true)));
    stop.current = () => {
      run?.stop();
      peeked.current = true;
      setPeek(0);
    };
    return () => run?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);
  const shown = goal ?? (peek > 0.01 ? end + peek * Math.min(scale.max - end, (scale.max - scale.min) * 0.16) : null);

  /* ---- what it would take ---- */
  const gap = shown === null ? 0 : shown - end;
  const wanting = shown !== null && Math.abs(gap) >= unit / 2;
  const alone = steps.map((s, i) => {
    const need = values[i]! + gap;
    const [least, most] = limits(s);
    // how much bigger or smaller it would be, whichever side of zero it is on
    return { step: s, need, can: need >= least - 1e-9 && need <= most + 1e-9, share: values[i] ? Math.abs(need) / Math.abs(values[i]!) - 1 : Infinity };
  });
  const percent = (share: number) => `${share > 0 ? "up" : "down"} ${Math.max(1, Math.round(Math.abs(share) * 100))}%`;
  const could = alone.filter((a) => a.can && Number.isFinite(a.share)).sort((a, b) => Math.abs(a.share) - Math.abs(b.share));
  const changed = steps.filter((s) => tried[s.key] !== undefined);
  const list = (names: string[], and: string) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`);
  const words =
    goal === null
      ? changed.length
        ? `${endLabel} would be ${written.format(end)}, not ${written.format(wasEnd)}.`
        : null
      : wanting
        ? `${written.format(goal)} needs ${written.format(Math.abs(gap))} ${gap > 0 ? "more" : "less"}. ${could.length ? `${list(could.slice(0, 3).map((a) => `${a.step.label} ${percent(a.share)}`), "or")} would do it alone.` : "No step could do that alone."}`
        : changed.length
          ? `That gets to ${written.format(goal)}: ${list(changed.map((s) => `${s.label} ${percent(Math.abs(tried[s.key]!) / Math.abs(s.value) - 1)}, at ${written.format(Math.abs(tried[s.key]!))}`), "and")}.`
          : `That is where it already ends.`;

  /* ---- drawing ---- */
  const placed = useGlide([...sums, shown ?? end], { still: still || held !== null || (goal === null && peek > 0), spring: SETTLE });
  const drawnGoal = placed[placed.length - 1] ?? end;
  const first = start ? 1 : 0;
  const top = (row: number) => FLAG + row * ROW + (ROW - BAR) / 2;
  const rows = steps.length + first + 1;
  const height = FLAG + rows * ROW + 4;
  const live = shown !== null;

  const pull = useRef<{ x: number; value: number } | null>(null);
  const grab = (key: string, value: number, move: (v: number) => void, press?: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      stop.current();
      e.currentTarget.setPointerCapture(e.pointerId);
      pull.current = { x: e.clientX, value };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = pull.current;
      if (!p || (held !== key && Math.abs(e.clientX - p.x) < 4)) return;
      if (held !== key) setHeld(key);
      move(p.value + ((e.clientX - p.x) / plot) * (scale.max - scale.min));
    },
    onPointerUp: () => {
      if (pull.current && held !== key) press?.();
      pull.current = null;
      setHeld(null);
    },
    onPointerCancel: () => {
      pull.current = null;
      setHeld(null);
    },
  });
  /** The goal catches on where it ends anyway, so it can be let go of. */
  const moveGoal = (v: number) => {
    const near = Math.abs(x(v) - x(end)) < 5;
    setGoal(near ? null : round(clamp(v, scale.min, scale.max)));
  };
  const table = useMemo(
    () => [...(start ? [[start.label, written.format(start.value)]] : []), ...steps.map((s) => [s.label, written.format(s.value)]), [endLabel, written.format(wasEnd)]],
    [start, steps, endLabel, wasEnd, written],
  );
  const signed = (v: number) => (v > 0 ? `+${written.format(v)}` : written.format(v));

  return (
    <figure ref={keep} data-slot="moon-waterfall" data-seen={seen || undefined} className={cn("moon-plot moon-waterfall m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-waterfall-stage" style={{ height }}>
        {w > 0 && (
          <svg className="absolute inset-0 block" width={w} height={height} aria-hidden focusable="false">
            {scale.ticks.map((v) => (
              <line key={v} className={v === 0 ? "moon-plot-base" : "moon-plot-grid"} x1={Math.round(x(v)) + 0.5} x2={Math.round(x(v)) + 0.5} y1={FLAG} y2={height} />
            ))}
            {start && <path className="moon-waterfall-sum" style={{ "--i": 0 } as React.CSSProperties} d={slab(x(0), x(placed[0]!), top(0))} />}
            {steps.map((s, i) => {
              const row = i + first;
              const a = x(placed[i]!);
              const b = x(placed[i + 1]!);
              const need = alone[i]!;
              return (
                <g key={s.key}>
                  {(row > 0) && <line className="moon-waterfall-join" x1={a} x2={a} y1={top(row - 1) + BAR + 1} y2={top(row) - 1} />}
                  {/* one that would run off the scale is cut there, open at the end, and never lies under the figures */}
                  {wanting && need.can && (
                    <svg width={side + plot + 2} height={height}>
                      <path className="moon-waterfall-need" d={slab(a, x(placed[i]! + need.need), top(row) - 3, BAR + 6)} />
                    </svg>
                  )}
                  <path className="moon-waterfall-step" data-down={values[i]! < 0 || undefined} data-tried={tried[s.key] !== undefined || undefined} data-cannot={(wanting && !need.can) || undefined} style={{ "--i": row } as React.CSSProperties} d={slab(a, Math.abs(b - a) < 2 ? a + 2 : b, top(row))} />
                </g>
              );
            })}
            {live && Math.abs(x(drawnGoal) - x(placed[steps.length]!)) > 1 && <path className="moon-waterfall-missing" d={slab(x(placed[steps.length]!), x(drawnGoal), top(rows - 1))} />}
            <line className="moon-waterfall-join" x1={x(placed[steps.length]!)} x2={x(placed[steps.length]!)} y1={top(rows - 2) + BAR + 1} y2={top(rows - 1) - 1} />
            <path className="moon-waterfall-sum" style={{ "--i": rows - 1 } as React.CSSProperties} d={slab(x(0), x(placed[steps.length]!), top(rows - 1))} />
            <line className="moon-waterfall-goal" data-live={live || undefined} x1={x(drawnGoal)} x2={x(drawnGoal)} y1={live ? FLAG - 6 : top(rows - 1) - 4} y2={height} />
          </svg>
        )}
        {[...(start ? [{ key: "start", label: start.label, sum: from }] : []), ...steps.map((s) => ({ key: s.key, label: s.label, sum: undefined })), { key: "end", label: endLabel, sum: end }].map((r, row) => (
          <span key={r.key} aria-hidden className="moon-waterfall-name" data-sum={r.sum !== undefined || undefined} style={{ top: FLAG + row * ROW, width: side - 10, height: ROW }}>
            <span>{r.label}</span>
          </span>
        ))}
        {w > 0 && (
          <>
            {start && (
              <span aria-hidden className="moon-waterfall-value" data-sum="" style={{ top: FLAG, height: ROW }}>
                {written.format(start.value)}
              </span>
            )}
            {steps.map((s, i) => {
              const need = alone[i]!;
              return (
                <span key={s.key} aria-hidden className="moon-waterfall-value" data-cannot={(wanting && !need.can) || undefined} style={{ top: FLAG + (i + first) * ROW, height: ROW }}>
                  <span data-tried={tried[s.key] !== undefined || undefined}>{signed(values[i]!)}</span>
                  {wanting && <b>{need.can ? signed(round(need.need)) : "not enough"}</b>}
                </span>
              );
            })}
            <span aria-hidden className="moon-waterfall-value" data-sum="" style={{ top: FLAG + (rows - 1) * ROW, height: ROW }}>
              {written.format(end)}
            </span>
            {steps.map((s, i) => {
              const [a, b] = [x(placed[i]!), x(placed[i + 1]!)];
              const need = alone[i]!;
              return (
                <div
                  key={s.key}
                  role="slider"
                  tabIndex={0}
                  className="moon-waterfall-hold"
                  data-held={held === s.key || undefined}
                  data-end={values[i]! < 0 ? "left" : "right"}
                  aria-label={s.label}
                  aria-valuemin={round(Math.max(limits(s)[0], scale.min - scale.max))}
                  aria-valuemax={round(Math.min(limits(s)[1], scale.max - scale.min))}
                  aria-valuenow={round(values[i]!)}
                  aria-valuetext={`${written.format(values[i]!)}.${wanting ? (need.can ? ` Alone it would have to be ${written.format(round(need.need))}. Enter tries it.` : " It could not do it alone.") : ""}`}
                  style={{ left: Math.min(a, b), top: top(i + first), width: Math.max(6, Math.abs(b - a)), height: BAR }}
                  onKeyDown={(e) => {
                    const by = ((scale.max - scale.min) / 100) * (e.shiftKey ? 5 : 1);
                    const to = { ArrowRight: values[i]! + by, ArrowUp: values[i]! + by, ArrowLeft: values[i]! - by, ArrowDown: values[i]! - by }[e.key];
                    if (to !== undefined) tryStep(s, round(to));
                    else if ((e.key === "Enter" || e.key === " ") && wanting) tryStep(s, need.need);
                    else if (e.key === "Escape" && tried[s.key] !== undefined) tryStep(s, s.value);
                    else return;
                    e.preventDefault();
                  }}
                  {...grab(s.key, values[i]!, (v) => tryStep(s, round(v)), () => wanting && tryStep(s, need.need))}
                />
              );
            })}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Goal"
              aria-valuemin={scale.min}
              aria-valuemax={scale.max}
              aria-valuenow={goal ?? round(end)}
              aria-valuetext={goal === null ? `None. ${endLabel} is ${written.format(end)}` : `${written.format(goal)}. ${words}`}
              className="moon-waterfall-pull"
              data-live={live || undefined}
              data-held={held === "goal" || undefined}
              style={{ left: x(drawnGoal), top: live ? 0 : top(rows - 1) + BAR / 2 - 14, height: live ? height : 28 }}
              onFocus={() => stop.current()}
              onKeyDown={(e) => {
                const by = ((scale.max - scale.min) / 100) * (e.shiftKey ? 5 : 1);
                const now = goal ?? end;
                const to = { ArrowRight: now + by, ArrowUp: now + by, ArrowLeft: now - by, ArrowDown: now - by }[e.key];
                if (to !== undefined) setGoal(round(clamp(to, scale.min, scale.max)));
                else if (e.key === "Escape" && goal !== null) setGoal(null);
                else return;
                e.preventDefault();
              }}
              {...grab("goal", goal ?? end, moveGoal)}
            >
              {live && <span className="moon-waterfall-flag" data-lean={x(drawnGoal) > w - 60 || undefined}>{written.format(goal ?? round(shown!))}</span>}
              <i />
            </div>
          </>
        )}
      </div>
      <div style={{ paddingInlineStart: side }} dir="ltr">
        <PlotAxis labels={w ? scale.ticks.filter((v) => Math.round(v / (scale.ticks[1]! - scale.ticks[0]!)) % Math.max(1, Math.ceil((scale.ticks.length * 52) / plot)) === 0).map((v) => ({ key: String(v), x: x(v) - side, text: formatTick(v) })) : []} width={plot + last} />
      </div>
      {hint !== false && (
        <div className="moon-waterfall-foot">
          <p aria-live={held ? "off" : "polite"}>{words ?? hint}</p>
          <button
            type="button"
            className="moon-waterfall-back moon-target"
            data-shown={goal !== null || changed.length > 0 || undefined}
            tabIndex={goal !== null || changed.length ? 0 : -1}
            onClick={() => {
              setGoal(null);
              setTried({});
            }}
          >
            Back to how it was
          </button>
        </div>
      )}
      <PlotTable caption={label} head={["Step", "Amount"]} rows={table} />
    </figure>
  );
}
