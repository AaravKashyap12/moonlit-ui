"use client";

import type { Format } from "@number-flow/react";
import { ArrowDown } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, has, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./trend-table.css";

/*
 * Trend table that asks since when.
 *
 * Every table of trends has a column that says up 12%, and every one of them has already
 * chosen the day it is counted from. Choose another and a different row comes top. So the day
 * is a line down the whole table, and it can be moved: every change is counted from there,
 * each line is drawn strong from there on, and the rows take their new order as it goes.
 *
 * The strip over the lines shows who would come top for each day you might have started from,
 * and the words say when the answer turns. A result that depends on the day looks like one.
 */

export type TrendRow = {
  id: string;
  label: string;
  /** One value for each date; null where there is none. */
  values: (number | null)[];
  /** Whether a rise is good. More is, unless you say less. */
  better?: "more" | "less";
};
export type TrendSort = "change" | "now" | "name";

export type TrendTableProps = Omit<React.ComponentProps<"section">, "children"> & {
  rows: TrendRow[];
  /** A name for each value, oldest first, such as "3 Nov". */
  dates: string[];
  /** Names the table for assistive technology. */
  label: string;
  /** What the first column is. */
  rowLabel?: string;
  /** The date it is all counted from, as an index. Controlled. */
  since?: number;
  defaultSince?: number;
  onSinceChange?: (since: number) => void;
  defaultSort?: TrendSort;
  format?: Format;
  locale?: string;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 0 };
const ROW = 44;
const PAD = 7;
const ORDER = { type: "spring", stiffness: 230, damping: 29 } as const;

/** The value on a day, or the last one before it. */
const on = (values: (number | null)[], i: number) => {
  for (let k = i; k >= 0; k--) if (has(values[k])) return values[k] as number;
  return values.find(has) ?? null;
};

/**
 * Rows with a line each, all counted from a day you can move. Drag the line, or use the arrow keys on it.
 */
export function TrendTable({ rows, dates, label, rowLabel = "Name", since: sinceProp, defaultSince, onSinceChange, defaultSort = "change", format = DEFAULT_FORMAT, locale = "en-GB", className, ...props }: TrendTableProps) {
  const still = useStill();
  const n = dates.length;
  const last = Math.max(0, n - 1);
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }), [locale]);
  const [own, setOwn] = useState(defaultSince ?? Math.max(0, last - Math.round(n / 3)));
  const since = clamp(Math.round(sinceProp ?? own), 0, Math.max(0, last - 1));
  const move = (to: number) => {
    const next = clamp(Math.round(to), 0, Math.max(0, last - 1));
    if (sinceProp === undefined) setOwn(next);
    if (next !== since) onSinceChange?.(next);
  };
  const [sort, setSort] = useState<{ by: TrendSort; up: boolean }>({ by: defaultSort, up: defaultSort === "name" });

  const changeFrom = (row: TrendRow, i: number) => {
    const then = on(row.values, i);
    const now = on(row.values, last);
    return then && has(now) ? now / then - 1 : null;
  };
  /** Who would come top, for every day it might be counted from. */
  const leaders = useMemo(
    () =>
      Array.from({ length: Math.max(0, last) }, (_, i) => {
        let best = -1;
        let top = -Infinity;
        rows.forEach((r, k) => {
          const c = changeFrom(r, i);
          if (c !== null && c > top + 1e-9) [best, top] = [k, c];
        });
        return best;
      }),
    [rows, last], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const zones = useMemo(() => {
    const out: { row: number; from: number; to: number }[] = [];
    leaders.forEach((row, i) => {
      const z = out[out.length - 1];
      if (z?.row === row) z.to = i;
      else out.push({ row, from: i, to: i });
    });
    return out;
  }, [leaders]);
  const here = zones.findIndex((z) => since >= z.from && since <= z.to);

  const ranked = useMemo(() => {
    const of = (r: TrendRow) => (sort.by === "name" ? r.label : sort.by === "now" ? (on(r.values, last) ?? -Infinity) : (changeFrom(r, since) ?? -Infinity));
    return rows
      .map((r) => ({ r, key: of(r) }))
      .sort((a, b) => (typeof a.key === "string" ? a.key.localeCompare(b.key as string, locale) : (a.key as number) - (b.key as number)) * (sort.up ? 1 : -1))
      .map(({ r }) => r);
  }, [rows, since, sort, last, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const places = useGlideMap(
    useMemo(() => new Map(ranked.map((r, i) => [r.id, [i * ROW]])), [ranked]),
    { still, spring: ORDER },
  );

  /* ---- the lines, and the day across them ---- */
  const [head, w] = useWidth<HTMLDivElement>();
  const inset = 4;
  const x = (i: number) => inset + (last ? (i / last) * (w - inset * 2) : 0);
  const [held, setHeld] = useState(false);
  const pull = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setHeld(true);
      toPointer(e.clientX);
    },
    onPointerMove: (e: React.PointerEvent) => held && toPointer(e.clientX),
    onPointerUp: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
  };
  const toPointer = (clientX: number) => {
    const box = head.current!.getBoundingClientRect();
    move(((clientX - box.left - inset) / Math.max(1, box.width - inset * 2)) * last);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: since + 1, ArrowUp: since + 1, ArrowLeft: since - 1, ArrowDown: since - 1, PageUp: zones[here + 1]?.from ?? since, PageDown: zones[here - 1]?.to ?? since, Home: 0, End: last - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    move(to);
  };

  /* ---- in words ---- */
  const first = rows[leaders[since] ?? -1];
  const rise = first ? changeFrom(first, since) : null;
  const before = zones[here - 1];
  const after = zones[here + 1];
  // the nearer turning point is the one worth knowing about
  const turn = before && (!after || since - before.to <= after.from - since) ? { row: rows[before.row], text: `Count from ${dates[before.to]} or just before` } : after ? { row: rows[after.row], text: `Count from ${dates[after.from]} instead` } : null;
  const words = !first || rise === null ? "" : `Since ${dates[since]}, ${first.label} ${rise > 0 ? "is up most" : "has fallen least"}. ${turn?.row ? `${turn.text}, and it's ${turn.row.label}.` : "It would be, whichever day you counted from."}`;

  const heading = (by: TrendSort, text: React.ReactNode, className?: string) => (
    <div role="columnheader" aria-sort={sort.by === by ? (sort.up ? "ascending" : "descending") : "none"} className={cn("moon-trend-heading", className)}>
      <button type="button" className="moon-target" onClick={() => setSort((s) => (s.by === by ? { by, up: !s.up } : { by, up: by === "name" }))}>
        {text}
        <ArrowDown aria-hidden data-on={sort.by === by || undefined} data-up={sort.up || undefined} />
      </button>
    </div>
  );

  return (
    <section data-slot="moon-trend-table" aria-label={label} className={cn("moon-plot moon-trend min-w-0", className)} {...props}>
      <div role="table" aria-label={label} aria-rowcount={rows.length + 1} className="relative" dir="ltr">
        <div role="row" className="moon-trend-grid moon-trend-head">
          {heading("name", rowLabel)}
          <div role="columnheader">
            <div
              ref={head}
              className="moon-trend-strip"
              role="slider"
              tabIndex={n > 1 ? 0 : -1}
              aria-label="Count from"
              aria-valuemin={1}
              aria-valuemax={last}
              aria-valuenow={since + 1}
              aria-valuetext={words}
              onKeyDown={onKeyDown}
              {...pull}
            >
              {w > 0 && zones.map((z, i) => <i key={z.from} aria-hidden data-on={i === here || undefined} style={{ left: x(z.from) - (z.from ? (x(1) - x(0)) / 2 - 1 : 0), width: Math.max(2, x(Math.min(last, z.to + 0.5)) - x(z.from ? z.from - 0.5 : 0) - (z.from ? 2 : 0) + (z.to === last - 1 ? (x(1) - x(0)) / 2 : 0)) }} />)}
            </div>
          </div>
          {heading("now", "Now", "moon-trend-now")}
          {heading("change", "Change")}
        </div>
        <div role="rowgroup" className="relative" style={{ height: Math.max(1, rows.length) * ROW }}>
          {!rows.length && (
            <div role="row">
              <p role="cell" className="moon-trend-none">
                Nothing to follow yet
              </p>
            </div>
          )}
          {ranked.map((r) => {
            const now = on(r.values, last);
            const then = on(r.values, since);
            const change = changeFrom(r, since);
            const good = change === null || Math.abs(change) < 0.005 ? undefined : change > 0 === (r.better !== "less") ? "good" : "bad";
            return (
              <div key={r.id} role="row" className="moon-trend-grid moon-trend-row" data-first={r === first || undefined} style={{ transform: `translateY(${(places.get(r.id)?.[0] ?? 0).toFixed(2)}px)` }}>
                <div role="rowheader" className="moon-trend-name">
                  {r.label}
                </div>
                <div role="cell" className="min-w-0">
                  <Line row={r} since={since} width={w} x={x} />
                  <span className="sr-only">{has(then) && has(now) ? `from ${written.format(then)} to ${written.format(now)}` : "no figures"}</span>
                </div>
                <div role="cell" className="moon-trend-now">
                  {has(now) ? written.format(now) : "none"}
                </div>
                <div role="cell" className="moon-trend-change" data-good={good}>
                  {change === null ? "none" : percent.format(change).replace("-", "−")}
                </div>
              </div>
            );
          })}
        </div>
        {w > 0 && rows.length > 0 && (
          <div className="moon-trend-since" data-held={held || undefined} style={{ left: (head.current?.offsetLeft ?? 0) + x(since) }} aria-hidden {...pull}>
            <span data-lean={x(since) < 36 ? "right" : x(since) > w - 36 ? "left" : undefined}>{dates[since]}</span>
          </div>
        )}
      </div>
      {rows.length > 0 && <p className="moon-trend-words">{words}</p>}
    </section>
  );
}

/** One row's line: faint before the day, strong after it, with what it has gained or lost filled in. */
function Line({ row, since, width, x }: { row: TrendRow; since: number; width: number; x: (i: number) => number }) {
  const real = row.values.filter(has);
  if (!width || real.length < 2) return <svg className="block" width="100%" height={ROW} aria-hidden />;
  const [lo, hi] = [Math.min(...real), Math.max(...real)];
  const y = (v: number) => ROW - PAD - ((v - lo) / (hi - lo || 1)) * (ROW - PAD * 2);
  const path = (from: number, to: number) => {
    let d = "";
    let pen = false;
    for (let i = from; i <= to; i++) {
      const v = row.values[i];
      if (!has(v)) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const end = row.values.length - 1;
  const level = y(on(row.values, since) ?? lo);
  const strong = path(since, end);
  const lastAt = row.values.findLastIndex(has);
  return (
    <svg className="moon-trend-svg" width={width} height={ROW} aria-hidden focusable="false">
      <path className="moon-trend-past" d={path(0, since)} />
      {strong && <path className="moon-trend-gain" d={`${strong.replace(/M/g, (m, at) => (at ? "L" : m))}L${x(lastAt).toFixed(1)} ${level.toFixed(1)}L${x(since).toFixed(1)} ${level.toFixed(1)}Z`} />}
      <line className="moon-trend-level" x1={x(since)} x2={x(lastAt)} y1={level} y2={level} />
      <path className="moon-trend-after" d={strong} />
      <circle className="moon-trend-end" cx={x(lastAt)} cy={y(row.values[lastAt] as number)} r={2.5} />
    </svg>
  );
}
