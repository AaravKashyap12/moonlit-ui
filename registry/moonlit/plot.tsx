"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useSpring, type Transition } from "motion/react";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./plot.css";

/*
 * What the charts share: a scale with round numbers, gridlines and ticks, the
 * hairline rule, and the label that rides with it in the margin.
 *
 * It is drawn to match Line chart, so a page of different charts reads as one
 * hand: values down the right, 11 px ticks, no box round the plot, and what you
 * are reading written above it instead of in a floating box.
 */

/** The margin above a plot that holds the reading. */
export const LANE = 30;
/** Room above the top gridline. */
export const PAD = 6;

/** A value axis settling on new numbers: no bounce, about 350 ms. */
export const SCALE: Transition = { type: "spring", stiffness: 260, damping: 34 };
/** The label rides a hair behind the rule, so it never stutters. */
const RIDE = { stiffness: 340, damping: 37, restDelta: 0.1 };

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

const short = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
/** A real minus before a figure. The hyphen a formatter writes is shorter than a plus, and is often not read aloud. */
export const minus = (text: string) => text.replace(/-(?=\p{Sc}?\d)/gu, "−");
export const compact = (v: number) => minus(short.format(v));
/** Writes a figure as the reader's language does, with that minus. */
export const writer = (locale: string | undefined, format: object) => {
  const by = new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions);
  return { format: (v: number) => minus(by.format(v)) };
};

/**
 * Round numbers that cover the data, in at most `rows` rows. Zero is always on the
 * scale unless `zero` is false, which only suits marks that are read by position, never by length.
 */
export function roundScale(low: number, high: number, { rows = 5, zero = true }: { rows?: number; zero?: boolean } = {}) {
  let lo = zero ? Math.min(0, low) : low;
  let hi = zero ? Math.max(0, high) : high;
  if (hi - lo < 1e-9) hi = lo + 1;
  const rough = (hi - lo) / rows;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const steps = [1, 2, 2.5, 5, 10, 20].map((k) => k * unit);
  const step = steps.find((s) => Math.ceil(hi / s - 1e-9) - Math.floor(lo / s + 1e-9) <= rows) ?? steps[steps.length - 1]!;
  const first = Math.floor(lo / step + 1e-9);
  const last = Math.ceil(hi / step - 1e-9);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
  lo = ticks[0]!;
  hi = ticks[ticks.length - 1]!;
  return { min: lo, max: hi, ticks };
}

const watchMotion = (told: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", told);
  return () => query.removeEventListener("change", told);
};
/** True when the reader asked for less motion. False on the server and in the first render, so the two agree. */
export function useStill() {
  return useSyncExternalStore(watchMotion, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
}

/** The width of an element, kept up to date. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Numbers that travel to their new values together, and can be sent somewhere else on the way. */
export function useGlide(to: number[], { still = false, spring = SCALE }: { still?: boolean; spring?: Transition } = {}) {
  const [now, setNow] = useState(to);
  const at = useRef(to);
  const key = to.join();
  useLayoutEffect(() => {
    const put = (next: number[]) => {
      at.current = next;
      setNow(next);
    };
    const from = at.current;
    if (from.length === to.length && from.every((v, i) => v === to[i])) return;
    if (still || from.length !== to.length) return put(to);
    const run = animate(0, 1, { ...spring, onUpdate: (t) => put(from.map((v, i) => v + (to[i]! - v) * t)), onComplete: () => put(to) } as Transition);
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, still]);
  return now.length === to.length ? now : to;
}

/**
 * The same for things with names. What was there travels to its new numbers, what is new starts from `born`,
 * and what has gone is gone. Sending it somewhere else on the way starts from where everything is.
 * `thrown` says where some of them start this once, such as the hand that let go of one: a new function each time.
 */
export function useGlideMap(to: Map<string, number[]>, { still = false, spring = SCALE, born, thrown }: { still?: boolean; spring?: Transition; born?: (to: number[], key: string) => number[]; thrown?: (to: number[], key: string) => number[] | undefined } = {}) {
  const [now, setNow] = useState(to);
  const at = useRef(to);
  const key = [...to].map(([k, v]) => `${k}:${v.map((n) => n.toFixed(3)).join()}`).join("|");
  const last = useRef(key);
  const birth = useRef(born);
  birth.current = born;
  const caught = useRef(thrown);
  useLayoutEffect(() => {
    const put = (next: Map<string, number[]>) => {
      at.current = next;
      setNow(next);
    };
    const hand = thrown !== caught.current ? thrown : undefined;
    caught.current = thrown;
    if (!hand && last.current === key && at.current.size === to.size && [...to].every(([k, v]) => at.current.get(k)?.every((n, i) => n === v[i]))) return;
    last.current = key;
    if (still) return put(to);
    const from = new Map([...to].map(([k, v]) => [k, hand?.(v, k) ?? at.current.get(k) ?? birth.current?.(v, k) ?? v]));
    // before anything is painted, or it would be seen for a moment where it came from
    if (hand) put(from);
    const run = animate(0, 1, { ...spring, onUpdate: (t) => put(new Map([...to].map(([k, v]) => [k, v.map((n, i) => from.get(k)![i]! + (n - from.get(k)![i]!) * t)]))), onComplete: () => put(to) } as Transition);
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, still, thrown]);
  return now;
}

/** Which of the labelled points to print: no two closer than `room` pixels, counted back from the last. */
export function thin(labelled: number[], width: number, room = 72) {
  if (!width || !labelled.length) return [];
  const every = Math.ceil(labelled.length / Math.max(2, Math.floor(width / room)));
  const end = labelled.length - 1;
  return labelled.filter((_, i) => (end - i) % every === 0);
}

/** Gridlines behind a plot, one for each tick except the first, and the line it stands on. */
export function PlotGrid({ ticks, y, width, base }: { ticks: number[]; y: (v: number) => number; width: number; base?: number }) {
  return (
    <>
      {ticks.map((v) => (
        <line key={v} className="moon-plot-grid" x1={0} x2={width} y1={Math.round(y(v)) + 0.5} y2={Math.round(y(v)) + 0.5} />
      ))}
      {base !== undefined && <line className="moon-plot-base" x1={0} x2={width} y1={Math.round(base) + 0.5} y2={Math.round(base) + 0.5} />}
    </>
  );
}

/** The value ticks, down the right. */
export function PlotTicks({ ticks, y, format = compact, faint }: { ticks: number[]; y: (v: number) => number; format?: (v: number) => string; faint?: (v: number) => boolean }) {
  return ticks.map((v) => (
    <span key={v} className="moon-plot-tick" data-faint={faint?.(v) || undefined} style={{ transform: `translateY(${Math.round(y(v))}px)` }}>
      <span>{format(v)}</span>
    </span>
  ));
}

/** The labels under a plot. Those at the ends lean in by what it takes and no more, so none is cut off and none meets its neighbour. */
export function PlotAxis({ labels, width }: { labels: { key: string; x: number; text: React.ReactNode }[]; width: number }) {
  return (
    <div aria-hidden className="relative h-6 min-w-0">
      {labels.map(({ key, x, text }) => (
        <span key={key} className="moon-plot-axis" style={{ transform: `translateX(clamp(0px, ${Math.round(x)}px - 50%, ${Math.round(width)}px - 100%))` }}>
          {text}
        </span>
      ))}
    </div>
  );
}

/**
 * The reading, in the margin over the plot. At rest it sits over the point it describes; while someone
 * reads, it rides with them, and it never leaves the plot's edges.
 */
export function PlotReading({
  x,
  width,
  reading,
  instant,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof motion.div>, "style"> & {
  /** The point being read, in pixels from the left. */
  x: number;
  width: number;
  /** Someone is reading, rather than the chart at rest. */
  reading: boolean;
  /** Go at once: from the keyboard, or when motion is reduced. */
  instant: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const target = useMotionValue(0);
  const left = useSpring(target, RIDE);
  const caught = useRef(false);
  const seated = useRef(false);
  const live = useRef({ x, width, reading, instant });
  live.current = { x, width, reading, instant };
  const seat = useCallback(() => {
    const el = ref.current;
    const { x, width, reading, instant } = live.current;
    if (!el || !width) return;
    const own = el.offsetWidth;
    const to = Math.round(clamp(x - own / 2, 0, Math.max(0, width - own)));
    target.set(to);
    if (!reading) caught.current = false;
    // once it has caught up with the rule it rides it exactly; only trips to and from rest take their time
    if (instant || !seated.current || (reading && caught.current)) left.jump(to);
    if (!seated.current) {
      seated.current = true;
      el.dataset.seated = "";
    }
  }, [left, target]);
  useMotionValueEvent(left, "change", (v) => {
    if (live.current.reading && Math.abs(v - target.get()) < 1) caught.current = true;
  });
  useLayoutEffect(seat);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      seat();
      if (!live.current.reading && !left.isAnimating()) left.jump(target.get());
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [left, seat, target]);
  return (
    <motion.div ref={ref} aria-hidden data-reading={reading || undefined} className={cn("moon-plot-reading", className)} {...props} style={{ x: left }}>
      {children}
    </motion.div>
  );
}

/**
 * Every value, for screen readers. The wrapper does the hiding: Firefox lets a table that is hidden by
 * itself keep its size, and it then swallows presses meant for the chart.
 */
export const PlotTable = memo(function PlotTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="moon-plot-table sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              {cells.map((c, k) => (
                <td key={k}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
