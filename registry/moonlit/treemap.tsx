"use client";

import { Check, Lock } from "lucide-react";
import type { Format } from "@number-flow/react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, PlotTable, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./treemap.css";

/*
 * Treemap with a line it has to end above.
 *
 * A treemap says what takes up the room. The reason anyone asks is that there isn't enough of
 * it. So the limit is drawn across the map, at the place where the room runs out, and what
 * lies below the line is what is too much. Press a tile and it moves below, at just the size
 * it was; the rest closes up. Nothing ever changes size, so when the top part ends above the
 * line, it fits.
 *
 * It has already worked out the least that would have to go, and marks it. Ask for another way
 * and it finds the next best. Move the line, and it works it out again.
 */

export type TreemapItem = {
  id: string;
  label: string;
  value: number;
  /** It can't go. */
  keep?: boolean;
};

export type TreemapProps = Omit<React.ComponentProps<"figure">, "children"> & {
  items: TreemapItem[];
  /** How much there is room for. Without one it is an ordinary treemap. */
  limit?: number;
  defaultLimit?: number;
  /** Lets the line be moved. It can also be moved when only defaultLimit is given. */
  onLimitChange?: (limit: number) => void;
  /** Names the chart for assistive technology. */
  label: string;
  /** The ids of what has been taken out. Controlled. */
  out?: string[];
  defaultOut?: string[];
  onOutChange?: (out: string[]) => void;
  format?: Format;
  locale?: string;
  height?: number;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const GAP = 3;
/** Between what stays and what goes. */
const SEAM = 14;
const MOVE = { type: "spring", stiffness: 170, damping: 25 } as const;
type Rect = [x: number, y: number, w: number, h: number];

/** Fills a box with areas in proportion, as near to square as they will go, the largest first. */
function pack(sizes: { id: string; value: number }[], [x, y, w, h]: Rect) {
  const out = new Map<string, Rect>();
  const total = sizes.reduce((s, i) => s + i.value, 0);
  if (!total || w <= 0 || h <= 0) return out;
  const scale = (w * h) / total;
  let left = [...sizes].sort((a, b) => b.value - a.value).map((i) => ({ id: i.id, area: i.value * scale }));
  let box: Rect = [x, y, w, h];
  const worst = (row: { area: number }[], side: number) => {
    const sum = row.reduce((s, r) => s + r.area, 0);
    const deep = sum / side;
    return Math.max(...row.map((r) => Math.max(deep / (r.area / deep), r.area / deep / deep)));
  };
  while (left.length) {
    const [bx, by, bw, bh] = box;
    const side = Math.min(bw, bh);
    let count = 1;
    while (count < left.length && worst(left.slice(0, count + 1), side) <= worst(left.slice(0, count), side)) count++;
    const row = left.slice(0, count);
    const deep = row.reduce((s, r) => s + r.area, 0) / side;
    let at = 0;
    for (const r of row) {
      const long = r.area / deep;
      out.set(r.id, bw >= bh ? [bx, by + at, deep, long] : [bx + at, by, long, deep]);
      at += long;
    }
    box = bw >= bh ? [bx + deep, by, bw - deep, bh] : [bx, by + deep, bw, bh - deep];
    left = left.slice(count);
  }
  return out;
}

/** The best few ways to lose at least `need`: as little too much as possible, and as few things as possible. */
function waysTo(items: TreemapItem[], need: number) {
  const can = items.filter((i) => !i.keep && i.value > 0).sort((a, b) => b.value - a.value).slice(0, 22);
  const found: { ids: string[]; sum: number; cost: number }[] = [];
  const rest = can.map((_, i) => can.slice(i).reduce((s, c) => s + c.value, 0));
  const limit = 6;
  let looks = 0;
  const look = (i: number, ids: string[], sum: number) => {
    if (++looks > 60_000) return;
    if (sum >= need) {
      const cost = sum - need + ids.length * need * 0.07;
      found.push({ ids, sum, cost });
      found.sort((a, b) => a.cost - b.cost);
      if (found.length > limit) found.pop();
      return;
    }
    if (i >= can.length || sum + rest[i]! < need) return;
    if (found.length === limit && (ids.length + 1) * need * 0.07 > found[limit - 1]!.cost) return;
    look(i + 1, [...ids, can[i]!.id], sum + can[i]!.value);
    look(i + 1, ids, sum);
  };
  look(0, [], 0);
  return found;
}

/**
 * What takes up the room, against how much room there is. Press a tile to take it out.
 */
export function Treemap({
  items,
  limit: limitProp,
  defaultLimit,
  onLimitChange,
  label,
  out: outProp,
  defaultOut,
  onOutChange,
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  height = 300,
  className,
  ...props
}: TreemapProps) {
  const still = useStill();
  const [stage, w] = useWidth<HTMLDivElement>();
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const say = (v: number) => written.format(v);
  const all = items.reduce((s, i) => s + Math.max(0, i.value), 0);
  const [ownLimit, setOwnLimit] = useState(defaultLimit);
  const limit = limitProp ?? ownLimit;
  const movable = limit !== undefined && (limitProp === undefined || onLimitChange !== undefined);
  const [ownOut, setOwnOut] = useState<string[]>(defaultOut ?? []);
  const out = outProp ?? ownOut;
  const isOut = (id: string) => out.includes(id);
  const inside = items.filter((i) => !isOut(i.id));
  const used = inside.reduce((s, i) => s + Math.max(0, i.value), 0);
  const over = limit === undefined ? 0 : used - limit;

  const setOut = (next: string[]) => {
    if (outProp === undefined) setOwnOut(next);
    onOutChange?.(next);
  };
  const turn = (item: TreemapItem) => {
    if (item.keep) return;
    setOut(isOut(item.id) ? out.filter((id) => id !== item.id) : [...out, item.id]);
  };
  const setLimit = (to: number) => {
    const unit = 10 ** Math.floor(Math.log10(Math.max(1e-9, all) / 100));
    const next = Number(clamp(Math.round(to / unit) * unit, 0, all).toPrecision(8));
    if (limitProp === undefined) setOwnLimit(next);
    if (next !== limit) onLimitChange?.(next);
  };

  /* ---- the least that would have to go ---- */
  const key = `${inside.map((i) => i.id).join()}|${limit}`;
  const ways = useMemo(() => (over > 0 ? waysTo(inside, over) : []), [key, over]); // eslint-disable-line react-hooks/exhaustive-deps
  const [turnAt, setTurnAt] = useState({ key, way: 0 });
  const which = turnAt.key === key ? turnAt.way % Math.max(1, ways.length) : 0;
  const way = ways[which];
  const marked = new Set(way?.ids ?? []);

  /* ---- where everything lies: what stays on top, what goes below, and the whole never changes ---- */
  const seam = out.length ? SEAM : 0;
  const room = height - SEAM;
  const topHigh = all ? (used / all) * room : 0;
  const lineY = limit === undefined || !all ? null : (Math.min(limit, all) / all) * room;
  const rects = useMemo(() => {
    const map = new Map<string, number[]>();
    if (!w) return map;
    for (const [id, r] of pack(inside, [0, 0, w, topHigh])) map.set(id, r);
    for (const [id, r] of pack(items.filter((i) => isOut(i.id)), [0, topHigh + seam, w, room - topHigh])) map.set(id, r);
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, out.join(), w, topHigh, room]);
  // a new width is not a journey: only moving things about is
  const lastWidth = useRef(w);
  const resized = lastWidth.current !== w;
  lastWidth.current = w;
  const lies = useGlideMap(rects, { still: still || resized, spring: MOVE });

  const list = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
  const nameOf = (id: string) => items.find((i) => i.id === id)?.label ?? id;
  const words =
    limit === undefined
      ? null
      : over <= 0
        ? `It fits${-over > 1e-9 ? `, with ${say(-over)} to spare` : " exactly"}.`
        : way
          ? `${way.ids.length > 3 ? `${way.ids.length} things` : list(way.ids.map(nameOf))} would have to go${way.sum - over > all * 0.004 ? `, leaving ${say(way.sum - over)} to spare` : ""}.`
          : `Even without everything that can go, it is too much.`;

  /* ---- arrows go to the nearest tile that way ---- */
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const [current, setCurrent] = useState<string | null>(null);
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const entry = current && items.some((i) => i.id === current) ? current : sorted[0]?.id;
  const onTileKey = (e: React.KeyboardEvent, id: string) => {
    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    const from = rects.get(id);
    if (!way || !from) return;
    e.preventDefault();
    const mid = (r: number[]) => [r[0]! + r[2]! / 2, r[1]! + r[3]! / 2] as const;
    const [fx, fy] = mid(from);
    let best: string | null = null;
    let near = Infinity;
    for (const [other, r] of rects) {
      if (other === id) continue;
      const [x, y] = mid(r);
      const ahead = (x - fx) * way[0]! + (y - fy) * way[1]!;
      if (ahead <= 2) continue;
      const d = ahead + 2.4 * Math.abs((x - fx) * way[1]! + (y - fy) * way[0]!);
      if (d < near) [best, near] = [other, d];
    }
    if (best) tiles.current.get(best)?.focus();
  };
  const grab = useRef<{ y: number; limit: number } | null>(null);
  const table = useMemo(() => sorted.map((i) => [i.label, say(i.value), i.keep ? "has to stay" : isOut(i.id) ? "taken out" : "in"]), [items, out.join(), written]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <figure data-slot="moon-treemap" className={cn("moon-plot moon-treemap m-0 min-w-0", className)} aria-label={label} {...props}>
      {limit !== undefined && (
        <p className="moon-treemap-sum">
          <b>
            <bdi>{say(used)}</bdi>
          </b>{" "}
          of <bdi>{say(limit)}</bdi>
          {over > 1e-9 ? <span data-over=""><bdi>{say(over)}</bdi> too much</span> : <span data-fits=""><Check aria-hidden /> Fits</span>}
        </p>
      )}
      <div ref={stage} dir="ltr" className="moon-treemap-stage" style={{ height }}>
        {!items.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing in here yet</p>}
        {sorted.map((item) => {
          const r = lies.get(item.id) ?? rects.get(item.id);
          if (!r) return null;
          const [x, y, wide, high] = [r[0]!, r[1]!, Math.max(0, r[2]! - GAP), Math.max(0, r[3]! - GAP)];
          const fits = wide > 44 && high > 21;
          const tall = high > 40 && wide > 50;
          // words the line would run through go below it; short of room, the name alone goes wherever it fits
          const rest = rects.get(item.id);
          const cut = lineY !== null && rest ? lineY - rest[1]! : -1;
          const struck = cut > 2 && cut < (tall ? 42 : 26);
          const [above, under] = [cut, high - cut];
          const both = tall && (!struck || under > 40);
          const below = struck && (both || (above < 24 && under > 23));
          const shown = fits && (!struck || below || above >= 24);
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) tiles.current.set(item.id, el);
                else tiles.current.delete(item.id);
              }}
              type="button"
              tabIndex={item.id === entry ? 0 : -1}
              aria-pressed={isOut(item.id)}
              aria-disabled={item.keep || undefined}
              className="moon-treemap-tile"
              data-out={isOut(item.id) || undefined}
              data-marked={(marked.has(item.id) && !isOut(item.id)) || undefined}
              data-keep={item.keep || undefined}
              title={shown ? undefined : `${item.label}, ${say(item.value)}`}
              style={{ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`, width: wide, height: high, "--share": `${Math.round(5 + 11 * Math.sqrt(item.value / (sorted[0]?.value || 1)))}%` } as React.CSSProperties}
              onFocus={() => setCurrent(item.id)}
              onKeyDown={(e) => onTileKey(e, item.id)}
              onClick={() => turn(item)}
            >
              <span className={shown ? "moon-treemap-words" : "sr-only"} style={shown && below ? { translate: `0 ${Math.round(cut)}px` } : undefined}>
                <span className="moon-treemap-name">
                  {item.keep && fits && wide > 70 && <Lock aria-hidden />}
                  <span>{item.label}</span>
                </span>
                <span className={both || !shown ? "moon-treemap-value" : "sr-only"}>{say(item.value)}</span>
                <span className="sr-only">{item.keep ? ", has to stay" : isOut(item.id) ? ", taken out" : marked.has(item.id) ? ", would have to go" : ""}</span>
              </span>
            </button>
          );
        })}
        {lineY !== null && w > 0 && (
          <div
            className="moon-treemap-line"
            data-over={over > 1e-9 || undefined}
            style={{ transform: `translateY(${lineY.toFixed(2)}px)` }}
            {...(movable && {
              role: "slider",
              tabIndex: 0,
              "aria-label": "Room for",
              "aria-orientation": "vertical" as const,
              "aria-valuemin": 0,
              "aria-valuemax": all,
              "aria-valuenow": limit,
              "aria-valuetext": `${say(limit!)}. ${words}`,
              onKeyDown: (e: React.KeyboardEvent) => {
                const by = (all / 100) * (e.shiftKey ? 10 : 1);
                const to = { ArrowDown: limit! + by, ArrowRight: limit! + by, ArrowUp: limit! - by, ArrowLeft: limit! - by }[e.key];
                if (to === undefined) return;
                e.preventDefault();
                setLimit(to);
              },
              onPointerDown: (e: React.PointerEvent) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                grab.current = { y: e.clientY, limit: limit! };
              },
              onPointerMove: (e: React.PointerEvent) => {
                if (grab.current) setLimit(grab.current.limit + ((e.clientY - grab.current.y) / room) * all);
              },
              onPointerUp: () => (grab.current = null),
              onPointerCancel: () => (grab.current = null),
            })}
          >
            <span>{say(limit!)}</span>
          </div>
        )}
      </div>
      {words && (
        <div className="moon-treemap-foot">
          <p aria-live="polite">{words}</p>
          <span className="flex gap-4">
            {ways.length > 1 && (
              <button type="button" className="moon-treemap-act moon-target" onClick={() => setTurnAt({ key, way: which + 1 })}>
                Another way
              </button>
            )}
            {way && (
              <button type="button" className="moon-treemap-act moon-target" onClick={() => setOut([...out, ...way.ids])}>
                {way.ids.length > 1 ? "Take them out" : "Take it out"}
              </button>
            )}
            {!way && out.length > 0 && (
              <button type="button" className="moon-treemap-act moon-target" onClick={() => setOut([])}>
                Put everything back
              </button>
            )}
          </span>
        </div>
      )}
      <PlotTable caption={label} head={["Name", "Size", "Now"]} rows={table} />
    </figure>
  );
}
