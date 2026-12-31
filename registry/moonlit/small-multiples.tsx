"use client";

import type { Format } from "@number-flow/react";
import { FlipHorizontal2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, compact, has, minus, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./small-multiples.css";

/*
 * Small multiples that can be held up against each other.
 *
 * A wall of little charts is there to be compared, and leaves that to the eye. So press one. Its
 * line is laid over all the others and slides along each until it fits, and how far it had to go
 * is the answer: this one moved on the same day, that one three days after, and this one two days
 * before, which is the one to look at. What moved with it comes to the front, in that order, and
 * what didn't goes pale.
 *
 * A line that went the other way is matched upside down, and it says so. Every chart is read at
 * once: point at a day in one and it is marked in all.
 */

export type SmallMultiple = {
  id: string;
  label: string;
  values: (number | null)[];
  format?: Format;
};

export type SmallMultiplesProps = Omit<React.ComponentProps<"div">, "children"> & {
  series: SmallMultiple[];
  /** A name for each value, oldest first. */
  dates: string[];
  /** Names the set for assistive technology. */
  label: string;
  /** What one step is called: "day". */
  unit?: string;
  /** The one the others are held against; null for none. Controlled. */
  against?: string | null;
  defaultAgainst?: string | null;
  onAgainstChange?: (id: string | null) => void;
  /** The furthest one may lag behind another. A quarter of the dates, up to 14, if left out. */
  reach?: number;
  locale?: string;
  /** Leave out the line of words under them. */
  hideWords?: boolean;
};

export type SmallMultipleMatch = { /** How many steps after, or before if below zero. */ lag: number; /** From -1 to 1. Below zero it went the other way. */ fit: number };

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const LINE = 46;
const TOP = 40;
const FOOT = 24;
const GAP = 8;
/** Less alike than this, and it may be chance. With few dates chance goes further, so more is asked. */
const alike = (dates: number) => (dates < 45 ? 0.75 : 0.62);
const MOVE = { type: "spring", stiffness: 150, damping: 24 } as const;
const SLIDE = { type: "spring", stiffness: 90, damping: 19 } as const;

/** Its ups and downs alone: gaps filled in, a day's jitter evened out, and any steady climb taken away. */
function wave(values: (number | null)[]) {
  const known = values.flatMap((v, i) => (has(v) ? [[i, v] as const] : []));
  if (known.length < 4) return null;
  const full = values.map((v, i) => {
    if (has(v)) return v;
    const before = [...known].reverse().find(([k]) => k < i) ?? known[0]!;
    const after = known.find(([k]) => k > i) ?? known[known.length - 1]!;
    return after[0] === before[0] ? before[1] : before[1] + ((after[1] - before[1]) * (i - before[0])) / (after[0] - before[0]);
  });
  const even = full.map((v, i) => (v * 2 + (full[i - 1] ?? v) + (full[i + 1] ?? v)) / 4);
  const n = even.length;
  const [mx, my] = [(n - 1) / 2, even.reduce((s, v) => s + v, 0) / n];
  const climb = even.reduce((s, v, i) => s + (i - mx) * (v - my), 0) / even.reduce((s, _, i) => s + (i - mx) ** 2, 0);
  const left = even.map((v, i) => v - my - climb * (i - mx));
  const size = Math.sqrt(left.reduce((s, v) => s + v * v, 0) / n);
  return size > 1e-9 ? left.map((v) => v / size) : null;
}
/** How much it climbs a step. */
function slope(values: (number | null)[]) {
  const real = values.flatMap((v, i) => (has(v) ? [[i, v] as const] : []));
  const [mx, my] = [real.reduce((t, [i]) => t + i, 0) / (real.length || 1), real.reduce((t, [, v]) => t + v, 0) / (real.length || 1)];
  return real.reduce((t, [i, v]) => t + (i - mx) * (v - my), 0) / (real.reduce((t, [i]) => t + (i - mx) ** 2, 0) || 1);
}
const likeness = (a: number[], b: number[], lag: number) => {
  let [sum, aa, bb] = [0, 0, 0];
  for (let i = Math.max(0, -lag); i < Math.min(a.length, b.length - lag); i++) {
    sum += a[i]! * b[i + lag]!;
    aa += a[i]! ** 2;
    bb += b[i + lag]! ** 2;
  }
  return sum / Math.sqrt(aa * bb || 1);
};
/**
 * Slides one along the other, and says where they are most alike. Two lines that merely wander will look alike
 * at some lag nearly half the time, so it isn't enough that they are high together: they have to turn together too.
 */
function match(a: number[] | null, b: number[] | null, reach: number): SmallMultipleMatch {
  if (!a || !b) return { lag: 0, fit: 0 };
  const turns = (v: number[]) => v.slice(2).map((x, i) => x - v[i]!);
  const [ta, tb] = [turns(a), turns(b)];
  let best = { lag: 0, fit: 0 };
  for (let lag = -reach; lag <= reach; lag++) {
    const [level, turn] = [likeness(a, b, lag), likeness(ta, tb, lag)];
    const fit = level * turn > 0 ? Math.sign(level) * level * turn : 0;
    // of two that fit as well, the nearer
    if (Math.abs(fit) - Math.abs(lag) * 0.004 > Math.abs(best.fit) - Math.abs(best.lag) * 0.004) best = { lag, fit };
  }
  return best;
}

/** Many small charts at once. Press one to see which of the others moved with it, and how long before or after. */
export function SmallMultiples({ series, dates, label, unit = "day", against: againstProp, defaultAgainst = null, onAgainstChange, reach, locale = "en-GB", hideWords, className, ...props }: SmallMultiplesProps) {
  const still = useStill();
  const [stage, w] = useWidth<HTMLDivElement>();
  const n = dates.length;
  const [own, setOwn] = useState<string | null>(defaultAgainst);
  const wanted = againstProp !== undefined ? againstProp : own;
  const lead = series.find((s) => s.id === wanted);
  const hold = (id: string | null) => {
    if (againstProp === undefined) setOwn(id);
    onAgainstChange?.(id);
  };

  /* ---- who moved with it ---- */
  const waves = useMemo(() => new Map(series.map((s) => [s.id, wave(s.values)])), [series]);
  const far = reach ?? clamp(Math.floor(n / 4), 1, 14);
  const matches = useMemo(() => new Map(lead ? series.filter((s) => s !== lead).map((s) => [s.id, match(waves.get(lead.id)!, waves.get(s.id)!, far)]) : []), [series, lead, waves, far]);
  const with_ = (id: string) => Math.abs(matches.get(id)?.fit ?? 0) >= alike(n);
  const order = useMemo(() => {
    if (!lead) return series;
    const near = series.filter((s) => s !== lead && with_(s.id)).sort((a, b) => matches.get(a.id)!.lag - matches.get(b.id)!.lag || Math.abs(matches.get(b.id)!.fit) - Math.abs(matches.get(a.id)!.fit));
    return [lead, ...near, ...series.filter((s) => s !== lead && !with_(s.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, lead, matches]);
  const steps = (k: number) => `${Math.abs(k)} ${unit}${Math.abs(k) === 1 ? "" : "s"}`;
  const caption = (id: string) => {
    const m = matches.get(id);
    if (!lead || id === lead.id || !m) return "";
    if (!with_(id)) return "Not with it";
    return m.lag ? `${steps(m.lag)} ${m.lag < 0 ? "before" : "after"}` : `Same ${unit}`;
  };
  const flipped = (id: string) => with_(id) && matches.get(id)!.fit < 0;
  const words = (() => {
    if (!series.length) return null;
    if (!lead) return "Press one to see what moved with it.";
    const near = order.slice(1).filter((s) => with_(s.id));
    const name = (s: SmallMultiple) => <b key={s.id}>{s.label}</b>;
    if (!near.length) return <>Nothing else moved with {name(lead)}.</>;
    /** "Calls (1 day), Refunds (5 days) and Score (7 days, the other way)" */
    const told = (list: SmallMultiple[]) =>
      list.map((s, i) => {
        const m = matches.get(s.id)!;
        const more = [m.lag ? steps(m.lag) : "", m.fit < 0 ? "the other way" : ""].filter(Boolean).join(", ");
        return (
          <span key={s.id}>
            {i === 0 ? "" : i === list.length - 1 ? " and " : ", "}
            {name(s)}
            {more && ` (${more})`}
          </span>
        );
      });
    const [first, same, after] = [near.filter((s) => matches.get(s.id)!.lag < 0), near.filter((s) => matches.get(s.id)!.lag === 0), near.filter((s) => matches.get(s.id)!.lag > 0)];
    return (
      <>
        {first.length ? <>Moved before it: {told(first)}. </> : <>Nothing here moved before {name(lead)}. </>}
        {same.length > 0 && <>On the same {unit}: {told(same)}. </>}
        {after.length > 0 && <>After it: {told(after)}.</>}
      </>
    );
  })();

  /* ---- places ---- */
  // as many in a row as there is room for, unless fewer would leave no hole at the end of the last one
  const most = clamp(Math.floor((w + GAP) / (138 + GAP)), 2, 4);
  const hole = (c: number) => (c - (series.length % c)) % c;
  const across = [4, 3, 2].filter((c) => c <= most).reduce((best, c) => (hole(c) < hole(best) ? c : best), most);
  const wide = Math.max(60, (w - GAP * (across - 1)) / across);
  const high = TOP + LINE + FOOT;
  const rows = Math.ceil(series.length / across);
  const seats = useMemo(() => new Map(order.map((s, k) => [s.id, [(k % across) * (wide + GAP), Math.floor(k / across) * (high + GAP)]])), [order, across, wide, high]);
  const lastWide = useRef(w);
  const resized = lastWide.current !== w;
  lastWide.current = w;
  const places = useGlideMap(seats, { still: still || resized, spring: MOVE });
  // the lead's line starts where it is, and slides along each to where it fits
  const shifts = useGlideMap(
    useMemo(() => new Map([...matches].map(([id, m]) => [`${lead?.id}|${id}`, [with_(id) ? m.lag : 0]])), [matches]), // eslint-disable-line react-hooks/exhaustive-deps
    { still, spring: SLIDE, born: () => [0] },
  );

  const inner = wide - 20;
  const px = (i: number) => (n > 1 ? (i / (n - 1)) * inner : inner / 2);
  const range = (values: (number | null)[]) => {
    const real = values.filter(has);
    const [lo, hi] = [Math.min(...real), Math.max(...real)];
    return hi > lo ? [lo, hi] as const : ([lo - 1, hi + 1] as const);
  };
  const draw = (values: (number | null)[], y: (v: number, i: number) => number, shift = 0) => {
    let d = "";
    let pen = false;
    values.forEach((v, i) => {
      if (!has(v)) return void (pen = false);
      d += `${pen ? "L" : "M"}${(px(i) + (shift * inner) / Math.max(1, n - 1)).toFixed(1)} ${y(v, i).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const lines = useMemo(() => {
    const out = new Map<string, { d: string; y: (v: number) => number }>();
    for (const s of series) {
      const [lo, hi] = range(s.values);
      const y = (v: number) => 3 + (1 - (v - lo) / (hi - lo)) * (LINE - 6);
      out.set(s.id, { d: draw(s.values, y), y });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, inner, n]);
  /** The lead's ups and downs, set to this one's size and climb, so that only the shape is compared. */
  const ghost = (s: SmallMultiple) => {
    if (!lead || s === lead || !with_(s.id)) return null;
    const m = matches.get(s.id)!;
    const real = s.values.flatMap((v, i) => (has(v) ? [[i, v] as const] : []));
    const climb = slope(s.values);
    const [level, own] = [(i: number) => climb * (i - (n - 1) / 2), slope(lead.values)];
    const mine = lead.values.flatMap((v, i) => (has(v) && i + m.lag >= 0 && i + m.lag < n && has(s.values[i + m.lag]) ? [[v - own * i, s.values[i + m.lag]! - level(i + m.lag)] as const] : []));
    if (mine.length < 3 || !real.length) return null;
    const [ma, mb] = [mine.reduce((t, [a]) => t + a, 0) / mine.length, mine.reduce((t, [, b]) => t + b, 0) / mine.length];
    const by = mine.reduce((t, [a, b]) => t + (a - ma) * (b - mb), 0) / (mine.reduce((t, [a]) => t + (a - ma) ** 2, 0) || 1);
    // what it climbs by itself is put back, and it is drawn at its full size, not flattened by whatever doesn't fit
    const [sa, sb] = [Math.sqrt(mine.reduce((t, [a]) => t + (a - ma) ** 2, 0)) || 1, Math.sqrt(mine.reduce((t, [, b]) => t + (b - mb) ** 2, 0))];
    const y = lines.get(s.id)!.y;
    const shift = shifts.get(`${lead.id}|${s.id}`)?.[0] ?? 0;
    return draw(lead.values, (v, i) => y(mb + (v - own * i - ma) * Math.sign(by) * (sb / sa) + level(i + shift)), shift);
  };

  /* ---- reading a day in all of them ---- */
  const [day, setDay] = useState<number | null>(null);
  const says = useMemo(() => new Map(series.map((s) => [s.id, new Intl.NumberFormat(locale, (s.format ?? DEFAULT_FORMAT) as Intl.NumberFormatOptions)])), [series, locale]);
  const lastAt = (s: SmallMultiple) => s.values.findLastIndex(has);
  const latest = (s: SmallMultiple) => s.values[lastAt(s)];
  const say = (s: SmallMultiple, v: number | null | undefined) => (has(v) ? (Math.abs(v) >= 1e5 && !s.format ? compact(v) : minus(says.get(s.id)!.format(v))) : "none");
  const pointed = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    setDay(clamp(Math.round(((e.clientX - box.left - 10) / inner) * (n - 1)), 0, n - 1));
  };
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const onKey = (e: React.KeyboardEvent, k: number) => {
    if (e.key === "Escape" && lead) return hold(null);
    const to = { ArrowRight: k + 1, ArrowLeft: k - 1, ArrowDown: k + across, ArrowUp: k - across, Home: 0, End: order.length - 1 }[e.key];
    if (to === undefined || !order[to]) return;
    e.preventDefault();
    buttons.current.get(order[to].id)?.focus();
  };
  const [entry, setEntry] = useState<string | null>(null);
  const tab = entry && order.some((s) => s.id === entry) ? entry : order[0]?.id;

  return (
    <div data-slot="moon-small-multiples" role="group" className={cn("moon-plot moon-many min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-many-stage" style={{ height: series.length ? rows * (high + GAP) - GAP : 80 }} onPointerLeave={() => setDay(null)}>
        {!series.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing is measured yet</p>}
        {w > 0 &&
          order.map((s, k) => {
            const [x, y] = places.get(s.id) ?? seats.get(s.id)!;
            const v = day === null ? latest(s) : s.values[day];
            const line = lines.get(s.id)!;
            const over = ghost(s);
            const is = !lead ? undefined : s === lead ? "lead" : with_(s.id) ? "with" : "not";
            return (
              <button
                key={s.id}
                ref={(el) => {
                  if (el) buttons.current.set(s.id, el);
                  else buttons.current.delete(s.id);
                }}
                type="button"
                className="moon-many-one"
                data-is={is}
                aria-pressed={s === lead}
                tabIndex={s.id === tab ? 0 : -1}
                style={{ transform: `translate(${x!.toFixed(1)}px, ${y!.toFixed(1)}px)`, width: wide, height: high }}
                onClick={() => hold(s === lead ? null : s.id)}
                onKeyDown={(e) => onKey(e, k)}
                onFocus={() => setEntry(s.id)}
                onPointerMove={pointed}
              >
                <span className="moon-many-name">{s.label}</span>
                <span className="moon-many-value">
                  {say(s, v)}
                  {day !== null && <small aria-hidden>{dates[day]}</small>}
                </span>
                <svg aria-hidden className="moon-many-plot" width={inner} height={LINE} focusable="false">
                  {over && <path className="moon-many-ghost" d={over} />}
                  <path className="moon-many-line" d={line.d} />
                  {/* the day its figure is from */}
                  {day === null && lastAt(s) >= 0 && <circle className="moon-many-dot" cx={px(lastAt(s))} cy={line.y(s.values[lastAt(s)]!)} r={2.75} />}
                  {day !== null && (
                    <>
                      <line className="moon-many-day" x1={px(day)} x2={px(day)} y1={0} y2={LINE} />
                      {has(s.values[day]) && <circle className="moon-many-dot" cx={px(day)} cy={line.y(s.values[day]!)} r={3} />}
                    </>
                  )}
                </svg>
                <span className="moon-many-says">{s === lead ? (wide < 136 ? "Compared" : "Held against the rest") : caption(s.id)}
                  {flipped(s.id) && (
                    <>
                      <FlipHorizontal2 aria-hidden />
                      <span className={wide > 182 ? undefined : "sr-only"}>the other way</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
      </div>
      {!hideWords && series.length > 0 && (
        <p className="moon-many-words" aria-live="polite">
          {words}
        </p>
      )}
    </div>
  );
}
