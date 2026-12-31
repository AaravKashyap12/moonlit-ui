"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./range-dots.css";

/*
 * Range slider, over the things themselves.
 *
 * Each dot is one thing you could choose, standing at its value. The dots between the handles are lit; point at
 * one and it says what it is. When a small stretch of the range would bring a good few more, those dots are
 * ringed and the tray says so: "£10 more brings 9 stays". Press it and the handle goes there.
 *
 * With more things than there is room for, a dot stands for several, and says so.
 */

const COLS = 40;
const ROWS = 16;

export type RangeItem = { value: number; label?: string; id?: string };

export type RangeDotsProps = {
  /** What there is to choose from: numbers, or things with a value and a name. */
  items: (number | RangeItem)[];
  value?: [number, number];
  defaultValue?: [number, number];
  /** While a handle moves. */
  onValueChange?: (value: [number, number]) => void;
  /** Once it is let go: search here. */
  onValueCommit?: (value: [number, number]) => void;
  /** The ends of the scale. Taken from the items if left out. */
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
  /** What the things are called: ["stay", "stays"]. */
  noun?: [string, string];
  /** Offer the stretch that brings the most. */
  suggest?: boolean;
  label: string;
  className?: string;
};

const NOUN: [string, string] = ["result", "results"];
const plain = (v: number) => v.toLocaleString("en-GB");

export function RangeDots({ items, value: valueProp, defaultValue, onValueChange, onValueCommit, min, max, step = 1, format = plain, noun = NOUN, suggest = true, label, className }: RangeDotsProps) {
  const things = useMemo(() => items.map((it, i): Required<RangeItem> => (typeof it === "number" ? { value: it, label: "", id: `n${i}` } : { value: it.value, label: it.label ?? "", id: it.id ?? `${it.label ?? ""}${it.value}·${i}` })).sort((a, b) => a.value - b.value), [items]);
  const lo = min ?? Math.floor((things[0]?.value ?? 0) / step) * step;
  const hi = Math.max(lo + step, max ?? Math.ceil((things[things.length - 1]?.value ?? 100) / step) * step);
  const [own, setOwn] = useState<[number, number]>(defaultValue ?? [lo, hi]);
  const [a, b] = valueProp ?? own;
  const [over, setOver] = useState<number | null>(null);
  const live = useRef<[number, number]>([a, b]);
  const frame = useRef(0);
  const name = useId();

  const set = (v: [number, number]) => {
    live.current = v;
    if (!valueProp) setOwn(v);
    onValueChange?.(v);
  };
  const inside = (v: number) => v >= a && v <= b;
  const count = useMemo(() => things.reduce((n, t) => n + (t.value >= a && t.value <= b ? 1 : 0), 0), [things, a, b]);
  const offer = useMemo(() => (suggest ? bestStretch(things.map((t) => t.value), a, b, lo, hi, step) : null), [things, a, b, lo, hi, step, suggest]);

  const dots = useMemo(() => stand(things, lo, hi), [things, lo, hi]);
  const each = dots.each;
  // as tall as it has ever been, so that fewer items don't pull the page up
  const [tall, setTall] = useState(dots.rows);
  if (dots.rows > tall) setTall(dots.rows);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  /** Takes one end somewhere, unhurried, so that the dots can be seen to light. */
  const glide = (to: [number, number]) => {
    cancelAnimationFrame(frame.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return set(to), onValueCommit?.(to);
    const from: [number, number] = [a, b];
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 620);
      const e = 1 - (1 - k) ** 4;
      const at = from.map((v, i) => (k < 1 ? Math.round((v + (to[i] - v) * e) / step) * step : to[i])) as [number, number];
      if (at[0] !== live.current[0] || at[1] !== live.current[1]) set(at);
      if (k < 1) frame.current = requestAnimationFrame(tick);
      else onValueCommit?.(to);
    };
    live.current = from;
    frame.current = requestAnimationFrame(tick);
  };

  /** There at once: whatever was still gliding gives way. */
  const put = (to: [number, number]) => {
    cancelAnimationFrame(frame.current);
    set(to);
    onValueCommit?.(to);
  };

  const pointed = over === null ? null : dots.list[over];
  const ringed = (v: number) => !!offer && (offer.end === 1 ? v > b && v <= offer.to : v < a && v >= offer.to);

  // an offer that is taken is no longer there
  const keep = useKeepFocus<HTMLDivElement>();
  return (
    <div ref={keep} role="group" aria-labelledby={name} data-slot="moon-range" className={cn("moon-range", className)}>
      <div className="moon-range-panel">
        <div className="moon-range-top">
          <span id={name} className="moon-range-name">
            {label}
          </span>
          <span className="moon-range-ends">
            <End name={`${label}, from`} value={a} format={format} onChange={(v) => put([Math.min(b, Math.max(lo, v)), b])} />
            <i aria-hidden>to</i>
            <End name={`${label}, up to`} value={b} format={format} onChange={(v) => put([a, Math.max(a, Math.min(hi, v))])} />
          </span>
        </div>
        <BaseSlider.Root
          data-slot="moon-range-slider"
          dir="ltr"
          min={lo}
          max={hi}
          step={step}
          largeStep={step * 10}
          value={[a, b]}
          onValueChange={(v) => (cancelAnimationFrame(frame.current), set(v as [number, number]))}
          onValueCommitted={(v) => onValueCommit?.(v as [number, number])}
          thumbAlignment="center"
        >
          <div className="moon-range-field" onPointerLeave={() => setOver(null)}>
            <div aria-hidden className="moon-range-dots" style={{ "--cols": COLS, "--rows": Math.max(6, tall) } as React.CSSProperties}>
              {dots.list.map((d, i) => (
                <i
                  key={d.id}
                  data-in={inside(d.value) ? "" : undefined}
                  data-next={ringed(d.value) ? "" : undefined}
                  data-over={over === i ? "" : undefined}
                  style={{ "--c": d.col, "--r": d.row } as React.CSSProperties}
                  onPointerEnter={(e) => e.pointerType !== "touch" && setOver(i)}
                />
              ))}
            </div>
            {pointed && (
              <span aria-hidden className="moon-range-tip" data-end={pointed.col > COLS * 0.62 ? "" : undefined} style={{ "--c": pointed.col, "--r": pointed.row } as React.CSSProperties}>
                {pointed.label || (each > 1 ? `About ${each}` : noun[0][0].toUpperCase() + noun[0].slice(1))}
                <b>{format(pointed.value)}</b>
              </span>
            )}
          </div>
          <BaseSlider.Control className="moon-range-control">
            <BaseSlider.Track className="moon-range-track">
              <BaseSlider.Indicator className="moon-range-fill" />
              {[0, 1].map((i) => (
                <BaseSlider.Thumb key={i} index={i} aria-label={`${label}, ${i ? "up to" : "from"}`} getAriaValueText={(_, v) => `${format(v)}, ${count} ${count === 1 ? noun[0] : noun[1]}`} className="moon-range-thumb" />
              ))}
            </BaseSlider.Track>
          </BaseSlider.Control>
        </BaseSlider.Root>
      </div>
      <div className="moon-range-foot">
        <span aria-live="polite" className="moon-range-count">
          <b>{count.toLocaleString("en-GB")}</b> {count === 1 ? noun[0] : noun[1]}
          {each > 1 && <span> · a dot is {each}</span>}
        </span>
        {offer ? (
          <button type="button" className="moon-range-offer" onClick={() => glide(offer.end ? [a, offer.to] : [offer.to, b])}>
            {offer.end === 0 && <ArrowLeft aria-hidden />}
            <span>
              {format(Math.abs(offer.to - (offer.end ? b : a)))} {offer.end ? "more" : "less"} brings <b>{offer.gain.toLocaleString("en-GB")}</b> {offer.gain === 1 ? noun[0] : noun[1]}
            </span>
            {offer.end === 1 && <ArrowRight aria-hidden />}
          </button>
        ) : (
          suggest && count === things.length && things.length > 0 && (
            <span className="moon-range-all">
              <Check aria-hidden /> That’s all of them
            </span>
          )
        )}
      </div>
    </div>
  );
}

type Dot = Required<RangeItem> & { col: number; row: number };

/** Stands every thing at its value, one on another where they share a place. */
function stand(things: Required<RangeItem>[], lo: number, hi: number) {
  const cols: Required<RangeItem>[][] = Array.from({ length: COLS }, () => []);
  for (const t of things) {
    if (t.value < lo || t.value > hi) continue;
    cols[Math.min(COLS - 1, Math.floor(((t.value - lo) / (hi - lo)) * COLS))].push(t);
  }
  const tallest = Math.max(1, ...cols.map((c) => c.length));
  // the least that fits, as a number people can hold in their head
  let each = 1;
  for (const n of [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 300, 500, 1000]) {
    each = n;
    if (tallest / n <= ROWS) break;
  }
  const list: Dot[] = cols.flatMap((c, col) => {
    const kept = each === 1 ? c : Array.from({ length: Math.ceil(c.length / each) }, (_, i) => ({ ...c[Math.min(c.length - 1, Math.floor((i + 0.5) * each))], label: "" }));
    return kept.map((t, row) => ({ ...t, col, row }));
  });
  // where a dot stands for several, thinning out can bring it back to one each, and taller: keep that room
  return { list, each, rows: each > 1 ? ROWS : tallest };
}

/** The small stretch at either end that brings the most for its size. */
function bestStretch(values: number[], a: number, b: number, lo: number, hi: number, step: number) {
  const now = values.filter((v) => v >= a && v <= b).length;
  const reach = Math.max(step * 2, (hi - lo) * 0.14);
  // round figures: nobody thinks in £7
  const nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000, 10000].map((n) => n * step);
  let best: { end: 0 | 1; to: number; gain: number; rate: number } | null = null;
  for (const end of [1, 0] as const)
    for (const n of nice) {
      const to = end ? Math.min(hi, b + n) : Math.max(lo, a - n);
      const size = Math.abs(to - (end ? b : a));
      if (!size || (size < n && n !== nice[0]) || (size > reach && now > 0)) continue;
      const gain = values.filter((v) => (end ? v > b && v <= to : v < a && v >= to)).length;
      if (gain < (now ? Math.max(3, now * 0.06) : 1)) continue;
      const rate = gain / (size + step * 2);
      if (!best || (now ? rate > best.rate : size < Math.abs(best.to - (best.end ? b : a)))) best = { end, to, gain, rate };
    }
  return best;
}

/** One end, as a figure that can be typed over. */
function End({ name, value, format, onChange }: { name: string; value: number; format: (v: number) => string; onChange: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? format(value);
  const keep = () => {
    const n = parseFloat((text ?? "").replace(/[^\d.-]/g, ""));
    if (text !== null && Number.isFinite(n)) onChange(n);
    setText(null);
  };
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={name}
      size={Math.max(2, shown.length)}
      style={{ width: `calc(${Math.max(2, shown.length)}ch + 13px)` }}
      value={shown}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setText(e.target.value)}
      onBlur={keep}
      onKeyDown={(e) => {
        if (e.key === "Enter") keep();
        if (e.key === "Escape") setText(null);
      }}
    />
  );
}
