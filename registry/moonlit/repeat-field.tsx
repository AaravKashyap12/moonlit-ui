"use client";

import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { mondayOf, sayDay, toDay, toIso, today, type Day, type Holiday } from "./day-sums";
import { daysOf, readRule, sayRule, toRRule, type RepeatRule } from "./repeat-words";
import { WeekSheet } from "./week-sheet";
import "./moonlit.css";
import "./repeat-field.css";

/*
 * Repeat field: say it, and see the days.
 *
 * "Every second Thursday" is two rules, and half the calendars in the world have quietly picked the wrong one. A rule
 * for the 31st loses five months of the year. One in March falls on Good Friday. All of that is known the moment the
 * rule is typed, so it is said then: what was understood, what else it could have meant, the next five days, and the
 * ones it will miss.
 */

export { readRule, sayRule, toRRule } from "./repeat-words";
export type { RepeatRule } from "./repeat-words";

export type RepeatFieldProps = {
  /** What is typed to begin with. */
  defaultText?: string;
  /** The rule, its days as "2027-01-14", and the rule as calendars write it. */
  onValueChange?: (rule: RepeatRule | null, about: { days: string[]; skipped: string[]; rrule: string }) => void;
  /** The first day it can fall on: "2027-01-14". Today, if left out. */
  start?: string;
  /** Days when nothing happens. */
  holidays?: Holiday[];
  /** Weeks on the sheet. */
  weeks?: number;
  locale?: string;
  label?: string;
  className?: string;
};

const SHOWN = 5;

export function RepeatField({ defaultText = "", onValueChange, start: startIso, holidays = [], weeks = 9, locale = "en-GB", label = "Repeats", className }: RepeatFieldProps) {
  const start = useMemo(() => (startIso ? toDay(startIso) : today()), [startIso]);
  const [text, setText] = useState(defaultText);
  const [state, setState] = useState<{ rule: RepeatRule | null; or?: RepeatRule; skip: Day[] }>(() => ({ rule: null, skip: [], ...(readRule(defaultText, start) ?? {}) }));
  const { rule, or, skip } = state;
  const id = useId();
  const free = useMemo(() => new Map(holidays.map((h) => [toDay(h.date), h.name])), [holidays]);

  const hits = useMemo(() => (rule ? daysOf(rule, start, 60) : []), [rule, start]);
  const falls = new Set(hits.flatMap((h) => (h.day !== undefined ? [h.day] : [])));
  const lost = hits.filter((h) => h.lost !== undefined);
  /** The next five that will happen, with what goes missing between them. */
  const next = useMemo(() => {
    const out: typeof hits = [];
    let n = 0;
    for (const h of hits) {
      if (n >= SHOWN) break;
      if (h.day !== undefined && !skip.includes(h.day)) n++;
      out.push(h);
    }
    return out;
  }, [hits, skip]);

  const put = (to: typeof state) => {
    setState(to);
    const days = to.rule ? daysOf(to.rule, start, 60).flatMap((h) => (h.day !== undefined && !to.skip.includes(h.day) ? [toIso(h.day)] : [])) : [];
    onValueChange?.(to.rule, { days, skipped: to.skip.map(toIso), rrule: to.rule ? toRRule(to.rule) : "" });
  };
  const change = (r: RepeatRule, other?: RepeatRule) => {
    setText(sayRule(r, locale));
    put({ rule: r, or: other, skip: [] });
  };
  const toggle = (d: Day) => put({ ...state, skip: skip.includes(d) ? skip.filter((x) => x !== d) : [...skip, d] });

  const from = mondayOf(start);
  const onHoliday = next.find((h) => h.day !== undefined && free.has(h.day) && !skip.includes(h.day))?.day;
  // which months haven't got one, by name, each once
  const gaps = [...new Set(lost.slice(0, 7).map((h) => sayDay(h.lost!, locale, { month: "long", ...(rule?.unit === "year" ? { year: "numeric" } : {}) })))];
  const missing = rule?.unit === "month" && rule.date !== undefined && rule.date > 28;
  const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);

  return (
    <div role="group" aria-label={label} className={cn("moon-repeat", className)} data-slot="moon-repeat">
      <div className="moon-repeat-panel">
        <input type="text" aria-label={`${label}, in your own words`} aria-describedby={`${id}-said`} placeholder="Every second Thursday" autoComplete="off" spellCheck={false} value={text} onChange={(e) => (setText(e.target.value), put({ rule: null, or: undefined, ...(readRule(e.target.value, start) ?? {}), skip: [] }))} />
        <div className="moon-repeat-said" id={`${id}-said`} role="status">
          {rule ? (
            <>
              <b>{sayRule(rule, locale)}</b>
              {or && (
                <button type="button" className="moon-target" onClick={() => change(or, rule)}>
                  Or {sayRule(or, locale).toLowerCase().replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/g, (w) => w[0].toUpperCase() + w.slice(1))}?
                </button>
              )}
            </>
          ) : (
            <span>{text.trim() ? "Not a rule yet. Try “the last Friday of the month”" : "Say it as you would to somebody"}</span>
          )}
        </div>
        <WeekSheet
          from={from}
          weeks={weeks}
          label="Days it falls on"
          locale={locale}
          heads={{
            on: Array.from({ length: 7 }, (_, i) => rule?.unit === "week" && !!rule.on?.includes(i)),
            onPress: (i) => {
              const was = rule?.unit === "week" ? (rule.on ?? []) : [];
              const on = was.includes(i) ? was.filter((x) => x !== i) : [...was, i].sort((a, b) => a - b);
              if (on.length) change({ every: 1, ...(rule?.unit === "week" ? rule : { time: rule?.time, until: rule?.until }), unit: "week", on, date: undefined, nth: undefined, month: undefined });
              else (setText(""), put({ rule: null, skip: [] }));
            },
          }}
          mark={(d) => {
            const hit = falls.has(d);
            const off = skip.includes(d);
            const name = free.get(d);
            return { off: d < start, pressed: hit ? !off : undefined, says: [name, hit && (off ? "skipped" : "it falls on this day")].filter(Boolean).join(", "), data: { hit: hit ? "" : undefined, skip: hit && off ? "" : undefined, free: name ? "" : undefined } };
          }}
          onUp={(d) => falls.has(d) && toggle(d)}
          onKey={(d) => falls.has(d) && toggle(d)}
        />
      </div>
      <div className="moon-repeat-foot">
        {rule && (
          <ol aria-label="The next five">
            {next.map((h) =>
              h.day === undefined ? (
                <li key={`x${h.lost}`} data-lost title={`Not in ${sayDay(h.lost, locale, { month: "long" })}`}>
                  <s>{sayDay(h.lost, locale, rule.unit === "year" ? { month: "short", year: "numeric" } : { month: "short" })}</s>
                </li>
              ) : (
                <li key={h.day} data-skip={skip.includes(h.day) ? "" : undefined} data-free={free.has(h.day) ? "" : undefined}>
                  {sayDay(h.day, locale, { day: "numeric", month: "short", ...(rule.unit === "year" ? { year: "numeric" } : {}) })}
                </li>
              ),
            )}
          </ol>
        )}
        {rule && gaps.length > 0 && (
          <p>
            <span>
              {missing ? (
                <>
                  No {rule.date === 31 ? "31st" : rule.date === 30 ? "30th" : "29th"} in <b>{list(gaps)}</b>
                </>
              ) : (
                <>
                  It misses <b>{list(gaps.slice(0, 4))}</b>
                  {gaps.length > 4 && " and more"}
                </>
              )}
            </span>
            {missing && (
              <button type="button" className="moon-target" onClick={() => change({ ...rule, date: -1 })}>
                Use the last day
              </button>
            )}
            {rule.nth?.week === 5 && (
              <button type="button" className="moon-target" onClick={() => change({ ...rule, nth: { ...rule.nth!, week: -1 } })}>
                Use the last one
              </button>
            )}
          </p>
        )}
        {onHoliday !== undefined && (
          <p>
            <span>
              {sayDay(onHoliday, locale)} is <b>{free.get(onHoliday)}</b>
            </span>
            <button type="button" className="moon-target" onClick={() => toggle(onHoliday)}>
              Skip it
            </button>
          </p>
        )}
        {onHoliday === undefined && !(rule && gaps.length) && (
          <p>
            <span>{!rule ? "Or press the days of the week" : skip.length ? `${skip.length} skipped. Press a day to put it back` : "Press a day to skip it"}</span>
          </p>
        )}
      </div>
    </div>
  );
}
