"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { mondayOf, sayDay, toDay, toIso, today, weekdayOf, type Day, type Holiday } from "./day-sums";
import { WeekSheet } from "./week-sheet";
import "./moonlit.css";
import "./leave-range.css";

/*
 * Date range that says what it costs.
 *
 * Ten days away can cost ten days of leave or four. It depends on what is in between, and every date picker makes you
 * count that on your fingers. So the days that cost are solid and the ones you had off anyway are pale, and if the
 * days next to it are free as well, it says so: two more days, for nothing.
 */

export type DateRange = { /** "2027-03-26" */ from: string; to: string };
export type LeaveRangeProps = {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (value: DateRange, about: { days: number; cost: number }) => void;
  /** Days of leave that are left. */
  leave?: number;
  holidays?: Holiday[];
  /** Days that are worked. 0 is Monday. */
  workdays?: number[];
  /** The first day that can be chosen. Today, if left out. */
  start?: string;
  weeks?: number;
  locale?: string;
  label?: string;
  className?: string;
};

type Span = { a: Day; b: Day };
const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
const WEEKDAYS = [0, 1, 2, 3, 4];

/** What a range costs, and the days next to it worth having. */
export function weighRange(range: DateRange, holidays: Holiday[] = [], workdays = WEEKDAYS, start = "1970-01-01") {
  const free = new Set(holidays.map((h) => toDay(h.date)));
  const costs = (d: Day) => workdays.includes(weekdayOf(d)) && !free.has(d);
  const count = (a: Day, b: Day) => {
    let n = 0;
    for (let d = a; d <= b; d++) if (costs(d)) n++;
    return n;
  };
  const [a, b, first] = [toDay(range.from), toDay(range.to), toDay(start)];
  const cost = count(a, b);
  // up to five days on either side: the most away for no more leave, and then for one day more
  let best = null as { from: Day; to: Day; more: number; cost: number } | null;
  for (const spend of [0, 1]) {
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 6; j++) {
        if (a - i < first || i + j === 0) continue;
        const extra = count(a - i, a - 1) + count(b + 1, b + j);
        if (extra === spend && i + j > (best?.more ?? (spend ? 2 : 0))) best = { from: a - i, to: b + j, more: i + j, cost: spend };
      }
    if (best) break;
  }
  return { days: b - a + 1, cost, better: best && { from: toIso(best.from), to: toIso(best.to), more: best.more, cost: best.cost } };
}

export function LeaveRange({ value: valueProp, defaultValue = null, onValueChange, leave, holidays = [], workdays = WEEKDAYS, start: startIso, weeks = 8, locale = "en-GB", label = "Days away", className }: LeaveRangeProps) {
  const start = useMemo(() => (startIso ? toDay(startIso) : today()), [startIso]);
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp === undefined ? own : valueProp;
  const [anchor, setAnchor] = useState<Day | null>(null);
  const [drag, setDrag] = useState<Span | null>(null);
  /** Where the hand came down. Kept apart from what is drawn, which may be a step behind a quick one. */
  const draw = useRef<{ from: Day; moved: boolean } | null>(null);
  const [hover, setHover] = useState<Day | null>(null);
  const [page, setPage] = useState(() => mondayOf(value ? Math.max(start, toDay(value.from) - 10) : start));
  const free = useMemo(() => new Map(holidays.map((h) => [toDay(h.date), h.name])), [holidays]);

  const span: Span | null = drag ?? (anchor !== null && hover !== null ? { a: Math.min(anchor, hover), b: Math.max(anchor, hover) } : anchor !== null ? { a: anchor, b: anchor } : value ? { a: toDay(value.from), b: toDay(value.to) } : null);
  const costs = (d: Day) => workdays.includes(weekdayOf(d)) && !free.has(d);
  const now = span && weighRange({ from: toIso(span.a), to: toIso(span.b) }, holidays, workdays, toIso(start));
  const settled = anchor === null && !drag;
  const hint = settled && value && now?.better;
  const offer = hint ? { a: toDay(hint.from), b: toDay(hint.to) } : null;

  const give = (s: Span) => {
    const v = { from: toIso(s.a), to: toIso(s.b) };
    setAnchor(null);
    setDrag(null);
    if (valueProp === undefined) setOwn(v);
    const w = weighRange(v, holidays, workdays);
    onValueChange?.(v, { days: w.days, cost: w.cost });
  };
  const spanOf = (from: Day, d: Day): Span => ({ a: Math.min(from, Math.max(start, d)), b: Math.max(from, d) });
  /** One press begins it and the next ends it; or it is drawn in one go. */
  const press = (d: Day) => {
    if (anchor === null) return setAnchor(d);
    give({ a: Math.min(anchor, d), b: Math.max(anchor, d) });
  };
  const left = leave === undefined || !now ? null : leave - now.cost;
  const say = (d: Day) => sayDay(d, locale, { weekday: "short", day: "numeric", month: "long" });

  return (
    <div role="group" aria-label={label} className={cn("moon-leave", className)} data-slot="moon-leave">
      <div className="moon-leave-panel">
        <div className="moon-leave-top">
          <p aria-live="polite">
            {now && span ? (
              <>
                <b>{days(now.days)} away</b>
                <span>{now.cost ? `for ${now.cost} of your leave` : "and none of your leave"}</span>
              </>
            ) : (
              <>
                <b>{label}</b>
                <span>Press the first day, then the last</span>
              </>
            )}
          </p>
          {left !== null && (
            <span className="moon-leave-left" data-over={left < 0 ? "" : undefined}>
              {left < 0 ? `${-left} too many` : `${left} left`}
            </span>
          )}
        </div>
        <WeekSheet
          from={page}
          weeks={weeks}
          label={`${label}: ${span ? `${say(span.a)} to ${say(span.b)}` : "none chosen"}`}
          locale={locale}
          mark={(d) => {
            const inside = !!span && d >= span.a && d <= span.b;
            const extra = !inside && !!offer && d >= offer.a && d <= offer.b;
            const name = free.get(d);
            const c = costs(d);
            return {
              off: d < start,
              pressed: inside || undefined,
              says: [name, inside && (c ? "a day of leave" : "free anyway")].filter(Boolean).join(", "),
              data: { in: inside ? (c ? "cost" : "free") : undefined, first: span?.a === d ? "" : undefined, last: span?.b === d ? "" : undefined, extra: extra ? "" : undefined, rest: c ? undefined : "", name: name ? "" : undefined },
            };
          }}
          onHover={(d) => anchor !== null && setHover(d === null ? null : Math.max(start, d))}
          onDown={(d) => {
            if (anchor !== null) return;
            draw.current = { from: d, moved: false };
            setDrag({ a: d, b: d });
          }}
          onOver={(d) => {
            const w = draw.current;
            if (!w) return setHover(Math.max(start, d));
            w.moved = true;
            setDrag(spanOf(w.from, d));
          }}
          onUp={(d) => {
            const w = draw.current;
            draw.current = null;
            if (w?.moved) return give(spanOf(w.from, d));
            setDrag(null);
            press(d);
          }}
          onKey={press}
        />
        <div className="moon-leave-turn">
          <button type="button" className="moon-target" aria-label="Four weeks earlier" disabled={page <= mondayOf(start)} onClick={() => setPage(Math.max(mondayOf(start), page - 28))}>
            <ChevronUp aria-hidden />
          </button>
          <button type="button" className="moon-target" aria-label="Four weeks later" onClick={() => setPage(page + 28)}>
            <ChevronDown aria-hidden />
          </button>
        </div>
      </div>
      <div className="moon-leave-foot">
        <p role="status">
          {hint ? (
            <>
              <b>{days(hint.more)} more</b> {hint.cost ? "for one more of leave" : hint.more > 1 ? "cost you nothing" : "costs you nothing"}
              <span>
                {say(toDay(hint.from))} to {say(toDay(hint.to))}
              </span>
            </>
          ) : value && settled ? (
            <>
              <b>{say(toDay(value.from))}</b>
              <span>to {say(toDay(value.to))}</span>
            </>
          ) : anchor !== null ? (
            <>
              From <b>{say(span!.a)}</b>
              <span>Now the last day</span>
            </>
          ) : (
            <>
              Solid days cost leave
              <span>Pale ones you have off anyway</span>
            </>
          )}
        </p>
        {offer && (
          <button type="button" className="moon-target" onClick={() => give(offer)}>
            {hint && hint.cost ? "Take them" : "Add them"}
          </button>
        )}
      </div>
    </div>
  );
}
