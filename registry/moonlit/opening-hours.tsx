"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { weekdayName } from "./day-sums";
import "./moonlit.css";
import "./opening-hours.css";

/*
 * Opening hours, as the shutters of a shop.
 *
 * There is a window for each day, and the day runs down the glass from morning to night. What is shut has its shutter
 * down, with a slat for every half an hour, so the light between two shutters is when it's open. Pull a shutter and
 * those are the hours, and they're written over the windows as they'd be on the door.
 *
 * A shop that is open nine to five is open when everybody else is at work. Whoever sets the hours is in the shop, and
 * is the last to know. So three people who might come are under the windows, with a number each, and their numbers are
 * on the windows at the hour when each of them is free: filled in if they'd find it open, and only a ring if they
 * wouldn't. If somebody can never come it says so, and what would let them.
 */

/** For each day from Monday, when it opens and closes: [["09:00", "17:30"]]. An empty day is closed. */
export type Hours = [string, string][][];
export type Visitor = {
  name: string;
  /** When they are free, for each day from Monday, in the same form. */
  free: Hours;
};
export type OpeningHoursProps = {
  value?: Hours;
  defaultValue?: Hours;
  onValueChange?: (value: Hours) => void;
  visitors?: Visitor[];
  /** On the sign: the name of the place. */
  name?: string;
  /** The hours drawn, 0 to 24. */
  from?: number;
  to?: number;
  locale?: string;
  label?: string;
  className?: string;
};

type Bar = [number, number];
/** Two shutters nearer to each other than this have no room between them for their times. */
const CLOSE = 165;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** As it would be on the door: "9", "5.30", "noon". */
const painted = (m: number) => (m === 720 ? "noon" : m === 1440 || m === 0 ? "midnight" : `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `.${String(m % 60).padStart(2, "0")}` : ""}`);
const week = (weekday: [string, string][], sat: [string, string][], sun = sat): Hours => [...Array.from({ length: 5 }, () => weekday), sat, sun];
const ALL: [string, string][] = [["00:00", "24:00"]];
export const VISITORS: Visitor[] = [
  { name: "At work nine to six", free: week([["00:00", "08:30"], ["18:30", "24:00"]], ALL) },
  { name: "Home when school is out", free: week([["09:15", "14:45"]], []) },
  { name: "In a lunch hour", free: week([["12:30", "13:30"]], []) },
];
const tidy = (bars: Bar[]): Bar[] =>
  [...bars]
    .filter(([a, b]) => b - a >= 15)
    .sort((a, b) => a[0] - b[0])
    .reduce<Bar[]>((out, [a, b]) => {
      const last = out.at(-1);
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else out.push([a, b]);
      return out;
    }, []);

/** How much of it somebody could use, day by day, in minutes. */
export function couldCome(hours: Hours, v: Visitor) {
  return hours.map((day, i) => day.reduce((n, [a, b]) => n + (v.free[i] ?? []).reduce((k, [c, d]) => k + Math.max(0, Math.min(mins(b), mins(d)) - Math.max(mins(a), mins(c))), 0), 0));
}

/** The sign: days that keep the same hours stand together. */
export function signFor(hours: Hours, locale = "en-GB") {
  const out: { days: string; says: string }[] = [];
  const say = (d: [string, string][]) => (d.length ? d.map(([a, b]) => `${painted(mins(a))} to ${painted(mins(b))}`).join(", ") : "Closed");
  for (let i = 0; i < 7; ) {
    let j = i;
    while (j < 6 && say(hours[j + 1]) === say(hours[i])) j++;
    const n = (k: number) => weekdayName(k, locale, "short");
    out.push({ days: j === i ? n(i) : j === i + 1 ? `${n(i)} and ${n(j)}` : `${n(i)} to ${n(j)}`, says: say(hours[i]) });
    i = j + 1;
  }
  return out;
}

/** When somebody would be there on a day, and whether they'd get in: in the middle of what they could use, or if that's nothing, as near to it as they can. */
function calls(free: [string, string][], open: Bar[], lo: number, hi: number): { at: number; gets: boolean } | null {
  const mine = free.map(([a, b]) => [Math.max(lo, mins(a)), Math.min(hi, mins(b))] as Bar).filter(([a, b]) => b - a >= 15);
  if (!mine.length) return null;
  const both = mine.flatMap(([a, b]) => open.map(([c, d]) => [Math.max(a, c), Math.min(b, d)] as Bar)).filter(([a, b]) => b - a >= 15);
  if (both.length) {
    const [a, b] = both.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x));
    return { at: (a + b) / 2, gets: true };
  }
  if (!open.length) {
    const [a, b] = mine.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x));
    return { at: Math.min(b - 30, Math.max(a + 30, 780)), gets: false };
  }
  // once it has been open that day, sooner than before it is. In a short while they're there in the middle of it, and in a long one at the end that is nearest
  const late = mine.find(([a]) => a >= open[0]![0]);
  const [a, b] = late ?? mine[0]!;
  return { at: b - a <= 180 ? (a + b) / 2 : late ? a + 45 : b - 45, gets: false };
}
/** What is down: before it opens, between two times, and after it shuts. */
const shutters = (open: Bar[], lo: number, hi: number): Bar[] => (open.length ? [[lo, open[0]![0]], ...open.slice(1).map(([a], i) => [open[i]![1], a] as Bar), [open.at(-1)![1], hi]] : [[lo, hi], [hi, hi]]);

const WEEK: Hours = week([["09:00", "17:30"]], [["10:00", "16:00"]], []);
type Hold = { kind: "draw"; day: number; at: number; before: Bar[][] } | { kind: "start" | "end" | "move"; day: number; bar: Bar; rest: Bar[]; at: number };

export function OpeningHours({ value: valueProp, defaultValue = WEEK, onValueChange, visitors = VISITORS, name = "Open", from = 6, to = 24, locale = "en-GB", label = "Opening hours", className }: OpeningHoursProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const bars = useMemo(() => value.map((d) => d.map(([a, b]) => [mins(a), mins(b)] as Bar)), [value]);
  const now = useRef(bars);
  now.current = bars;
  const grid = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const [held, setHeld] = useState(false);
  /** What a day had before it was closed, to be given back. */
  const kept = useRef<Record<number, Bar[]>>({});
  const [lo, hi] = [from * 60, to * 60];

  const give = (next: Bar[][]) => {
    const out = next.map((d) => tidy(d.map((b) => [...b] as Bar)).map(([a, b]) => [clock(a), clock(b)] as [string, string]));
    now.current = next;
    if (valueProp === undefined) setOwn(out);
    onValueChange?.(out);
  };
  const put = (day: number, list: Bar[]) => give(now.current.map((d, i) => (i === day ? list : d)));
  const place = (e: React.PointerEvent) => {
    const r = grid.current!.getBoundingClientRect();
    const m = lo + Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * (hi - lo);
    return { m, day: Math.min(6, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 7))) };
  };
  const snap = (m: number, by = 15) => Math.round(m / by) * by;
  const pct = (m: number) => `${(((Math.min(hi, Math.max(lo, m)) - lo) / (hi - lo)) * 100).toFixed(3)}%`;

  const sign = signFor(value, locale);
  // a week that says more is written smaller, and the windows under it stay where they are
  const words = useRef<HTMLDListElement>(null);
  const says = sign.map((l) => l.days + l.says).join();
  useLayoutEffect(() => {
    const el = words.current;
    if (!el) return;
    const fit = () => {
      for (let size = 13; size >= 8; size -= 0.5) {
        el.style.fontSize = `${size}px`;
        el.style.lineHeight = `${(size * 1.38).toFixed(1)}px`;
        if (el.offsetHeight <= 38) break;
      }
    };
    fit();
    const eye = new ResizeObserver(fit);
    eye.observe(el.parentElement!);
    return () => eye.disconnect();
  }, [says]);
  const people = visitors.map((v) => {
    const days = couldCome(value, v);
    const sum = days.reduce((a, b) => a + b, 0);
    const on = days.flatMap((n, i) => (n ? [i] : []));
    const h = Math.round((sum / 60) * 2) / 2;
    return { v, sum, says: !sum ? "can never come" : `${h} h${on.length === 1 ? `, only on ${weekdayName(on[0], locale)}` : on.length === 2 ? `, on ${weekdayName(on[0], locale, "short")} and ${weekdayName(on[1], locale, "short")}` : " a week"}` };
  });
  // the least that would let in the first who can't come: an hour and a half later on one evening
  const shut = people.find((p) => !p.sum);
  const offer = useMemo(() => {
    if (!shut) return null;
    for (const day of [3, 4, 2, 1, 0, 5, 6]) {
      const last = now.current[day].at(-1);
      const gap = (shut.v.free[day] ?? []).map(([a, b]) => [mins(a), mins(b)]).find(([a, b]) => last && a >= last[1] && b - a >= 60);
      if (last && gap && gap[0] + 90 <= hi) return { day, until: gap[0] + 90 };
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shut?.v, bars, hi]);

  const nudge = (day: number, i: number, end: 0 | 1, by: number) => {
    const list = now.current[day].map((b) => [...b] as Bar);
    list[i][end] = Math.min(hi, Math.max(lo, list[i][end] + by));
    if (list[i][1] - list[i][0] >= 15) put(day, list);
  };

  return (
    <div role="group" aria-label={label} className={cn("moon-opening", className)} data-slot="moon-opening">
      <div className="moon-opening-street">
        <div>
          <div aria-hidden className="moon-opening-sign">
            <b>{name}</b>
            <dl ref={words}>
              {sign.map((l) => (
                <div key={l.days} data-closed={l.says === "Closed" ? "" : undefined}>
                  <dt>{l.days}</dt>
                  <dd>{l.says}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="moon-opening-week" dir="ltr">
            <div className="moon-opening-hours" aria-hidden>
              {Array.from({ length: Math.ceil((to - from) / 3) - 1 }, (_, i) => from + (i + 1) * 3).map((h) => (
                <span key={h} style={{ top: pct(h * 60) }}>
                  {h}
                </span>
              ))}
            </div>
            <div
              className="moon-opening-grid"
              data-held={held ? "" : undefined}
              style={{ "--slats": (to - from) * 2 } as React.CSSProperties}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                const { m, day } = place(e);
                const el = (e.target as HTMLElement).closest<HTMLElement>("[data-bar]");
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld(true);
                if (!el) {
                  hold.current = { kind: "draw", day, at: snap(m, 30), before: now.current };
                  return;
                }
                const [d, i] = el.dataset.bar!.split(":").map(Number);
                const bar = [...now.current[d][i]] as Bar;
                // by the edge of a shutter, or by what's between two
                const end = (e.target as HTMLElement).closest<HTMLElement>("[data-end]")?.dataset.end;
                hold.current = { kind: end === "0" ? "start" : end === "1" ? "end" : "move", day: d, bar, rest: now.current[d].filter((_, j) => j !== i), at: m };
              }}
              onPointerMove={(e) => {
                const h = hold.current;
                if (!h) return;
                const { m, day } = place(e);
                if (h.kind === "draw") {
                  // drawn across several days, they all get it
                  const [a, b] = [Math.min(h.at, snap(m, 30)), Math.max(h.at, snap(m, 30))];
                  const [p, q] = [Math.min(h.day, day), Math.max(h.day, day)];
                  if (b - a < 30) return give(h.before);
                  return give(h.before.map((d, i) => (i < p || i > q ? d : tidy([...d.map((x) => [...x] as Bar), [a, b]]))));
                }
                const by = snap(m - h.at);
                const [a, b] = h.bar;
                const long = b - a;
                const next: Bar = h.kind === "start" ? [Math.min(b, Math.max(lo, a + by)), b] : h.kind === "end" ? [a, Math.max(a, Math.min(hi, b + by))] : [Math.min(hi - long, Math.max(lo, a + by)), Math.min(hi, Math.max(lo + long, b + by))];
                put(h.day, tidy([...h.rest.map((x) => [...x] as Bar), next]));
              }}
              onPointerUp={() => ((hold.current = null), setHeld(false))}
              onPointerCancel={() => ((hold.current = null), setHeld(false))}
            >
              <div ref={grid} className="moon-opening-track">
                {bars.map((d, day) => (
                  <div key={day} className="moon-opening-lane">
                    {shutters(d, lo, hi).map(([a, b], i, all) => (
                      <b key={i === all.length - 1 ? "last" : i} aria-hidden data-down={i ? "up" : "down"} style={{ top: pct(a), height: `calc(${pct(b)} - ${pct(a)})` }} />
                    ))}
                    {visitors.map((v, who) => {
                      // where a time is written on the glass, nobody stands in front of it
                      const glass = d.map(([a, b], i) => [a + (i && a - d[i - 1]![1] < CLOSE ? 70 : 0), b - (d[i + 1] && d[i + 1]![0] - b < CLOSE ? 70 : 0)] as Bar);
                      const call = calls(v.free[day] ?? [], glass.every(([a, b]) => b - a > 60) ? glass : d, lo, hi);
                      return (
                        call && (
                          <span key={v.name} aria-hidden className="moon-opening-caller" data-out={call.gets ? undefined : ""} style={{ top: pct(call.at), left: `calc(10px + (100% - 20px) * ${(who % 3) / 2})` }}>
                            {who + 1}
                          </span>
                        )
                      );
                    })}
                    {d.map(([a, b], i) => (
                      <span key={i} data-bar={`${day}:${i}`} style={{ top: pct(a), height: `calc(${pct(b)} - ${pct(a)})` }}>
                        {([a, b] as const).map((m, end) => (
                          <i
                            key={end}
                            role="slider"
                            tabIndex={0}
                            data-end={end}
                            // two shutters that nearly meet have no room for their times, which go on the glass instead
                            data-in={(end ? (d[i + 1]?.[0] ?? Infinity) - m : m - (d[i - 1]?.[1] ?? -Infinity)) < CLOSE ? "" : undefined}
                            aria-orientation="vertical"
                            aria-label={`${weekdayName(day, locale)} ${end ? "closes" : "opens"}${d.length > 1 ? `, ${i ? "second" : "first"} time` : ""}`}
                            aria-valuemin={lo}
                            aria-valuemax={hi}
                            aria-valuenow={m}
                            aria-valuetext={clock(m)}
                            onKeyDown={(e) => {
                              // down the glass is later
                              const by = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: -15, ArrowDown: 15, PageUp: -60, PageDown: 60 }[e.key];
                              if (by) (e.preventDefault(), nudge(day, i, end as 0 | 1, e.shiftKey ? by * 4 : by));
                              if (e.key === "Delete" || e.key === "Backspace") {
                                e.preventDefault();
                                kept.current[day] = d;
                                // on to the day itself, where Enter brings the hours back
                                e.currentTarget.closest(".moon-opening-week")?.querySelectorAll<HTMLElement>(".moon-opening-days button")[day]?.focus();
                                put(day, d.filter((_, j) => j !== i));
                              }
                            }}
                          >
                            <em aria-hidden>{clock(m)}</em>
                          </i>
                        ))}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="moon-opening-days">
              {bars.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={d.length > 0}
                  onClick={() => {
                    if (d.length) kept.current[i] = d;
                    put(i, d.length ? [] : (kept.current[i] ?? now.current.find((x) => x.length) ?? [[540, 1020]]));
                  }}
                >
                  <span aria-hidden>{weekdayName(i, locale, "short")}</span>
                  <span className="sr-only">
                    {weekdayName(i, locale)}, {d.length ? "open" : "closed"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <ul aria-label="Who could come" role="list">
          {people.map((p, i) => (
            <li key={p.v.name} data-never={p.sum ? undefined : ""}>
              <span aria-hidden className="moon-opening-who" data-out={p.sum ? undefined : ""}>
                {i + 1}
              </span>
              <div>
                <b>{p.v.name}</b>
                <span>{p.says}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="moon-opening-foot">
        <p role="status">
          {shut ? (
            offer ? (
              <>
                {weekdayName(offer.day, locale)} until <b>{clock(offer.until)}</b> would let in those {shut.v.name[0].toLowerCase() + shut.v.name.slice(1)}
              </>
            ) : (
              "Draw across the days to open them"
            )
          ) : (
            "Everybody can come at some time"
          )}
        </p>
        {offer && (
          <button
            type="button"
            className="moon-target"
            onClick={() => {
              const list = now.current[offer.day].map((b) => [...b] as Bar);
              list.at(-1)![1] = offer.until;
              put(offer.day, list);
            }}
          >
            Stay open
          </button>
        )}
      </div>
    </div>
  );
}
