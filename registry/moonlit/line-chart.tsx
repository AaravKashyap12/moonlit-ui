"use client";

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import NumberFlow, { type Format } from "@number-flow/react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./line-chart.css";

/*
 * Line chart, read with a hairline.
 *
 * Adapted from Arc UI Line chart and Brush chart (MIT, uiarc.dev; licence at the foot of this file): the nice-scale
 * gridlines, the slider semantics for the plot, the overview strip's gestures and
 * the screen-reader data table come from there. Restyled to one ink, with straight
 * segments, real gaps for missing data, and a margin label instead of a tooltip.
 *
 * A hairline rule snaps to the nearest real point. Above the plot, in the margin,
 * one label rides with it and the values change with each point; they roll only
 * when the reading ends and returns to the latest values. At rest the same label sits
 * at the end of the lines as their direct label, so there is only ever one marker. The lines draw in once, the first time the chart is seen.
 *
 * With two series the legend picks one out: hover or keyboard focus on a key previews it, a press
 * (click, tap, Enter or Space) pins it. The chosen line strengthens and the others drop to 40% ink
 * over 280 ms, in the plot, the dots and the margin label alike. Clear, or Escape, lets go.
 *
 * With `brush`, a small overview strip sits under the plot. Drag the window to pan,
 * its edges to resize, or the empty track to draw a new window; a flick coasts and
 * settles on a spring, and the value axis follows the tallest point in view.
 */

export type LineChartSeries = {
  key: string;
  label: string;
  /** Dashed stroke: a previous period, a target, a second measure. Same ink. */
  dashed?: boolean;
};

export type LineChartDatum = {
  /** Stable identity, such as an ISO date. */
  key: string;
  /** Full label for the margin label and screen readers, such as "Tue 15 Sep". */
  label: string;
  /** Short x-axis label. Leave it out to keep the axis quiet at that point. */
  axisLabel?: string;
  /** One value per series key. null or missing is a gap: the line breaks, it never drops to zero. */
  values: Record<string, number | null | undefined>;
};

export type LineChartProps = Omit<React.ComponentProps<"figure">, "children"> & {
  data: LineChartDatum[];
  series: LineChartSeries[];
  /** What is measured. Names the chart for assistive technology. */
  label: string;
  /** Plot height in pixels; the width follows the container. */
  height?: number;
  /** Number format for values (margin label, data table). Compact/scientific notation is not supported by the roll. */
  format?: Format;
  locale?: string;
  /** Formats the value axis. Defaults to a compact number such as 1.2K. */
  formatTick?: (value: number) => string;
  /** Header of the first column in the screen-reader table. */
  categoryLabel?: string;
  /** Show the overview strip and zoom window. */
  brush?: boolean;
  /** Initial window, as [first, last] data indexes. */
  defaultRange?: [number, number];
  /** Smallest window, in points. */
  minSpan?: number;
  /** Controlled inspected index; null for none. */
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
};

/* ---- motion ---- */
/** The rule follows the pointer on a short, critically damped spring: no overshoot, ~200 ms. */
const RULE = { type: "spring", stiffness: 640, damping: 52, restDelta: 0.001 } as const;
/** The label rides with the rule a hair behind, on its own spring, so it never stutters. */
const LABEL = { stiffness: 340, damping: 37, restDelta: 0.1 };
/** The value axis rescales as a surface: bounce 0, ~350 ms. */
const SCALE = { type: "spring", stiffness: 260, damping: 34 } as const;
/** The window settles from a flick with the release velocity, a touch of bounce. */
const SETTLE = { type: "spring", stiffness: 300, damping: 30 } as const;
/** Lines draw once, at the pace of a pen: a soft start and a long settle (--moon-ease-turn). */
const DRAW = { duration: 1.1, ease: [0.5, 0, 0.12, 1] } as const;

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const LANE = 30; // the margin above the plot that holds the label
const TICKS = 40; // the column on the right that holds the scale; the label may use its top
const PAD = 6; // room above the top gridline
const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
/** A real minus before a figure. The hyphen a formatter writes is shorter than a plus, and is often not read aloud. */
const minus = (text: string) => text.replace(/-(?=\p{Sc}?\d)/gu, "−");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clean = (v: number) => Number(v.toPrecision(12));
const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** Clean gridlines: the smallest step of 1, 2, 2.5 or 5 that covers the data in four rows or fewer (from Arc). */
function niceScale(low: number, high: number) {
  const lo = Math.min(0, low);
  const hi = Math.max(high, lo + 1);
  const magnitude = 10 ** Math.floor(Math.log10((hi - lo) / 4));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    const step = factor * magnitude;
    const bottom = Math.floor(lo / step) * step;
    const top = Math.ceil(hi / step) * step;
    if ((top - bottom) / step <= 4 + 1e-9) {
      const ticks: number[] = [];
      for (let v = bottom; v <= top + step / 2; v += step) ticks.push(clean(v));
      return { min: clean(bottom), max: clean(top), ticks };
    }
  }
  return { min: lo, max: hi, ticks: [lo, hi] };
}

const subscribeNothing = () => () => {};
/** Reduced motion only after hydration, so the server and first client render agree (from Arc). */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * Straight segments through the points, broken wherever a value is missing. Lone points come back separately, and so
 * do the ground under the line, down to `floor`, and the way across each gap.
 */
function segments(values: (number | null | undefined)[], from: number, to: number, x: (i: number) => number, y: (v: number) => number, floor: number) {
  let d = "";
  let ground = "";
  let across = "";
  const lone: [number, number][] = [];
  let run = 0;
  let before: [number, number] | null = null;
  for (let i = from; i <= to; i++) {
    const v = values[i];
    if (!has(v)) {
      if (run === 1 && has(values[i - 1])) lone.push([x(i - 1), y(values[i - 1] as number)]);
      if (run && before) ground += `L${before[0].toFixed(2)},${floor}Z`;
      run = 0;
      continue;
    }
    const at: [number, number] = [x(i), y(v)];
    const here = `${at[0].toFixed(2)},${at[1].toFixed(2)}`;
    if (!run && before) across += `M${before[0].toFixed(2)},${before[1].toFixed(2)}L${here}`;
    d += `${run ? "L" : "M"}${here}`;
    ground += run ? `L${here}` : `M${at[0].toFixed(2)},${floor}L${here}`;
    before = at;
    run++;
  }
  if (run && before) ground += `L${before[0].toFixed(2)},${floor}Z`;
  if (run === 1 && has(values[to])) lone.push([x(to), y(values[to] as number)]);
  return { d, lone, ground, across };
}

/** A short line sample: solid or dashed, in the series' ink. */
function Swatch({ dashed, lead }: { dashed?: boolean; lead?: boolean }) {
  return (
    <svg width="14" height="6" viewBox="0 0 14 6" aria-hidden data-lead={lead || undefined} className="moon-line-chart-swatch shrink-0 overflow-visible">
      <line x1="1" x2="13" y1="3" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={dashed ? "2 3.5" : undefined} />
    </svg>
  );
}

/**
 * A line chart for one or two measures over time. A hairline rule snaps
 * to real points and a margin label rolls the values; arrow keys walk the points;
 * a hidden table carries the data for screen readers. `brush` adds a zoom strip.
 */
export function LineChart({
  data,
  series,
  label,
  height = 200,
  format = DEFAULT_FORMAT,
  locale = "en-US",
  formatTick = (v) => minus(short.format(v)),
  categoryLabel = "Date",
  brush = false,
  defaultRange,
  minSpan = 4,
  active: activeProp,
  onActiveChange,
  className,
  ...props
}: LineChartProps) {
  const reduced = useReducedMotionSafe();
  const uid = `lc${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const figureRef = useRef<HTMLElement>(null);
  const inView = useInView(figureRef, { once: true, amount: 0.3 });
  const [stageRef, w] = useWidth<HTMLDivElement>();
  const [stripRef, sw] = useWidth<HTMLDivElement>();
  const ruleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef(new Map<string, HTMLSpanElement>());

  const n = data.length;
  const last = Math.max(0, n - 1);
  const empty = n === 0;
  const primary = series[0];
  const written = useMemo(() => {
    const by = new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions);
    return (v: number) => minus(by.format(v));
  }, [locale, format]);
  const signs = (format as Intl.NumberFormatOptions).signDisplay !== undefined;
  const columns = useMemo(() => series.map((s) => data.map((d) => d.values[s.key])), [series, data]);
  const anyAt = useCallback((i: number) => columns.some((c) => has(c[i])), [columns]);

  /* ---- the window (index units) ---- */
  const least = Math.min(minSpan, last);
  const fit = useCallback(
    ([s, e]: [number, number]): [number, number] => {
      const span = clamp(e - s, least, last);
      const start = clamp(s, 0, last - span);
      return [start, start + span];
    },
    [last, least],
  );
  const [view, setView] = useState<[number, number]>(() => fit(defaultRange ?? [0, last]));
  const viewRef = useRef(view);
  const flight = useRef<{ stop: () => void } | null>(null);
  const place = (next: [number, number]) => {
    viewRef.current = next;
    setView(next);
  };
  const [s, e] = brush ? view : [0, Math.max(1, last)];
  const span = e - s || 1;
  const xOf = useCallback((i: number) => ((i - s) / span) * w, [s, span, w]);
  const i0 = clamp(Math.floor(s), 0, last);
  const i1 = clamp(Math.ceil(e), 0, last);

  /* ---- value scale: fits what is in view and springs there ---- */
  let lo = Infinity;
  let hi = -Infinity;
  for (const col of columns)
    for (let i = i0; i <= i1; i++) {
      const v = col[i];
      if (has(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  const target = Number.isFinite(lo) ? niceScale(lo, hi) : niceScale(0, 1);
  const yMin = useMotionValue(target.min);
  const yMax = useMotionValue(target.max);
  const [scaleNow, setScaleNow] = useState({ min: target.min, max: target.max });
  const syncScale = () => setScaleNow({ min: yMin.get(), max: yMax.get() });
  useMotionValueEvent(yMin, "change", syncScale);
  useMotionValueEvent(yMax, "change", syncScale);
  useEffect(() => {
    if (reduced) {
      yMin.jump(target.min);
      yMax.jump(target.max);
      syncScale();
      return;
    }
    const a = animate(yMin, target.min, SCALE);
    const b = animate(yMax, target.max, SCALE);
    return () => {
      a.stop();
      b.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.min, target.max, reduced]);
  const plotTop = PAD;
  const yOf = useCallback(
    (v: number) => plotTop + (1 - (v - scaleNow.min) / (scaleNow.max - scaleNow.min || 1)) * (height - plotTop - 1),
    [scaleNow, height, plotTop],
  );

  const paths = useMemo(
    () => (w ? columns.map((col) => segments(col, Math.max(0, i0 - 1), Math.min(last, i1 + 1), xOf, yOf, height - 1)) : []),
    [columns, i0, i1, last, w, xOf, yOf, height],
  );

  /* ---- draw in once ---- */
  const drawn = useMotionValue(0);
  const clipWidth = useTransform(drawn, [0, 1], [0, w + 12]);
  useEffect(() => {
    if (empty || !w) return;
    if (reduced) return void drawn.jump(1);
    if (!inView || drawn.get() >= 1) return;
    const c = animate(drawn, 1, DRAW);
    return () => c.stop();
  }, [drawn, empty, inView, reduced, w]);

  /* ---- one series picked out from the legend ---- */
  const [pinned, setPinned] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  /** Set when focus is handed back after Clear: that focus does not light the key up again. */
  const quietFocus = useRef(false);
  const picked = series.length > 1 ? (preview ?? pinned) : null;
  /** The series the chart is about: the first, unless it is itself only for comparison. */
  const lead = (sr: LineChartSeries) => sr === series[0] && !sr.dashed;
  const dim = (key: string) => (picked !== null && picked !== key ? "" : undefined);
  const clearPin = () => {
    const was = series.findIndex((sr) => sr.key === pinned);
    setPinned(null);
    setPreview(null);
    // Clear hides itself, so focus goes back to the key that was pinned, without previewing it
    const keys = legendRef.current?.querySelectorAll<HTMLButtonElement>("[data-slot=moon-line-chart-legend-item]");
    if (document.activeElement?.matches("[data-slot=moon-line-chart-legend-clear]") && keys?.[was]) {
      quietFocus.current = true;
      keys[was].focus();
    }
  };

  /* ---- inspection ---- */
  const [own, setOwn] = useState<number | null>(null);
  const raw = activeProp !== undefined ? activeProp : own;
  const active = raw === null || empty || raw < i0 || raw > i1 ? null : raw;
  const viaKeys = useRef(false);
  const setActive = (i: number | null, keys = false) => {
    viaKeys.current = keys;
    if (activeProp === undefined) setOwn(i);
    if (i !== raw) onActiveChange?.(i);
  };
  // the rest reading: the latest point that has a value in view
  let rest = i1;
  while (rest > i0 && !anyAt(rest)) rest--;
  const shown = active ?? rest;
  const reading = data[shown];

  const cursor = useMotionValue(shown);
  const labelTarget = useMotionValue(0);
  const labelX = useSpring(labelTarget, LABEL);
  const wasActive = useRef(false);
  const caught = useRef(false);
  const live = useRef({ xOf, yOf, w, columns, active, rest, reduced });
  live.current = { xOf, yOf, w, columns, active, rest, reduced };

  // One writer for the rule, the dots and the label position.
  const paint = useCallback(() => {
    const { xOf, yOf, w, columns, active, rest, reduced } = live.current;
    if (!w) return;
    const at = cursor.get();
    const cx = clamp(xOf(at), 0, w);
    const rule = ruleRef.current;
    if (rule) rule.style.transform = `translateX(${Math.round(cx - 0.5)}px)`;
    series.forEach((sr, k) => {
      const dot = dotRefs.current.get(sr.key);
      if (!dot) return;
      const a = Math.floor(at);
      const b = Math.ceil(at);
      const va = columns[k][a];
      const vb = columns[k][b];
      const ok = active !== null && has(va) && has(vb);
      dot.style.opacity = ok ? "var(--dot-ink, 1)" : "0";
      if (ok) dot.style.transform = `translate(${cx.toFixed(2)}px, ${yOf(va + (vb - va) * (at - a)).toFixed(2)}px)`;
    });
    const label = labelRef.current;
    if (label) {
      const lw = label.offsetWidth;
      const lx = active === null ? xOf(rest) : cx;
      // over the plot while there is room there, and into the scale's column on a narrow one
      const tx = Math.round(clamp(lx - lw / 2, Math.min(0, w + TICKS - lw), Math.max(0, w - lw)));
      labelTarget.set(tx);
      // once the label has caught the rule it rides it exactly; only pointer trips to and
      // from the line ends run on the label's own spring (never under reduced motion or keys)
      if (reduced || viaKeys.current || (active !== null && caught.current)) labelX.jump(tx);
    }
  }, [cursor, labelTarget, labelX, series]);
  useMotionValueEvent(cursor, "change", paint);
  useMotionValueEvent(labelX, "change", (x) => {
    if (live.current.active !== null && Math.abs(x - labelTarget.get()) < 1) caught.current = true;
  });
  useLayoutEffect(paint);

  useEffect(() => {
    const keys = viaKeys.current || reduced;
    if (active === null) {
      wasActive.current = false;
      caught.current = false;
      return;
    }
    // first touch: the rule appears where the pointer is; after that it glides point to point
    if (!wasActive.current || keys) {
      cursor.jump(active);
      if (keys) {
        caught.current = true;
        paint();
        labelX.jump(labelTarget.get());
      }
      wasActive.current = true;
      return;
    }
    const c = animate(cursor, active, RULE);
    return () => c.stop();
  }, [active, cursor, labelTarget, labelX, paint, reduced]);

  // the label jumps into place on load, resize and under reduced motion; at rest it also
  // re-seats when its own width changes (fonts, the digits settling)
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (!w) return;
    paint();
    if (!placed.current || reduced) labelX.jump(labelTarget.get());
    placed.current = true;
    if (labelRef.current) labelRef.current.dataset.placed = "";
  }, [w, reduced, labelTarget, labelX, paint]);
  useEffect(() => {
    const label = labelRef.current;
    if (!label) return;
    const ro = new ResizeObserver(() => {
      paint();
      if (live.current.active === null && !labelX.isAnimating()) labelX.jump(labelTarget.get());
    });
    ro.observe(label);
    return () => ro.disconnect();
  }, [labelTarget, labelX, paint]);

  const nearest = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect?.width) return null;
    const t = s + ((clientX - rect.left) / rect.width) * span;
    let best: number | null = null;
    for (let d = 0; d <= i1 - i0; d++) {
      for (const i of [Math.round(t) - d, Math.round(t) + d]) {
        if (i >= i0 && i <= i1 && anyAt(i) && (best === null || Math.abs(i - t) < Math.abs(best - t))) best = i;
      }
      if (best !== null) break;
    }
    return best;
  };

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= i0 && i <= i1; i += dir) if (anyAt(i)) return i;
    return from;
  };

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (empty) return;
    if (ev.key === "Escape" && active !== null) {
      ev.preventDefault();
      return setActive(null, true);
    }
    const from = active ?? rest;
    const page = Math.max(1, Math.round((i1 - i0) / 6));
    let next: number | undefined;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") next = active === null ? rest : step(from, -1);
    else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") next = active === null ? rest : step(from, 1);
    else if (ev.key === "PageDown") next = clamp(from - page, i0, i1);
    else if (ev.key === "PageUp") next = clamp(from + page, i0, i1);
    else if (ev.key === "Home") next = step(i0 - 1, 1);
    else if (ev.key === "End") next = step(i1 + 1, -1);
    if (next === undefined) return;
    ev.preventDefault();
    setActive(next, true);
  };

  /* ---- overview strip ---- */
  const ox = (i: number) => (i / (last || 1)) * sw;
  const overview = useMemo(() => {
    if (!brush || !sw || !primary) return "";
    const col = columns[0];
    let top = 0;
    for (const v of col) if (has(v)) top = Math.max(top, v);
    const scale = niceScale(0, top || 1);
    return segments(col, 0, last, (i) => (i / (last || 1)) * sw, (v) => 5 + (1 - (v - scale.min) / (scale.max - scale.min || 1)) * 31, 36).d;
  }, [brush, sw, primary, columns, last]);
  // the window stays on the strip; a rubber-band stretch shows in the plot above
  const wx0 = clamp(ox(s), 0, sw);
  const wx1 = clamp(ox(e), 0, sw);

  type Drag = { mode: "start" | "end" | "pan" | "new"; x: number; from: [number, number]; anchor: number; moved: boolean; trail: { t: number; v: number }[] };
  const drag = useRef<Drag | null>(null);
  const toIndex = (clientX: number) => {
    const r = stripRef.current?.getBoundingClientRect();
    return r?.width ? clamp(((clientX - r.left) / r.width) * last, 0, last) : 0;
  };
  /** Rubber band: past an end the window moves a fifth of the distance. */
  const loose = ([a, b]: [number, number]): [number, number] => {
    const width = b - a;
    if (a < 0) return [a * 0.2, a * 0.2 + width];
    if (b > last) {
      const over = (b - last) * 0.2;
      return [last - width + over, last + over];
    }
    return [a, b];
  };
  const settleTo = (next: [number, number], velocity = 0) => {
    flight.current?.stop();
    const from = viewRef.current;
    const to = fit(next);
    if (reduced) return place(to);
    const width0 = from[1] - from[0];
    const width1 = to[1] - to[0];
    flight.current = animate(0, 1, {
      ...SETTLE,
      velocity: velocity && to[0] !== from[0] ? velocity / (to[0] - from[0]) : 0,
      onUpdate: (p) => {
        const a = from[0] + (to[0] - from[0]) * p;
        place([a, a + width0 + (width1 - width0) * p]);
      },
    });
  };

  const onStripDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (empty || ev.button > 0) return;
    const r = stripRef.current!.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * sw;
    const grip = ev.pointerType === "mouse" ? 8 : 16;
    const mode: Drag["mode"] =
      Math.abs(px - wx0) <= grip && px <= (wx0 + wx1) / 2 ? "start" : Math.abs(px - wx1) <= grip ? "end" : px > wx0 && px < wx1 ? "pan" : "new";
    flight.current?.stop();
    drag.current = { mode, x: ev.clientX, from: viewRef.current, anchor: toIndex(ev.clientX), moved: false, trail: [{ t: ev.timeStamp, v: viewRef.current[0] }] };
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    ev.currentTarget.dataset.dragging = mode;
    if (active !== null) setActive(null);
  };
  const onStripMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(ev.clientX - d.x) < 3) return;
    d.moved = true;
    const t = toIndex(ev.clientX);
    const [a, b] = d.from;
    let next: [number, number];
    if (d.mode === "pan") next = loose([a + t - d.anchor, b + t - d.anchor]);
    else if (d.mode === "start") next = [clamp(t, 0, b - least), b];
    else if (d.mode === "end") next = [a, clamp(t, a + least, last)];
    else {
      next = [Math.min(d.anchor, t), Math.max(d.anchor, t)];
      if (next[1] - next[0] < least) next = t >= d.anchor ? [next[0], next[0] + least] : [next[1] - least, next[1]];
      next = fit(next);
    }
    d.trail.push({ t: ev.timeStamp, v: next[0] });
    if (d.trail.length > 6) d.trail.shift();
    place(next); // 1:1 with the finger: no spring while tracking
  };
  const onStripUp = (ev: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    delete ev.currentTarget.dataset.dragging;
    if (!d) return;
    if (!d.moved) {
      if (d.mode === "new") {
        const half = (viewRef.current[1] - viewRef.current[0]) / 2;
        settleTo([d.anchor - half, d.anchor + half]);
      }
      return;
    }
    if (d.mode !== "pan") return;
    // carry the release velocity (index units per second) into the settle: only the last
    // 100 ms of movement counts, and a pointer that rested before letting go throws nothing
    const recent = d.trail.filter((s) => ev.timeStamp - s.t <= 100);
    const first = recent[0];
    const lastT = recent[recent.length - 1];
    const rested = !lastT || ev.timeStamp - lastT.t > 50;
    const dt = first && lastT ? (lastT.t - first.t) / 1000 : 0;
    const v = !rested && dt > 0 ? (lastT.v - first.v) / dt : 0;
    const [a, b] = viewRef.current;
    settleTo([a + v * 0.12, b + v * 0.12], v);
  };

  const onHandleKey = (ev: React.KeyboardEvent, edge: "start" | "end" | "window") => {
    const [a, b] = viewRef.current;
    const width = b - a;
    const big = ev.shiftKey || ev.key.startsWith("Page");
    const dir = ({ ArrowLeft: -1, ArrowDown: -1, PageDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 1 } as Record<string, number>)[ev.key];
    let next: [number, number] | null = null;
    if (ev.key === "Escape") next = [0, last];
    else if (ev.key === "Home") next = edge === "end" ? [a, a + least] : [0, edge === "window" ? width : b];
    else if (ev.key === "End") next = edge === "start" ? [b - least, b] : [edge === "window" ? last - width : a, last];
    else if (dir) {
      const move = dir * (big ? 5 : 1);
      next =
        edge === "window"
          ? [Math.round(a) + move, Math.round(a) + move + width]
          : edge === "start"
            ? [Math.min(Math.round(a) + move, b - least), b]
            : [a, Math.max(Math.round(b) + move, a + least)];
    }
    if (!next) return;
    ev.preventDefault();
    flight.current?.stop();
    place(fit(next)); // keyboard: immediate
  };

  /* ---- axis labels: at most one per 72 px, counted back from the latest ---- */
  const picks = useMemo(() => {
    if (!w) return [];
    const labelled: number[] = [];
    for (let i = i0; i <= i1; i++) if (data[i]?.axisLabel) labelled.push(i);
    const room = Math.max(2, Math.floor(w / 72));
    const stride = Math.ceil(labelled.length / room);
    return labelled.reverse().filter((_, r) => r % stride === 0).reverse();
  }, [data, i0, i1, w]);

  const fmt = (v: number | null | undefined) => (has(v) ? written(v) : "no data");
  const valueText = reading ? `${reading.label}: ${series.map((sr) => `${sr.label} ${fmt(reading.values[sr.key])}`).join(", ")}` : "";
  const summary = empty
    ? `${label}. No data.`
    : `${label}, ${data[i0].label} to ${data[i1].label}. ${series.map((sr) => `${sr.label}, latest ${fmt(data[rest]?.values[sr.key])}`).join(". ")}.`;
  // stepping from point to point the values change at once; only the return to the
  // rest reading rolls (never from keys or under reduced motion)
  const roll = !reduced && !viaKeys.current && active === null;

  return (
    <figure ref={figureRef} data-slot="moon-line-chart" className={cn("moon-line-chart m-0 grid min-w-0 gap-2", className)} aria-label={label} {...props}>
      {series.length > 1 && (
        <div
          ref={legendRef}
          data-slot="moon-line-chart-legend"
          role="group"
          aria-label="Series"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]/[18px]"
          onKeyDown={(ev) => {
            if (ev.key === "Escape" && (pinned !== null || preview !== null)) {
              ev.preventDefault();
              ev.stopPropagation();
              clearPin();
            }
          }}
        >
          {series.map((sr) => (
            <button
              key={sr.key}
              type="button"
              data-slot="moon-line-chart-legend-item"
              aria-pressed={pinned === sr.key}
              data-dim={dim(sr.key)}
              className="moon-line-chart-key moon-target"
              onClick={() => setPinned((p) => (p === sr.key ? null : sr.key))}
              onPointerEnter={(ev) => ev.pointerType === "mouse" && setPreview(sr.key)}
              onPointerLeave={(ev) => ev.pointerType === "mouse" && setPreview(null)}
              onFocus={(ev) => {
                if (quietFocus.current) quietFocus.current = false;
                else if (ev.currentTarget.matches(":focus-visible")) setPreview(sr.key);
              }}
              onBlur={() => setPreview(null)}
            >
              <span className="moon-line-chart-key-swatch text-foreground">
                <Swatch dashed={sr.dashed} lead={lead(sr)} />
              </span>
              <span className="moon-line-chart-key-label">{sr.label}</span>
            </button>
          ))}
          {/* always laid out, so nothing moves when it appears; hidden from focus and assistive tech until a series is pinned */}
          <button type="button" data-slot="moon-line-chart-legend-clear" data-shown={pinned !== null || undefined} className="moon-line-chart-clear moon-target" onClick={clearPin}>
            Clear
          </button>
        </div>
      )}
      <div className="grid min-w-0" style={{ gridTemplateColumns: `minmax(0, 1fr) ${TICKS}px` }}>
        <div
          ref={stageRef}
          data-slot="moon-line-chart-plot"
          data-active={active !== null || undefined}
          className="moon-line-chart-plot relative col-start-1 row-start-1 min-w-0 outline-none"
          style={{ paddingTop: LANE }}
          role="slider"
          tabIndex={empty ? -1 : 0}
          aria-label={`${label}. Arrow keys read each point.`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={Math.max(1, n)}
          aria-valuenow={shown + 1}
          aria-valuetext={valueText}
          onKeyDown={onKeyDown}
          onFocus={(ev) => {
            if (ev.currentTarget.matches(":focus-visible") && !empty && active === null) setActive(rest, true);
          }}
          onBlur={() => active !== null && setActive(null)}
          onPointerDown={(ev) => {
            if (empty) return;
            if (ev.pointerType !== "mouse") ev.currentTarget.setPointerCapture?.(ev.pointerId);
            setActive(nearest(ev.clientX));
          }}
          onPointerMove={(ev) => {
            if (!empty && (ev.pointerType === "mouse" || ev.buttons)) {
              const i = nearest(ev.clientX);
              if (i !== active) setActive(i);
            }
          }}
          onPointerUp={(ev) => ev.pointerType !== "mouse" && setActive(null)}
          onPointerCancel={() => setActive(null)}
          onPointerLeave={(ev) => ev.pointerType === "mouse" && setActive(null)}
        >
          <svg className="block overflow-visible" width="100%" height={height} aria-hidden focusable="false">
            <defs>
              <linearGradient id={`${uid}-ground`} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={plotTop} y2={height}>
                <stop className="moon-line-chart-ground-top" offset={0} />
                <stop className="moon-line-chart-ground-foot" offset={1} />
              </linearGradient>
              <clipPath id={`${uid}-draw`}>
                <motion.rect x={-6} y={-8} height={height + 16} style={{ width: clipWidth }} />
              </clipPath>
              <clipPath id={`${uid}-plot`}>
                {/* zoomed in, a line runs on past the first day shown: it stops at the grid, where the grid does */}
                <rect x={i0 > 0 ? 0 : -3} y={-8} width={w + 6 - (i0 > 0 ? 3 : 0)} height={height + 16} />
              </clipPath>
            </defs>
            <AnimatePresence initial={false}>
              {target.ticks.slice(1).map((v) => (
                <motion.line
                  key={v}
                  className="moon-line-chart-grid"
                  x1={0}
                  x2={w}
                  y1={Math.round(yOf(v)) + 0.5}
                  y2={Math.round(yOf(v)) + 0.5}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.4, ease: [0.2, 0.8, 0.12, 1] } }}
                  exit={{ opacity: 0, transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } }}
                />
              ))}
            </AnimatePresence>
            <line className="moon-line-chart-baseline" x1={0} x2={w} y1={height - 0.5} y2={height - 0.5} />
            <g clipPath={`url(#${uid}-plot)`}>
              <g clipPath={`url(#${uid}-draw)`}>
                {series.map((sr, k) => (
                  <g key={sr.key} data-series={k} className="moon-line-chart-series" data-lead={lead(sr) || undefined} data-dim={dim(sr.key)} data-strong={picked === sr.key || undefined}>
                    {lead(sr) && <path fill={`url(#${uid}-ground)`} d={paths[k]?.ground ?? ""} />}
                    {/* missing, not broken: dots go across to where it goes on */}
                    {!sr.dashed && paths[k]?.across && <path className="moon-line-chart-across" d={paths[k].across} />}
                    <path className="moon-line-chart-line" data-dashed={sr.dashed || undefined} d={paths[k]?.d ?? ""} />
                    {paths[k]?.lone.map(([x, y]) => (
                      <circle key={`${x}`} className="moon-line-chart-lone" cx={x} cy={y} r={1.75} />
                    ))}
                  </g>
                ))}
              </g>
            </g>
            {/* the latest there is, which is what the margin tells at rest */}
            {!empty && w > 0 && lead(series[0]) && has(columns[0]?.[rest]) && (
              <g clipPath={`url(#${uid}-draw)`} className="moon-line-chart-series" data-dim={dim(series[0].key)}>
                <circle className="moon-line-chart-latest" cx={xOf(rest)} cy={yOf(columns[0][rest] as number)} r={3.5} />
              </g>
            )}
          </svg>

          {/* what follows the pointer: the hairline rule, from the label down to the baseline, and a dot on each line */}
          <div aria-hidden className="moon-line-chart-moving">
            <div ref={ruleRef} data-slot="moon-line-chart-rule" className="moon-line-chart-rule" style={{ top: LANE - 6, height: height + 6 }} />
            {series.map((sr) => (
              <span
                key={sr.key}
                data-dashed={sr.dashed || undefined}
                data-lead={lead(sr) || undefined}
                data-dim={dim(sr.key)}
                className="moon-line-chart-dot"
                style={{ top: LANE }}
                ref={(el) => {
                  if (el) dotRefs.current.set(sr.key, el);
                  else dotRefs.current.delete(sr.key);
                }}
              />
            ))}
          </div>

          {empty && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">No data</p>}
        </div>

        {/* the margin label: the end label at rest, the reading while inspecting */}
        <div aria-hidden data-active={active !== null || undefined} className="moon-line-chart-lane relative col-span-2 col-start-1 row-start-1 h-5 min-w-0">
          <motion.div ref={labelRef} data-slot="moon-line-chart-label" className="moon-line-chart-label" style={{ x: labelX }}>
            <span className="moon-line-chart-label-date">{reading?.label ?? ""}</span>
            {series.map((sr) => {
              const v = reading?.values[sr.key];
              return (
                <span key={sr.key} data-dim={dim(sr.key)} className="moon-line-chart-label-series inline-flex shrink-0 items-center gap-1.5">
                  <Swatch dashed={sr.dashed} lead={lead(sr)} />
                  {has(v) ? (
                    <NumberFlow
                      value={signs ? v : Math.abs(v)}
                      prefix={!signs && v < 0 ? "−" : undefined}
                      format={format}
                      locales={locale}
                      animated={roll}
                      willChange
                      transformTiming={{ duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" }}
                      spinTiming={{ duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" }}
                      opacityTiming={{ duration: 280, easing: "ease-out" }}
                      className="moon-line-chart-value"
                    />
                  ) : (
                    <span className="text-muted-foreground">no data</span>
                  )}
                </span>
              );
            })}
          </motion.div>
        </div>

        <div aria-hidden className="relative col-start-2 row-start-1" style={{ marginTop: LANE }}>
          {target.ticks.map((v) => (
            <span key={v} className="moon-line-chart-tick" style={{ transform: `translateY(${Math.round(yOf(v))}px)` }}>
              <span className="-translate-y-1/2">{formatTick(v)}</span>
            </span>
          ))}
        </div>

        <div aria-hidden className="relative h-6 min-w-0">
          {picks.map((i) => {
            const x = xOf(i);
            const shift = x < 24 ? "0%" : x > w - 24 ? "-100%" : "-50%";
            return (
              <span key={data[i].key} className="moon-line-chart-axis" style={{ transform: `translateX(${Math.round(x)}px) translateX(${shift})` }}>
                {data[i].axisLabel}
              </span>
            );
          })}
        </div>
        <span />

        {brush && !empty && (
          <div
            ref={stripRef}
            data-slot="moon-line-chart-brush"
            className="moon-line-chart-strip relative mt-2 h-10 min-w-0"
            onPointerDown={onStripDown}
            onPointerMove={onStripMove}
            onPointerUp={onStripUp}
            onPointerCancel={(ev) => {
              drag.current = null;
              delete ev.currentTarget.dataset.dragging;
            }}
            onDoubleClick={() => settleTo([0, last])}
          >
            <div aria-hidden className="moon-line-chart-strip-clip">
              <svg className="absolute inset-0 block" width="100%" height="40" aria-hidden focusable="false">
                <path className="moon-line-chart-overview" d={overview} />
              </svg>
              <div aria-hidden className="moon-line-chart-veil" style={{ transform: `translateX(${wx0 - sw}px)` }} />
              <div aria-hidden className="moon-line-chart-veil" style={{ transform: `translateX(${wx1}px)` }} />
            </div>
            <div
              className="moon-line-chart-window"
              role="slider"
              tabIndex={0}
              aria-label={`${label}, visible range`}
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={Math.round(s)}
              aria-valuetext={`${data[i0].label} to ${data[i1].label}`}
              style={{ transform: `translateX(${wx0}px)`, width: Math.max(0, wx1 - wx0) }}
              onKeyDown={(ev) => onHandleKey(ev, "window")}
            />
            {(["start", "end"] as const).map((edge) => (
              <div
                key={edge}
                className="moon-line-chart-handle"
                role="slider"
                tabIndex={0}
                aria-label={edge === "start" ? "Range start" : "Range end"}
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={Math.round(edge === "start" ? s : e)}
                aria-valuetext={data[edge === "start" ? i0 : i1].label}
                style={{ transform: `translateX(${edge === "start" ? wx0 : wx1}px)` }}
                onKeyDown={(ev) => onHandleKey(ev, edge)}
              >
                <span className="moon-line-chart-grip" />
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="sr-only">{summary}</p>
      {!empty && <DataTable data={data} series={series} label={label} categoryLabel={categoryLabel} written={written} />}
    </figure>
  );
}

/** The screen-reader table. Memoized: the chart re-renders every frame while the scale
 * springs or the window pans, and none of that changes the data. */
const DataTable = memo(function DataTable({
  data,
  series,
  label,
  categoryLabel,
  written,
}: {
  data: LineChartDatum[];
  series: LineChartSeries[];
  label: string;
  categoryLabel: string;
  written: (v: number) => string;
}) {
  const fmt = (v: number | null | undefined) => (has(v) ? written(v) : "no data");
  return (
    // Firefox keeps a table its own size when it is hidden, so the box around it is hidden instead
    <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{categoryLabel}</th>
            {series.map((sr) => (
              <th key={sr.key} scope="col">
                {sr.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              {series.map((sr) => (
                <td key={sr.key}>{fmt(d.values[sr.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
