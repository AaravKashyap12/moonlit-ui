"use client";

import type { Format } from "@number-flow/react";
import { Check } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, PlotTable, roundScale, useGlide, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./radar.css";

/*
 * Radar you draw on.
 *
 * A radar chart is a poor way to compare: its area means nothing, and it changes if the corners
 * are put in another order. But it is a very good way to ask. So here the shape is yours. Pull the
 * corners to say what you want, and whatever comes closest is laid over it, with the rest in order
 * beside it, and what each of them lacks.
 *
 * Further out is always better, whichever way that is, and it knows the difference between "about"
 * and "at most": nobody minds a thing being cheaper than they asked. A corner that doesn't matter
 * to you can be left out.
 */

export type RadarAxis = {
  key: string;
  label: string;
  /** What asking means here: about this much, this much or more, this much or less. */
  want?: "about" | "at least" | "at most";
  format?: Format;
  /** How a miss is said, after the amount: "heavier". "more" or "less" if left out. */
  miss?: string;
  /** The ends of the scale. From the items if left out. */
  min?: number;
  max?: number;
};
export type RadarItem = { id: string; label: string; values: Record<string, number> };

export type RadarProps = Omit<React.ComponentProps<"figure">, "children" | "onSelect"> & {
  axes: RadarAxis[];
  items: RadarItem[];
  /** Names the chart for assistive technology. */
  label: string;
  /** What you want, by axis. Controlled. */
  wish?: Record<string, number>;
  defaultWish?: Record<string, number>;
  onWishChange?: (wish: Record<string, number>, closest: RadarItem | undefined) => void;
  /** The axes that don't matter, by key. */
  defaultIgnored?: string[];
  locale?: string;
  /** How many to list beside it. */
  show?: number;
  /** Leave out the list. */
  hideList?: boolean;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const TURN = { type: "spring", stiffness: 160, damping: 23 } as const;
const ROW = 42;
/** The worst there is stands a little out from the middle, so no shape falls in on itself. */
/** About how wide some small words are: near enough to find them room, without asking the page. */
const longOf = (text: string, size = 12) => [...text].reduce((s, c) => s + (/[ijltfr.,' ]/.test(c) ? 0.31 : /[mwMW%]/.test(c) ? 0.88 : 0.6), 0) * size;
const CORE = 0.16;

/** As much of what it lacks as its line has room for, whole, and how much more there is. */
function inShort(all: string[], room: number) {
  const say = (n: number) => all.slice(0, n).join(", ") + (all.length > n ? `, +${all.length - n}` : "");
  return all.length > 1 && say(2).length <= room ? say(2) : say(1);
}

/** Draw what you want by pulling the corners, and see what comes closest to it. */
export function Radar({ axes, items, label, wish: wishProp, defaultWish, onWishChange, defaultIgnored, locale = "en-GB", show = 5, hideList, className, ...props }: RadarProps) {
  const still = useStill();
  const [frame, w] = useWidth<HTMLDivElement>();
  const n = axes.length;
  // a figure and its unit stay on one line
  const says = useMemo(
    () =>
      axes.map((a) => {
        const f = new Intl.NumberFormat(locale, (a.format ?? DEFAULT_FORMAT) as Intl.NumberFormatOptions);
        return { format: (v: number) => f.format(v).replace(/ /g, "\u00a0") };
      }),
    [axes, locale],
  );
  const ends = useMemo(
    () =>
      axes.map((a) => {
        const v = items.map((i) => i.values[a.key]).filter((x): x is number => typeof x === "number");
        const [lo, hi] = v.length ? [Math.min(...v), Math.max(...v)] : [0, 1];
        const s = roundScale(lo, hi, { rows: 6, zero: false });
        const [min, max] = [a.min ?? s.min, a.max ?? s.max];
        return { min, max, step: 10 ** Math.floor(Math.log10((max - min || 1) / 20)) * 1 };
      }),
    [axes, items],
  );
  /** From 0 at the middle to 1 at the rim; for "at most", less is further out. */
  const out = (k: number, v: number) => {
    const t = clamp((v - ends[k]!.min) / (ends[k]!.max - ends[k]!.min || 1), 0, 1);
    return axes[k]!.want === "at most" ? 1 - t : t;
  };
  const back = (k: number, t: number) => {
    const { min, max, step } = ends[k]!;
    const v = min + clamp(axes[k]!.want === "at most" ? 1 - t : t, 0, 1) * (max - min);
    return Number(clamp(Math.round(v / step) * step, min, max).toPrecision(10));
  };

  const [own, setOwn] = useState<Record<string, number>>(() => ({ ...Object.fromEntries(axes.map((a, k) => [a.key, back(k, 0.6)])), ...defaultWish }));
  const wish = wishProp ?? own;
  const asked = axes.map((a, k) => wish[a.key] ?? back(k, 0.6));
  const [ignored, setIgnored] = useState<string[]>(defaultIgnored ?? []);
  const counts = axes.map((a) => !ignored.includes(a.key));
  const [held, setHeld] = useState<number | null>(null);

  /* ---- what each lacks: only on the side that matters ---- */
  const lacks = (item: RadarItem, want = asked) =>
    axes.map((a, k) => {
      const v = item.values[a.key];
      if (!counts[k]) return 0;
      if (typeof v !== "number") return 1;
      const d = out(k, want[k]!) - out(k, v);
      return a.want === "at least" || a.want === "at most" ? Math.max(0, d) : Math.abs(d);
    });
  const cost = (list: number[]) => list.reduce((s, d) => s + d + 1.5 * d * d, 0) / Math.max(1, counts.filter(Boolean).length);
  const rank = (want = asked) =>
    items
      .map((item) => {
        const miss = lacks(item, want).map((d) => (d < 0.004 ? 0 : d));
        // of two that have it all, the one with more to spare
        const spare = axes.reduce((s, a, k) => s + (counts[k] && a.want && a.want !== "about" ? out(k, item.values[a.key] ?? 0) : 0), 0);
        return { item, miss, cost: cost(miss), spare };
      })
      .sort((a, b) => a.cost - b.cost || b.spare - a.spare);
  const order = rank();
  const [picked, setPicked] = useState<string | null>(null);
  const best = order.find((o) => o.item.id === picked) ?? order[0];
  const change = (k: number, v: number) => {
    const next = { ...Object.fromEntries(axes.map((a, i) => [a.key, asked[i]!])), [axes[k]!.key]: v };
    if (wishProp === undefined) setOwn(next);
    setPicked(null);
    onWishChange?.(next, rank(axes.map((a) => next[a.key]!))[0]?.item);
  };
  const missing = (item: RadarItem, miss: number[]) =>
    axes
      .map((a, k) => ({ a, k, by: miss[k]! }))
      .filter(({ by }) => by > 0)
      .sort((p, q) => q.by - p.by)
      .map(({ a, k }) => {
        const v = item.values[a.key];
        if (typeof v !== "number") return `${a.label.toLowerCase()} not known`;
        // asked for about so much, it is enough to say what it is; there is no better or worse
        if (!a.want || a.want === "about") return `${a.label.toLowerCase()} ${says[k]!.format(v)}`;
        return `${says[k]!.format(Math.abs(v - asked[k]!))} ${a.miss ?? (v > asked[k]! ? "more" : "less")}`;
      });
  const list = (all: string[]) => (all.length < 2 ? (all[0] ?? "") : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`);
  const words = !best
    ? ""
    : !counts.some(Boolean)
      ? "Everything has been left out, so any of them will do."
      : (() => {
          const m = missing(best.item, best.miss);
          const all = order.filter((o) => o.cost === 0).length;
          if (picked && best !== order[0]) return m.length ? `${best.item.label}: ${list(m)}.` : `${best.item.label} has all you asked for too.`;
          return m.length ? `${axes.some((a) => a.want && a.want !== "about") ? "None has it all. " : ""}${best.item.label} comes closest: ${list(m)}.` : all > 1 ? `${best.item.label} has all you asked for, and so ${all === 2 ? "does one other" : `do ${all - 1} others`}.` : `${best.item.label} has all you asked for.`;
        })();

  /* ---- drawing ---- */
  const tight = w < 520;
  const plot = tight || hideList || !items.length ? w : Math.min(w - 210, 380);
  const labelRoom = tight ? 58 : 78;
  const angle = (k: number) => -Math.PI / 2 + (k / Math.max(1, n)) * Math.PI * 2;
  const put = (k: number, v: number, brief: boolean) => {
    const text = says[k]!.format(v);
    if (brief && axes[k]!.want === "at least") return `≥ ${text}`;
    if (brief && axes[k]!.want === "at most") return `≤ ${text}`;
    return axes[k]!.want === "at least" ? `${text} or more` : axes[k]!.want === "at most" ? `${text} or less` : `about ${text}`;
  };
  // it is as large, and stands where, its words leave it room on both sides; by the longest they can be, so it never moves under the hand
  const wide = axes.map((a, k) => Math.max(longOf(a.label, 12.7), longOf(put(k, ends[k]!.min, tight)), longOf(put(k, ends[k]!.max, tight))));
  const reach = (way: 1 | -1, r: number) => Math.max(0, ...wide.map((words, k) => (Math.cos(angle(k)) * way < 0.2 ? 0 : Math.cos(angle(k)) * way * (r + 12) + words)));
  let R = clamp(plot / 2 - labelRoom, 46, 124);
  while (R > 46 && reach(-1, R) + reach(1, R) > plot) R--;
  const cx = plot / 2 + (reach(-1, R) - reach(1, R)) / 2;
  const cy = R + 40;
  // it stands on its lowest corner, which with an odd number is not as low as the highest is high
  const lowest = Math.max(0, ...axes.map((_, k) => Math.sin(-Math.PI / 2 + (k / Math.max(1, n)) * Math.PI * 2)));
  const high = Math.ceil(cy + R * lowest + (n % 2 ? 34 : 50));
  const spot = (k: number, t: number) => [cx + Math.cos(angle(k)) * R * (CORE + (1 - CORE) * t), cy + Math.sin(angle(k)) * R * (CORE + (1 - CORE) * t)] as const;
  const shape = (ts: number[]) => {
    const p = ts.flatMap((t, k) => (counts[k] ? [spot(k, t)] : []));
    return p.length ? `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z` : "";
  };
  const mine = useGlide(asked.map((v, k) => out(k, v)), { still: still || held !== null, spring: TURN });
  const theirs = useGlide(axes.map((a, k) => (best ? out(k, best.item.values[a.key] ?? 0) : 0)), { still, spring: TURN });
  const seats = useGlideMap(useMemo(() => new Map(order.map((o, i) => [o.item.id, [i * ROW]])), [order.map((o) => o.item.id).join("|")]), { still, spring: TURN }); // eslint-disable-line react-hooks/exhaustive-deps
  const grab = useRef(0);
  const pull = (e: React.PointerEvent, k: number) => {
    const box = frame.current!.getBoundingClientRect();
    const t = ((e.clientX - box.left - cx) * Math.cos(angle(k)) + (e.clientY - box.top - cy) * Math.sin(angle(k))) / R - grab.current;
    change(k, back(k, (t - CORE) / (1 - CORE)));
  };
  const said = (k: number, brief = false) => put(k, asked[k]!, brief);
  const table = useMemo(() => items.map((i) => [i.label, ...axes.map((a, k) => (typeof i.values[a.key] === "number" ? says[k]!.format(i.values[a.key]!) : ""))]), [items, axes, says]);

  return (
    <figure data-slot="moon-radar" className={cn("moon-plot moon-radar m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={frame} dir="ltr" className="moon-radar-frame" data-tight={tight || undefined}>
        <div className="moon-radar-stage" style={{ width: plot, height: high }}>
          {w > 0 && items.length > 0 && (
            <>
              <svg aria-hidden className="absolute inset-0 block" width={plot} height={high} focusable="false">
                {[0, 0.5, 1].map((t) => (
                  <path key={t} className="moon-radar-ring" d={`M${axes.map((_, k) => spot(k, t).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`} />
                ))}
                {axes.map((a, k) => {
                  const [[x1, y1], [x2, y2]] = [spot(k, 0), spot(k, 1)];
                  return <line key={a.key} className="moon-radar-spoke" data-off={!counts[k] || undefined} x1={x1} y1={y1} x2={x2} y2={y2} />;
                })}
                {items.map((i) => (
                  <path key={i.id} className="moon-radar-other" d={shape(axes.map((a, k) => out(k, i.values[a.key] ?? 0)))} />
                ))}
                <path className="moon-radar-wish" d={shape(mine)} />
                {best && <path className="moon-radar-best" d={shape(theirs)} />}
                {best &&
                  axes.map((a, k) => {
                    if (!best.miss[k] || !a.want || a.want === "about" || theirs[k]! >= mine[k]!) return null;
                    const [[x1, y1], [x2, y2]] = [spot(k, mine[k]!), spot(k, theirs[k]!)];
                    return <line key={a.key} className="moon-radar-miss" x1={x1} y1={y1} x2={x2} y2={y2} />;
                  })}
              </svg>
              {axes.map((a, k) => {
                const [x, y] = [cx + Math.cos(angle(k)) * (R + 12), cy + Math.sin(angle(k)) * (R + 12)];
                const side = Math.abs(Math.cos(angle(k))) < 0.2 ? "middle" : Math.cos(angle(k)) > 0 ? "right" : "left";
                return (
                  <button
                    key={a.key}
                    type="button"
                    className="moon-radar-axis"
                    data-side={side}
                    data-up={Math.sin(angle(k)) < -0.6 || undefined}
                    aria-pressed={counts[k]}
                    style={{ left: x, top: y, maxWidth: side === "middle" ? 130 : Math.max(40, side === "right" ? plot - x : x) }}
                    onClick={() => {
                      setIgnored((was) => (was.includes(a.key) ? was.filter((x) => x !== a.key) : [...was, a.key]));
                      setPicked(null);
                    }}
                  >
                    <span>{a.label}</span>
                    <small>{counts[k] ? said(k, tight) : "any"}</small>
                    <span className="sr-only">, matters</span>
                  </button>
                );
              })}
              {axes.map((a, k) => {
                if (!counts[k]) return null;
                const [x, y] = spot(k, mine[k]!);
                return (
                  <div
                    key={a.key}
                    role="slider"
                    tabIndex={0}
                    className="moon-radar-pull"
                    data-held={held === k || undefined}
                    aria-label={a.label}
                    aria-valuemin={ends[k]!.min}
                    aria-valuemax={ends[k]!.max}
                    aria-valuenow={asked[k]!}
                    aria-valuetext={`${said(k)}. ${words}`}
                    style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}
                    onKeyDown={(e) => {
                      const { min, max, step } = ends[k]!;
                      const by = Math.max(step, (max - min) / 40);
                      const to = { ArrowRight: asked[k]! + by, ArrowUp: asked[k]! + by, ArrowLeft: asked[k]! - by, ArrowDown: asked[k]! - by, PageUp: asked[k]! + by * 5, PageDown: asked[k]! - by * 5, Home: min, End: max }[e.key];
                      if (to === undefined) return;
                      e.preventDefault();
                      change(k, Number(clamp(Math.round(to / step) * step, min, max).toPrecision(10)));
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const box = frame.current!.getBoundingClientRect();
                      const t = ((e.clientX - box.left - cx) * Math.cos(angle(k)) + (e.clientY - box.top - cy) * Math.sin(angle(k))) / R;
                      grab.current = t - (CORE + (1 - CORE) * mine[k]!);
                      setHeld(k);
                    }}
                    onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pull(e, k)}
                    onPointerUp={() => setHeld(null)}
                    onPointerCancel={() => setHeld(null)}
                  />
                );
              })}
            </>
          )}
          {!items.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing to choose from yet</p>}
        </div>
        {!hideList && items.length > 0 && w > 0 && (
          <ol className="moon-radar-list" style={{ height: Math.min(show, items.length) * ROW }}>
            {order.map((o, i) => {
              const m = missing(o.item, o.miss);
              return (
                <li key={o.item.id} style={{ transform: `translateY(${(seats.get(o.item.id)?.[0] ?? i * ROW).toFixed(1)}px)`, height: ROW, visibility: i < show || (seats.get(o.item.id)?.[0] ?? 1e9) < show * ROW - 4 ? undefined : "hidden" }}>
                  <button type="button" aria-pressed={best === o} onClick={() => setPicked(o.item.id === picked ? null : o.item.id)} tabIndex={i < show ? 0 : -1}>
                    <b>{o.item.label}</b>
                    {m.length ? (
                      <span>{inShort(m, tight ? 38 : 30)}</span>
                    ) : (
                      <span data-all="">
                        <Check aria-hidden /> Has it all
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {items.length > 0 && (
        <p className="moon-radar-words" aria-live={held !== null ? "off" : "polite"}>
          {words}
        </p>
      )}
      <PlotTable caption={label} head={["Name", ...axes.map((a) => a.label)]} rows={table} />
    </figure>
  );
}
