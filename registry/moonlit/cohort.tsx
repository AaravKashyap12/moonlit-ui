"use client";

import { useInView } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, has, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./cohort.css";

/*
 * Cohort table that slides.
 *
 * Each row is everybody who joined in one month, and how many were still there later. Lined up by
 * how long they had been in, it shows how people fade. But something that happened to everybody at
 * once, a price rise, a week shut, lies across it as a slant that nobody sees. So the rows slide:
 * line them up by the date instead, and the slant stands up as a column.
 *
 * Cells are tinted by how far they are from usual for that age, not by how high they are, or every
 * table would look the same: dark on the left. Under them is what each column comes to. By age it
 * is flat. By date it isn't, if something happened.
 */

export type CohortRow = {
  id: string;
  /** When they joined. */
  label: string;
  /** How many there were. */
  size: number;
  /** The share still there after each period, 0 to 1, the first at once. It stops where the present is. */
  values: (number | null)[];
  /** Which of `periods` they joined in. Its place in the list if left out. */
  start?: number;
};
export type CohortAlign = "age" | "date";

export type CohortProps = Omit<React.ComponentProps<"figure">, "children"> & {
  rows: CohortRow[];
  /** The dates, oldest first: ["Jan", "Feb"]. */
  periods: string[];
  /** Names the table for assistive technology. */
  label: string;
  /** Over the ages, and over the dates. */
  ageLabel?: string;
  dateLabel?: string;
  /** What one period is called: "month". */
  unit?: string;
  align?: CohortAlign;
  defaultAlign?: CohortAlign;
  onAlignChange?: (align: CohortAlign) => void;
  locale?: string;
};

const HIGH = 30;
const BARS = 46;
const HEAD = 24;
const SLIDE = { type: "spring", stiffness: 120, damping: 21 } as const;

/**
 * How much is their age, how much the date, and how much who they are. A steady trend could be put down to any of
 * the three, and nobody can tell which, so the last two are held back and it goes to age.
 */
function takeApart(rows: { start: number; size: number; values: (number | null)[] }[], ages: number, dates: number) {
  const age = Array.from({ length: ages }, () => 0);
  const date = Array.from({ length: dates }, () => 0);
  const who = rows.map(() => 0);
  const cells = rows.flatMap((r, i) => r.values.flatMap((v, a) => (has(v) && a > 0 ? [{ i, a, d: r.start + a, v }] : [])));
  const fit = (into: number[], at: (c: (typeof cells)[number]) => number, rest: (c: (typeof cells)[number]) => number, hold: number) => {
    const [sum, count] = [into.map(() => 0), into.map(() => hold)];
    for (const c of cells) {
      sum[at(c)]! += c.v - rest(c);
      count[at(c)]! += 1;
    }
    into.forEach((_, k) => (into[k] = count[k] ? sum[k]! / count[k]! : 0));
  };
  for (let round = 0; round < 90; round++) {
    fit(age, (c) => c.a, (c) => date[c.d]! + who[c.i]!, 0);
    fit(date, (c) => c.d, (c) => age[c.a]! + who[c.i]!, 0.25);
    fit(who, (c) => c.i, (c) => age[c.a]! + date[c.d]!, 0.35);
  }
  // most dates and most groups are ordinary: the middle one of each is what usual means
  const middle = (list: number[]) => [...list].sort((p, q) => p - q)[list.length >> 1] ?? 0;
  const seen = date.map((_, d) => cells.filter((c) => c.d === d).length);
  const [md, mw] = [middle(date.filter((_, d) => seen[d]! > 0)), middle(who.filter((_, i) => rows[i]!.values.length > 1))];
  date.forEach((_, d) => (date[d] = seen[d] ? date[d]! - md : 0));
  who.forEach((_, i) => (who[i] = rows[i]!.values.length > 1 ? who[i]! - mw : 0));
  age.forEach((_, a) => (age[a] = age[a]! + md + mw));
  return { age, date, who, seen };
}

/** Who came back, by when they joined. Slide the rows to line them up by how long it has been, or by the date. */
export function Cohort({ rows, periods, label, unit = "month", ageLabel = `${unit.charAt(0).toUpperCase()}${unit.slice(1)}s since they joined`, dateLabel = "The date", align: alignProp, defaultAlign = "age", onAlignChange, locale = "en-GB", className, ...props }: CohortProps) {
  const uid = useId();
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.4 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const all = useMemo(() => rows.map((r, i) => ({ ...r, start: r.start ?? i })), [rows]);
  const ages = Math.max(1, ...all.map((r) => r.values.length));
  const dates = Math.max(periods.length, 1);
  const across = Math.max(ages, dates);
  const parts = useMemo(() => takeApart(all, ages, across + ages), [all, ages, across]);

  /* ---- how it is lined up: 0 by age, 1 by date ---- */
  const [own, setOwn] = useState<CohortAlign>(defaultAlign);
  const align = alignProp ?? own;
  const [hand, setHand] = useState<number | null>(null);
  const [peek, setPeek] = useState(0);
  const [t = 0] = useGlide([hand ?? (align === "date" ? 1 : peek)], { still: still || hand !== null, spring: SLIDE });
  const turn = (to: CohortAlign) => {
    setPeek(0);
    if (alignProp === undefined) setOwn(to);
    if (to !== align) onAlignChange?.(to);
  };
  // shown once, by itself, that the rows are loose
  useEffect(() => {
    if (!seen || still || defaultAlign !== "age" || alignProp !== undefined) return;
    const out = setTimeout(() => setPeek((p) => (p === 0 ? 0.13 : p)), 900);
    const home = setTimeout(() => setPeek(0), 1500);
    return () => {
      clearTimeout(out);
      clearTimeout(home);
    };
  }, [seen, still, defaultAlign, alignProp]);

  /* ---- places ---- */
  const side = w < 460 ? 62 : 104;
  const end = w < 460 ? 36 : 76;
  const cell = Math.max(8, (w - side - end) / across);
  const roomy = cell >= 25;
  const drag = useRef<{ x: number; t: number; reach: number; moved: boolean } | null>(null);
  const last = useRef({ x: 0, at: 0, speed: 0 });

  /* ---- what is out of the ordinary ---- */
  const off = (i: number, a: number) => {
    const v = all[i]!.values[a];
    return has(v) && a > 0 ? v - parts.age[a]! : 0;
  };
  const most = Math.max(0.06, ...all.flatMap((r, i) => r.values.map((_, a) => Math.abs(off(i, a)))));
  const points = (v: number) => Math.round(Math.abs(v) * 100);
  const strongest = (list: number[], counts?: number[]) => list.reduce((best, v, k) => ((counts?.[k] ?? 9) >= 2 && Math.abs(v) > Math.abs(list[best] ?? 0) ? k : best), 0);
  const day = strongest(parts.date.slice(0, dates), parts.seen);
  const group = strongest(parts.who);
  const told = [
    { day, size: Math.abs(parts.date[day] ?? 0), text: `${periods[day]} was ${(parts.date[day] ?? 0) < 0 ? "bad" : "good"} for everybody: ${points(parts.date[day] ?? 0)} points ${(parts.date[day] ?? 0) < 0 ? "fewer" : "more"} than usual, whenever they had joined.` },
    { group, size: Math.abs(parts.who[group] ?? 0), text: `Those who joined in ${(all[group] && periods[all[group]!.start]) ?? all[group]?.label} ${(parts.who[group] ?? 0) < 0 ? "leave sooner" : "stay longer"}: ${points(parts.who[group] ?? 0)} points ${(parts.who[group] ?? 0) < 0 ? "fewer" : "more"}, all the way along.` },
  ]
    .filter((s) => s.size >= 0.025)
    .sort((a, b) => b.size - a.size);

  const [over, setOver] = useState<{ i: number; a: number } | null>(null);
  const [at, setAt] = useState({ i: 0, a: 0 });
  const share = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const count = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const read = (i: number, a: number) => {
    const r = all[i]!;
    const v = r.values[a];
    if (!has(v)) return "";
    const d = points(off(i, a));
    const when = `${r.label}, ${a === 0 ? "at the start" : `after ${a} ${unit}${a === 1 ? "" : "s"}`}${a && periods[r.start + a] ? `, in ${periods[r.start + a]}` : ""}`;
    return `${when}: ${share.format(Math.round(v * 100) / 100)} of ${count.format(r.size)}${a ? (d ? `, ${d} ${off(i, a) < 0 ? "fewer" : "more"} than usual for that age` : ", as usual for that age") : ""}.`;
  };
  const words = over ? read(over.i, over.a) : !all.length ? "" : told.length ? told.map((s) => s.text).join(" ") : `Nothing out of the ordinary. Every group fades in the same way.`;

  const cells = useRef(new Map<string, HTMLTableCellElement>());
  const onKey = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!to) return;
    e.preventDefault();
    const i = clamp(at.i + to[0]!, 0, all.length - 1);
    // up and down keep to the column that is drawn, whichever that is
    const slip = to[0] && align === "date" ? all[at.i]!.start - all[i]!.start : 0;
    const a = clamp(at.a + to[1]! + slip, 0, all[i]!.values.length - 1);
    setAt({ i, a });
    cells.current.get(`${i}-${a}`)?.focus({ preventScroll: true });
  };
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const row = clamp(Math.floor((e.clientY - stage.current!.getBoundingClientRect().top - HEAD) / HIGH), 0, all.length - 1);
    // the row under the hand goes with the hand; the first hardly slides at all, so there it goes by the fourth
    drag.current = { x: e.clientX, t, reach: Math.max(3, all[row]?.start ?? 3) * cell, moved: false };
    last.current = { x: e.clientX, at: e.timeStamp, speed: 0 };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 5) return;
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    const ms = e.timeStamp - last.current.at;
    if (ms > 0) last.current = { x: e.clientX, at: e.timeStamp, speed: (e.clientX - last.current.x) / ms };
    setOver(null);
    setPeek(0);
    setHand(clamp(d.t + (e.clientX - d.x) / d.reach, 0, 1));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved || hand === null) return;
    const to = hand + (last.current.speed * 160) / d.reach > 0.5 ? "date" : "age";
    setHand(null);
    turn(to);
  };

  /* ---- what each column comes to ---- */
  const bars = Array.from({ length: across }, (_, k) => (k < dates && (parts.seen[k] ?? 0) > 0 ? parts.date[k]! * t : 0));
  const tall = Math.max(0.05, ...parts.date.slice(0, dates).map(Math.abs));
  const peakBar = t > 0.25 && told.some((s) => s.day === day) ? day : -1;
  const signed = (v: number) => `${v < 0 ? "−" : "+"}${points(v)}`;

  return (
    <figure ref={figure} data-slot="moon-cohort" className={cn("moon-plot moon-cohort m-0 min-w-0", className)} aria-label={label} {...props}>
      <div className="moon-cohort-ways" role="radiogroup" aria-label="Line the rows up by">
        {(["age", "date"] as const).map((k) => (
          <label key={k} data-on={align === k || undefined}>
            <input type="radio" name={uid} checked={align === k} onChange={() => turn(k)} />
            {k === "age" ? ageLabel : dateLabel}
          </label>
        ))}
      </div>
      <div ref={stage} dir="ltr" className="moon-cohort-stage" data-held={hand !== null || undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={() => setOver(null)} style={{ height: HEAD + all.length * HIGH + (all.length ? BARS : 40) }}>
        {!all.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nobody has joined yet</p>}
        {w > 0 && all.length > 0 && (
          <>
            {[0, 1].map((k) => (
              <div key={k} aria-hidden className="moon-cohort-heads" style={{ left: side, opacity: clamp(k ? t * 2.4 - 1.3 : 1.1 - t * 2.4, 0, 1) }}>
                {Array.from({ length: k ? dates : ages }, (_, c) => (
                  <span key={c} data-mark={(k === 1 && c === peakBar) || undefined} style={{ left: c * cell, width: cell }}>
                    {k ? (cell >= 23 || c % 2 === dates % 2 ? (periods[c] ?? "").slice(0, cell < 19 ? 1 : 3) : "") : cell >= 16 || c % 2 === 0 ? c : ""}
                  </span>
                ))}
              </div>
            ))}
            <span aria-hidden className="moon-cohort-usual">
              {side > 80 ? "Against usual" : "Usual"}
            </span>
            <table role="grid" aria-label={label} className="moon-cohort-table" style={{ top: HEAD }} onKeyDown={onKey}>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Joined</th>
                  {Array.from({ length: ages }, (_, a) => (
                    <th key={a} scope="col">
                      {a} {unit}
                      {a === 1 ? "" : "s"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {all.map((r, i) => (
                  <tr key={r.id} style={{ height: HIGH, top: i * HIGH }}>
                    <th scope="row" data-mark={told.some((s) => s.group === i) || undefined} style={{ width: side }}>
                      <span>{r.label}</span>
                      {side > 80 && <small>{count.format(r.size)}</small>}
                    </th>
                    {r.values.map((v, a) => {
                      if (!has(v)) return null;
                      const d = off(i, a);
                      const k = Math.min(1, Math.abs(d) / most);
                      return (
                        <td
                          key={a}
                          role="gridcell"
                          ref={(el) => {
                            if (el) cells.current.set(`${i}-${a}`, el);
                            else cells.current.delete(`${i}-${a}`);
                          }}
                          tabIndex={at.i === i && at.a === a ? 0 : -1}
                          aria-label={read(i, a)}
                          data-far={Math.abs(d) > 0.045 || undefined}
                          data-over={(over?.i === i && over.a === a) || undefined}
                          style={{ width: cell - 2, height: HIGH - 2, transform: `translateX(${(side + (a + r.start * t) * cell + 1).toFixed(2)}px)`, "--tint": d < 0 ? "var(--destructive)" : "var(--plot-live)", "--much": `${Math.round(k * k * 6 + k * 30)}%` } as React.CSSProperties}
                          onPointerEnter={(e) => e.pointerType === "mouse" && !drag.current?.moved && setOver({ i, a })}
                          onFocus={() => {
                            setAt({ i, a });
                            setOver({ i, a });
                          }}
                          onBlur={() => setOver(null)}
                        >
                          {roomy && Math.round(v * 100)}
                          {roomy && Math.abs(d) > 0.045 && <i aria-hidden data-down={d < 0 || undefined} />}
                        </td>
                      );
                    })}
                    <td aria-hidden role="presentation" className="moon-cohort-end" data-mark={told.some((s) => s.group === i) || undefined} style={{ width: end, transform: `translateX(${w - end}px)`, height: HIGH }}>
                      {points(parts.who[i]!) >= 1 ? signed(parts.who[i]!) : "0"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div aria-hidden className="moon-cohort-bars" style={{ top: HEAD + all.length * HIGH, height: BARS, left: side, width: across * cell }}>
              {bars.map((v, k) => (
                <span key={k} data-down={v < 0 || undefined} data-mark={k === peakBar || undefined} style={{ left: k * cell + 1, width: cell - 2, height: Math.max(1, (Math.abs(v) / tall) * 20) }}>
                  {k === peakBar && t > 0.6 && <b style={{ opacity: clamp(t * 4 - 2.8, 0, 1) }}>{signed(parts.date[k]!)}</b>}
                </span>
              ))}
              <em style={{ width: side - 8 }}>{side > 80 ? "Against usual" : "Usual"}</em>
            </div>
          </>
        )}
      </div>
      <p className="moon-cohort-words" aria-live={over ? "off" : "polite"}>
        {words}
      </p>
    </figure>
  );
}
