"use client";

import { useInView } from "motion/react";
import type { Format } from "@number-flow/react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, compact, PlotAxis, PlotTable, roundScale, thin, useGlide, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./beeswarm.css";

/*
 * Beeswarm with you in it.
 *
 * Everybody is a dot, packed as close as they will go to where they belong, so the crowd shows its
 * own shape. The question people bring to it is where they stand. So you are in it: the others part
 * to let you through, those you have passed turn dark, and it says how many of every hundred that is.
 *
 * The answer depends on who you are held against, and that is usually left out. Here it is the
 * first thing you can change: choose who counts, the rest drop out, the crowd closes up, and you
 * may find that you were never behind at all.
 */

export type BeeswarmPoint = {
  id: string;
  value: number;
  /** The keys of the groups it belongs to. */
  in?: string[];
};
export type BeeswarmGroup = {
  key: string;
  /** On the button: "In Leeds". */
  label: string;
  /** In the sentence, after the noun: "in Leeds". The label with a small first letter if left out. */
  phrase?: string;
};

export type BeeswarmProps = Omit<React.ComponentProps<"figure">, "children"> & {
  points: BeeswarmPoint[];
  /** Names the chart for assistive technology. */
  label: string;
  /** What they are, for the sentence: "bakers". */
  noun?: string;
  /** What being further along is: "are paid more than". */
  verb?: string;
  /** Who you can be held against. */
  groups?: BeeswarmGroup[];
  /** The groups that count, all at once. Controlled. */
  among?: string[];
  defaultAmong?: string[];
  onAmongChange?: (among: string[]) => void;
  /** Where you are. Controlled. */
  you?: number;
  defaultYou?: number;
  onYouChange?: (value: number, share: number) => void;
  youLabel?: string;
  /** The button for no group in particular. */
  everybody?: string;
  format?: Format;
  formatTick?: (value: number) => string;
  locale?: string;
  height?: number;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const FLAG = 30;
const YOU = 8;
const CLOSE = { type: "spring", stiffness: 110, damping: 20 } as const;

/** Packs dots of one size along a line, each as near to it as those already there allow. */
function pack(list: { id: string; x: number }[], r: number) {
  const gap = r * 2 + 1.1;
  const out = new Map<string, number>();
  const placed: { x: number; y: number }[] = [];
  let first = 0;
  let deep = 0;
  for (const { id, x } of [...list].sort((a, b) => a.x - b.x)) {
    while (placed[first] && x - placed[first]!.x >= gap) first++;
    const near = placed.slice(first).map((p) => ({ y: p.y, reach: Math.sqrt(Math.max(0, gap * gap - (x - p.x) ** 2)) }));
    const tries = [0, ...near.flatMap((p) => [p.y + p.reach, p.y - p.reach])].sort((a, b) => Math.abs(a) - Math.abs(b));
    const y = tries.find((t) => near.every((p) => Math.abs(t - p.y) >= p.reach - 0.01)) ?? 0;
    placed.push({ x, y });
    out.set(id, y);
    deep = Math.max(deep, Math.abs(y));
  }
  return { at: out, deep: deep + r };
}

/** Everybody as a dot, and you among them. Move yourself, or choose who you are held against. */
export function Beeswarm({
  points,
  label,
  noun = "people",
  verb = "are above",
  groups = [],
  among: amongProp,
  defaultAmong,
  onAmongChange,
  you: youProp,
  defaultYou,
  onYouChange,
  youLabel = "You",
  everybody = "Everybody",
  format = DEFAULT_FORMAT,
  formatTick = compact,
  locale = "en-GB",
  height = 200,
  className,
  ...props
}: BeeswarmProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.3 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const n = points.length;
  const middleOf = (list: BeeswarmPoint[]) => {
    const v = list.map((p) => p.value).sort((a, b) => a - b);
    return v.length ? (v[(v.length - 1) >> 1]! + v[v.length >> 1]!) / 2 : 0;
  };

  const [ownAmong, setOwnAmong] = useState<string[]>(defaultAmong ?? []);
  const among = amongProp ?? ownAmong;
  const counts = (p: BeeswarmPoint, keys = among) => keys.every((k) => p.in?.includes(k));
  const them = points.filter((p) => counts(p));
  const [ownYou, setOwnYou] = useState<number>(() => defaultYou ?? middleOf(points));
  const you = youProp ?? ownYou;
  const [held, setHeld] = useState(false);
  const [byHand, setByHand] = useState(false);

  /** How many of every hundred are behind. Those level with you count as half. */
  const share = (at: number, list: BeeswarmPoint[]) => (list.length ? (list.reduce((s, p) => s + (p.value < at ? 1 : p.value === at ? 0.5 : 0), 0) / list.length) * 100 : 0);
  const scale = useMemo(() => {
    const v = points.map((p) => p.value);
    const [lo, hi] = n ? [Math.min(...v), Math.max(...v)] : [0, 1];
    const air = (hi - lo || 1) * 0.03;
    // it ends where the people do, not at the next round figure, so the dots have all the room
    return { min: lo - air, max: hi + air, ticks: roundScale(lo, hi, { rows: 7, zero: false }).ticks.filter((t) => t >= lo - air && t <= hi + air), unit: 10 ** Math.floor(Math.log10((hi - lo || 1) / 100)) };
  }, [points, n]);
  const px = (v: number) => 10 + ((v - scale.min) / (scale.max - scale.min || 1)) * (w - 20);
  const setYou = (to: number) => {
    const next = Number((Math.round(clamp(to, scale.min, scale.max) / scale.unit) * scale.unit).toPrecision(12));
    if (youProp === undefined) setOwnYou(next);
    if (next !== you) onYouChange?.(next, share(next, them));
  };
  const toggle = (key: string) => {
    const next = among.includes(key) ? among.filter((k) => k !== key) : [...among, key];
    if (amongProp === undefined) setOwnAmong(next);
    onAmongChange?.(next);
  };

  /* ---- where everybody stands; the dots are as large as the room allows ---- */
  const half = (height - 16) / 2;
  const { r, seats } = useMemo(() => {
    if (!w) return { r: 4, seats: new Map<string, number[]>() };
    const all = points.map((p) => ({ id: p.id, x: px(p.value) }));
    let r = 6;
    while (r > 1.4 && pack(all, r).deep > half - YOU - 3) r -= 0.25;
    const some = points.filter((p) => counts(p));
    const { at } = pack(some.map((p) => ({ id: p.id, x: px(p.value) })), r);
    // whoever doesn't count drops to the floor, and is a mark on it
    return { r, seats: new Map(points.map((p) => [p.id, at.has(p.id) ? [at.get(p.id)!, r, 1] : [half + 3, 1.25, 0]])) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, among.join("|"), w, half, scale]);
  const lastWide = useRef(w);
  const resized = lastWide.current !== w;
  lastWide.current = w;
  // to begin with they are in a line, and then the crowd opens
  const line = useMemo(() => new Map([...seats].map(([id, [, size, on]]) => [id, [0, size!, on!]])), [seats]);
  const places = useGlideMap(seen || still ? seats : line, { still: still || resized, spring: CLOSE });
  const middle = middleOf(them);
  const [youAt = you, midAt = middle] = useGlide([you, middle], { still: still || held, spring: CLOSE });
  const yx = px(youAt);
  /** The crowd parts round you: up or down by as much as you take up there, and less the further off. */
  const part = (x: number, y: number, k: number) => {
    const d = (x - yx) / (YOU + r + 5);
    return y + (y === 0 ? (k % 2 ? 1 : -1) : Math.sign(y)) * (YOU + r * 0.6) * Math.exp(-d * d * 1.6);
  };

  /* ---- in words ---- */
  const phrases = among.map((k) => groups.find((g) => g.key === k)).flatMap((g) => (g ? [g.phrase ?? g.label.charAt(0).toLowerCase() + g.label.slice(1)] : []));
  const pct = Math.round(share(you, them));
  const short = middle - you;
  const words = !n
    ? ""
    : !them.length
      ? `There are no ${noun} ${phrases.join(" ")}.`
      : `Of the ${them.length.toLocaleString(locale)} ${noun}${phrases.length ? ` ${phrases.join(" ")}` : ""}, you ${verb} ${pct >= 100 ? "every one" : pct <= 0 ? "none" : `${pct} in every 100`}.${Math.abs(pct - 50) <= 2 ? " That is the middle." : ` The middle is ${written.format(middle)}, which is ${written.format(Math.abs(short))} ${short > 0 ? "more" : "less"}.`}`;
  const table = useMemo(() => [...points].sort((a, b) => a.value - b.value).map((p, i) => [String(i + 1), written.format(p.value), groups.filter((g) => p.in?.includes(g.key)).map((g) => g.label).join(", ")]), [points, written, groups]);
  const ticks = scale.ticks;
  const at = (clientX: number) => {
    const box = stage.current!.getBoundingClientRect();
    return scale.min + ((clientX - box.left - 10) / Math.max(1, w - 20)) * (scale.max - scale.min);
  };
  const lean = yx < 46 ? "start" : yx > w - 46 ? "end" : undefined;

  return (
    <figure ref={figure} data-slot="moon-beeswarm" className={cn("moon-plot moon-swarm m-0 min-w-0", className)} aria-label={label} {...props}>
      {groups.length > 0 && n > 0 && (
        <div className="moon-swarm-who" role="group" aria-label="Held against">
          <span aria-hidden>Behind you, in every 100</span>
          <button
            type="button"
            aria-pressed={!among.length}
            onClick={() => {
              if (amongProp === undefined) setOwnAmong([]);
              if (among.length) onAmongChange?.([]);
            }}
          >
            {everybody}
            <small aria-hidden>{Math.round(share(you, points))}</small>
            <span className="sr-only">, {Math.round(share(you, points))} in every 100 behind you</span>
          </button>
          {groups.map((g) => {
            const on = among.includes(g.key);
            const list = points.filter((p) => p.in?.includes(g.key));
            return (
              <button key={g.key} type="button" aria-pressed={on} onClick={() => toggle(g.key)}>
                {g.label}
                <small aria-hidden>{Math.round(share(you, list))}</small>
                <span className="sr-only">, {Math.round(share(you, list))} in every 100 behind you</span>
              </button>
            );
          })}
        </div>
      )}
      <div
        ref={stage}
        dir="ltr"
        className="moon-swarm-stage"
        data-held={held || undefined}
        data-hand={byHand || undefined}
        style={{ height: FLAG + height }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !n) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
          e.preventDefault();
          setByHand(true);
          // taken hold of, it stays in the hand; pressed elsewhere, it comes to you
          if (Math.abs(e.clientX - e.currentTarget.getBoundingClientRect().left - yx) < 24) setHeld(true);
          else setYou(at(e.clientX));
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          if (!held && Math.abs(e.clientX - e.currentTarget.getBoundingClientRect().left - yx) < 24) setHeld(true);
          setYou(at(e.clientX));
        }}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        {!n && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nobody here yet</p>}
        {w > 0 && n > 0 && (
          <svg aria-hidden className="absolute block overflow-visible" style={{ top: FLAG }} width={w} height={height} focusable="false">
            {them.length > 0 && <line className="moon-swarm-middle" x1={px(midAt)} x2={px(midAt)} y1={0} y2={height - 1} />}
            {/* named on the side you aren't on, unless that is where the box ends */}
            {them.length > 0 && Math.abs(yx - px(midAt)) > 3 && (
              <text className="moon-swarm-mid" x={px(midAt)} dx={(yx < px(midAt) ? px(midAt) < w - 48 : px(midAt) < 48) ? 6 : -6} y={9} textAnchor={(yx < px(midAt) ? px(midAt) < w - 48 : px(midAt) < 48) ? "start" : "end"}>
                Middle
              </text>
            )}
            <line className="moon-plot-base" x1={0} x2={w} y1={height - 0.5} y2={height - 0.5} />
            <line className="moon-swarm-stem" x1={yx} x2={yx} y1={-9} y2={half + 4} />
            {points.map((p, k) => {
              const [y = 0, size = r, on = 1] = places.get(p.id) ?? seats.get(p.id) ?? [];
              const x = px(p.value);
              return <circle key={p.id} className="moon-swarm-dot" data-out={counts(p) ? undefined : ""} data-passed={p.value < you || undefined} cx={x.toFixed(1)} cy={(half + 4 + (on > 0.5 ? part(x, y, k) : y)).toFixed(1)} r={Math.max(0.5, size).toFixed(2)} />;
            })}
            <circle className="moon-swarm-you" cx={yx} cy={half + 4} r={YOU} />
          </svg>
        )}
        {w > 0 && n > 0 && (
          <div
            role="slider"
            tabIndex={0}
            className="moon-swarm-hold"
            data-lean={lean}
            aria-label={youLabel}
            aria-valuemin={scale.min}
            aria-valuemax={scale.max}
            aria-valuenow={you}
            aria-valuetext={`${written.format(you)}. ${words}`}
            style={{ left: yx, top: FLAG + half + 4 }}
            onBlur={() => setByHand(false)}
            onKeyDown={(e) => {
              const by = scale.unit * (e.shiftKey ? 10 : 1);
              const to = { ArrowRight: you + by, ArrowUp: you + by, ArrowLeft: you - by, ArrowDown: you - by, PageUp: you + by * 10, PageDown: you - by * 10, Home: scale.min, End: scale.max }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              setByHand(false);
              setYou(to);
            }}
          >
            <span style={{ top: -(half + 4 + FLAG) }}>
              {youLabel} <b>{written.format(you)}</b>
            </span>
          </div>
        )}
      </div>
      <PlotAxis labels={w && n ? thin(ticks.map((_, i) => i), w, 64).map((i) => ({ key: String(ticks[i]), x: px(ticks[i]!), text: formatTick(ticks[i]!) })) : []} width={w} />
      {n > 0 && (
        <p className="moon-swarm-words" aria-live={held ? "off" : "polite"}>
          {words}
        </p>
      )}
      <PlotTable caption={label} head={["Place", "Value", "In"]} rows={table} />
    </figure>
  );
}
