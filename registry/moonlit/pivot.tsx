"use client";

import type { Format } from "@number-flow/react";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { useGlide, useGlideMap, useStill, useWidth } from "./plot";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import "./moonlit.css";
import "./pivot.css";

/*
 * Pivot table that checks its own total.
 *
 * A total can say one thing while every part of it says the other. One carrier looks better
 * because it was given the easy parcels. People act on totals like that every day, and nothing in
 * an ordinary pivot table gives it away. This one looks: it tries every way of splitting the
 * records, and if one of them turns the answer round, it says which.
 *
 * Then it shows why. The strip under each row is its mix, how much of it lies in each column. Give
 * everybody the same mix, and the strips slide level, the totals follow, and the rows change
 * places. Those are the figures to compare.
 */

export type PivotRecord = Record<string, string | number>;
export type PivotField = { key: string; label: string };
export type PivotMeasure = {
  label: string;
  /** What is added up. */
  of: string;
  /** What it is out of, for a rate. Without it the figures are plain sums, and nothing can turn round. */
  per?: string;
  /** Whether more is better. */
  better?: "more" | "less";
  format?: Format;
};

export type PivotProps = Omit<React.ComponentProps<"div">, "children"> & {
  records: PivotRecord[];
  fields: PivotField[];
  measure: PivotMeasure;
  /** Names the table for assistive technology. */
  label: string;
  /** What is counted by `per`: "parcels". */
  noun?: string;
  /** The field down the side, and the one across the top; null for none. */
  defaultDown?: string;
  defaultAcross?: string | null;
  onLayoutChange?: (layout: { down: string; across: string | null }) => void;
  /** Whether everybody is given the same mix. Controlled. */
  level?: boolean;
  defaultLevel?: boolean;
  onLevelChange?: (level: boolean) => void;
  locale?: string;
  /** Leave out the two lists over it. */
  hideFields?: boolean;
};

const HIGH = 54;
const SLIDE = { type: "spring", stiffness: 130, damping: 22 } as const;
const NONE = "none";

type Sum = { of: number; per: number };
type Split = { rows: string[]; columns: string[]; cell: (row: string, column: string) => Sum | undefined; row: Map<string, Sum>; column: Map<string, Sum> };

function split(records: PivotRecord[], down: string, across: string | null, m: PivotMeasure): Split {
  const cells = new Map<string, Sum>();
  const [row, column] = [new Map<string, Sum>(), new Map<string, Sum>()];
  const add = (into: Map<string, Sum>, key: string, of: number, per: number) => {
    const s = into.get(key) ?? { of: 0, per: 0 };
    s.of += of;
    s.per += per;
    into.set(key, s);
  };
  for (const r of records) {
    const [a, b] = [String(r[down] ?? ""), across ? String(r[across] ?? "") : ""];
    const [of, per] = [Number(r[m.of]) || 0, m.per ? Number(r[m.per]) || 0 : 1];
    add(cells, `${a}\u0001${b}`, of, per);
    add(row, a, of, per);
    add(column, b, of, per);
  }
  return { rows: [...row.keys()], columns: across ? [...column.keys()] : [], cell: (a, b) => cells.get(`${a}\u0001${b}`), row, column };
}
const rate = (s?: Sum) => (s && s.per > 0 ? s.of / s.per : null);
/** What a row would come to if it lay in the columns as everybody's does, together. */
function levelled(p: Split, row: string) {
  let [sum, weight] = [0, 0];
  for (const c of p.columns) {
    const r = rate(p.cell(row, c));
    if (r === null) continue;
    sum += r * p.column.get(c)!.per;
    weight += p.column.get(c)!.per;
  }
  return weight ? sum / weight : (rate(p.row.get(row)) ?? 0);
}
/** Who is ahead as it is, and who would be with the same mix. */
function verdict(p: Split, better: number) {
  const order = (value: (row: string) => number) => [...p.rows].sort((a, b) => (value(b) - value(a)) * better);
  const plain = order((r) => rate(p.row.get(r)) ?? 0);
  const level = order((r) => levelled(p, r));
  const [a, b] = [plain[0], level[0]];
  const everywhere = !!a && !!b && a !== b && p.columns.every((c) => {
    const [x, y] = [rate(p.cell(a, c)), rate(p.cell(b, c))];
    return x === null || y === null || (y - x) * better > 0;
  });
  return { plain, level, turns: a !== b, everywhere };
}

/** Records added up two ways at once. It says if the total points the other way from its parts, and shows why. */
export function Pivot({
  records,
  fields,
  measure,
  label,
  noun = "records",
  defaultDown,
  defaultAcross = null,
  onLayoutChange,
  level: levelProp,
  defaultLevel = false,
  onLevelChange,
  locale = "en-GB",
  hideFields,
  className,
  ...props
}: PivotProps) {
  const uid = useId();
  const still = useStill();
  const holds = useKeepFocus<HTMLDivElement>();
  const [frame, w] = useWidth<HTMLDivElement>();
  const [down, setDown] = useState(defaultDown ?? fields[0]?.key ?? "");
  const [across, setAcross] = useState<string | null>(defaultAcross);
  const [ownLevel, setOwnLevel] = useState(defaultLevel);
  const level = levelProp ?? ownLevel;
  const better = measure.better === "less" ? -1 : 1;
  const rated = !!measure.per;
  const written = useMemo(() => new Intl.NumberFormat(locale, (measure.format ?? (rated ? { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 } : { maximumFractionDigits: 0 })) as Intl.NumberFormatOptions), [locale, measure.format, rated]);
  const plain = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const portion = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const nameOf = (key: string | null) => fields.find((f) => f.key === key)?.label ?? "";

  const p = useMemo(() => split(records, down, across, measure), [records, down, across, measure.of, measure.per]); // eslint-disable-line react-hooks/exhaustive-deps
  const judged = useMemo(() => verdict(p, better), [p, better]);
  /** Fields that aren't shown, but would turn it round. */
  const hidden = useMemo(
    () => (rated ? fields.filter((f) => f.key !== down && f.key !== across).flatMap((f) => (verdict(split(records, down, f.key, measure), better).turns ? [f] : [])) : []),
    [records, fields, down, across, measure.of, measure.per, better, rated], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const canLevel = rated && p.columns.length > 1;
  const even = level && canLevel;
  const setLevel = (to: boolean) => {
    if (levelProp === undefined) setOwnLevel(to);
    onLevelChange?.(to);
  };
  const lay = (nextDown: string, nextAcross: string | null) => {
    setDown(nextDown);
    setAcross(nextAcross);
    onLayoutChange?.({ down: nextDown, across: nextAcross });
  };

  /* ---- every figure slides with the mix, so it is true at each moment on the way ---- */
  const [t = 0] = useGlide([even ? 1 : 0], { still, spring: SLIDE });
  const all = [...p.column.values()].reduce((s, c) => s + c.per, 0);
  const mixOf = (row: string, c: string) => {
    const mine = (p.cell(row, c)?.per ?? 0) / (p.row.get(row)?.per || 1);
    const there = p.columns.filter((k) => p.cell(row, k)?.per).reduce((s, k) => s + p.column.get(k)!.per, 0) || 1;
    const everybody = p.cell(row, c)?.per ? p.column.get(c)!.per / there : 0;
    return mine + (everybody - mine) * t;
  };
  const totalOf = (row: string) => (!rated ? (p.row.get(row)?.of ?? 0) : p.columns.length ? p.columns.reduce((s, c) => s + (rate(p.cell(row, c)) ?? 0) * mixOf(row, c), 0) : (rate(p.row.get(row)) ?? 0));
  const order = rated ? (even ? judged.level : judged.plain) : [...p.rows].sort((a, b) => (p.row.get(b)!.of - p.row.get(a)!.of) * better);
  const seats = useGlideMap(useMemo(() => new Map(order.map((r, i) => [`${down}|${r}`, [i * HIGH]])), [order.join("|"), down]), { still, spring: SLIDE }); // eslint-disable-line react-hooks/exhaustive-deps
  const ahead = (value: (row: string) => number | null) => {
    const known = p.rows.filter((r) => value(r) !== null);
    return known.length > 1 ? known.reduce((a, b) => ((value(b)! - value(a)!) * better > 0 ? b : a)) : undefined;
  };
  const cellOf = (row: string, c: string) => (rated ? rate(p.cell(row, c)) : (p.cell(row, c)?.of ?? null));
  const best = new Map(p.columns.map((c) => [c, ahead((r) => cellOf(r, c))]));
  const top = order[0];

  /* ---- in words ---- */
  const words = (() => {
    if (!records.length || p.rows.length < 2) return null;
    const by = (row: string, value: (row: string) => number, other?: string) => {
      const [mine, theirs] = [written.format(value(row)), other && written.format(value(other))];
      return (
        <>
          <b>{row}</b> {!other ? "is ahead" : mine !== theirs ? `is ahead, ${mine} to ${theirs}` : value(row) === value(other) ? `is level with ${other}, both at ${mine}` : `is only just ahead of ${other}, both at ${mine}`}
        </>
      );
    };
    if (!rated) return <><b>{top}</b> has the most, {written.format(p.row.get(top!)!.of)} of {written.format([...p.row.values()].reduce((s, r) => s + r.of, 0))}.</>;
    const [a, b] = [judged.plain[0]!, judged.level[0]!];
    const own = (r: string) => rate(p.row.get(r)) ?? 0;
    const evenly = (r: string) => levelled(p, r);
    const share = (r: string, c: string) => (p.cell(r, c)?.per ?? 0) / (p.row.get(r)?.per || 1);
    if (p.columns.length && judged.turns) {
      const mean = all ? [...p.column.values()].reduce((s, c) => s + c.of, 0) / all : 0;
      /** What the leader has more of, and how much better than most it goes: the kind that lifts it furthest. */
      const lift = (c: string) => (share(a, c) - share(b, c)) * ((rate(p.column.get(c)) ?? 0) - mean) * better;
      const [easy] = p.columns.filter((c) => share(a, c) > share(b, c) && lift(c) > 0).sort((x, y) => lift(y) - lift(x));
      const everybody = !!easy && p.rows.every((r) => ((rate(p.cell(r, easy)) ?? own(r)) - own(r)) * better >= 0);
      const why = easy && <> {a} just has more “{easy}” {noun}, and those go better{everybody && " for everybody"}.</>;
      return even ? (
        <>
          With the same mix, {by(b, evenly, a)}.{why}
        </>
      ) : (
        <>
          Altogether {by(a, own, b)}. But <b>{b}</b> is ahead {judged.everywhere ? `whatever the ${nameOf(across).toLowerCase()}` : "once they have the same mix"}.{why}
        </>
      );
    }
    return (
      <>
        {by(judged.plain[0]!, own, judged.plain[1])}
        {p.columns.length ? `, and still is with the same mix by ${nameOf(across).toLowerCase()}` : ""}.
        {hidden.length > 0 && (
          <>
            {" "}
            But split it by{" "}
            {hidden.map((f, i) => (
              <span key={f.key}>
                {i > 0 && " or "}
                <button type="button" onClick={() => lay(down, f.key)}>
                  {f.label.toLowerCase()}
                </button>
              </span>
            ))}
            , and it turns round.
          </>
        )}
      </>
    );
  })();

  /* ---- places ---- */
  const tight = w < 480;
  // on a phone the figures are rounded, so that the dot beside them has room; the sentence has them in full
  const brief = useMemo(() => (tight && rated && !measure.format ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }) : written), [tight, rated, measure.format, locale, written]);
  const side = tight ? 66 : 128;
  const last = tight ? 56 : 104;
  const column = p.columns.length ? Math.max(tight ? 48 : 72, (w - side - last) / p.columns.length) : 0;
  const template = `${side}px ${p.columns.length ? `repeat(${p.columns.length}, ${column}px)` : "minmax(0,1fr)"} ${last}px`;
  const wide = p.columns.length ? side + column * p.columns.length + last : w;
  const items = (skip: string | null, none: boolean) => ({ ...(none ? { [NONE]: "Nothing" } : {}), ...Object.fromEntries(fields.filter((f) => f.key !== skip).map((f) => [f.key, f.label])) });

  return (
    <div ref={holds} data-slot="moon-pivot" className={cn("moon-plot moon-pivot min-w-0", className)} {...props}>
      {!hideFields && records.length > 0 && (
        <div className="moon-pivot-fields">
          {([["down", down, across, false], ["across", across ?? NONE, down, true]] as const).map(([which, value, skip, none]) => {
            const choices = items(skip, none);
            return (
              <div key={which}>
                <span id={`${uid}-${which}`}>{which === "down" ? "Down" : "Across"}</span>
                <Select items={choices} value={value} onValueChange={(v) => (which === "down" ? lay(String(v), across) : lay(down, v === NONE ? null : String(v)))}>
                  <SelectTrigger aria-labelledby={`${uid}-${which}`} className="min-w-0" />
                  <SelectContent>
                    {Object.entries(choices).map(([k, text]) => (
                      <SelectItem key={k} value={k}>
                        {text}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
          {rated && (
            <div className="moon-pivot-mix" role="radiogroup" aria-label="Mix" data-off={!canLevel || undefined}>
              {[false, true].map((k) => (
                <label key={String(k)} data-on={level === k || undefined}>
                  <input type="radio" name={uid} checked={level === k} disabled={!canLevel} onChange={() => setLevel(k)} />
                  {k ? "The same mix" : "As it is"}
                </label>
              ))}
            </div>
          )}
        </div>
      )}
      <div ref={frame} dir="ltr" className="moon-pivot-frame" {...(wide > w + 1 && { tabIndex: 0, role: "group", "aria-label": `${label}, scrolls sideways` })}>
        {!records.length && <p className="grid h-24 place-items-center text-sm text-muted-foreground">Nothing to add up yet</p>}
        {w > 0 && records.length > 0 && (
          <div role="table" aria-label={label} className="moon-pivot-table" style={{ width: Math.max(w, wide) }}>
            <div role="rowgroup">
              <div role="row" className="moon-pivot-head" style={{ gridTemplateColumns: template }}>
                <span role="columnheader">{nameOf(down)}</span>
                {p.columns.map((c, k) => (
                  <span key={c} role="columnheader">
                    {canLevel && !tight && <i aria-hidden data-shade={k % 5} />}
                    {c}
                  </span>
                ))}
                {!p.columns.length && <span aria-hidden />}
                <span role="columnheader" data-total="">
                  {tight ? "All" : "Altogether"}
                </span>
              </div>
            </div>
            <div role="rowgroup" className="moon-pivot-body" style={{ height: p.rows.length * HIGH }}>
              {order.map((row, i) => (
                <div key={`${down}|${row}`} role="row" className="moon-pivot-row" style={{ gridTemplateColumns: template, height: HIGH, zIndex: row === top ? 1 : undefined, transform: `translateY(${(seats.get(`${down}|${row}`)?.[0] ?? i * HIGH).toFixed(1)}px)` }}>
                  <span role="rowheader">{row}</span>
                  {p.columns.map((c) => {
                    const v = cellOf(row, c);
                    const lead = best.get(c) === row;
                    return (
                      <span key={c} role="cell" data-best={(rated && lead) || undefined}>
                        <b>
                          {v === null ? "none" : brief.format(v)}
                          {rated && lead && <span className="sr-only">, the best</span>}
                        </b>
                        {rated && v !== null && !tight && (
                          <small>
                            {portion.format(mixOf(row, c))} of {t > 0.5 ? "all" : "its"} {noun}
                          </small>
                        )}
                      </span>
                    );
                  })}
                  {!p.columns.length && <span aria-hidden />}
                  <span role="cell" data-total="" data-best={(rated && row === top) || undefined}>
                    <b>
                      {brief.format(totalOf(row))}
                      {rated && row === top && <span className="sr-only">, the best</span>}
                    </b>
                    {rated && !tight && <small>{plain.format(p.row.get(row)!.per)} {noun}</small>}
                  </span>
                  {canLevel && (
                    <i aria-hidden className="moon-pivot-strip" style={{ left: side, width: column * p.columns.length }}>
                      {p.columns.map((c, k) => (
                        <i key={c} data-shade={k % 5} style={{ width: `${(mixOf(row, c) * 100).toFixed(2)}%` }} />
                      ))}
                    </i>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {words && (
        <p className="moon-pivot-words" aria-live="polite">
          {words}
        </p>
      )}
    </div>
  );
}
