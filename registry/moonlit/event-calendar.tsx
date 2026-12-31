"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./event-calendar.css";

/*
 * Event calendar that answers when else.
 *
 * Moving something in a calendar is easy. Knowing where to is not: you try a day, find that
 * somebody is away, and try another. So the days do the answering. Pick an event up, and each
 * one says whether it suits everybody in it, or who it doesn't suit. Rest on a day and it says
 * why. You can still put it anywhere; it is your calendar.
 *
 * An event that has somebody missing where it stands is marked before anybody asks, with the
 * nearest day that would do. Weeks grow to hold what is in them, so nothing is ever hidden
 * behind three more. Dates are plain days, with no time zone to go wrong.
 */

export type CalendarPerson = { id: string; name: string };
export type CalendarEvent = {
  id: string;
  title: string;
  /** The first day, as "2027-01-12". */
  start: string;
  /** The last day, if it is more than one. */
  end?: string;
  /** "14:00", if it has a time. Two events only clash at the same time, or if one of them has none. */
  time?: string;
  /** The ids of who has to be there. */
  who?: string[];
  /** It can't be moved. */
  fixed?: boolean;
};
export type CalendarAway = { who: string; from: string; to?: string; why?: string };

export type EventCalendarProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Names the calendar for assistive technology. */
  label: string;
  events?: CalendarEvent[];
  defaultEvents?: CalendarEvent[];
  onEventsChange?: (events: CalendarEvent[]) => void;
  people?: CalendarPerson[];
  /** Who can't come, and when. */
  away?: CalendarAway[];
  /** "2027-01". Controlled. */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** Marks today, and offers nothing before it. The real today if left out. */
  today?: string;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Days of the week that are never offered, such as [0, 6] for a weekend. */
  closed?: number[];
  locale?: string;
};

const MS = 86_400_000;
const num = (iso: string) => Math.round(Date.parse(`${iso}T00:00Z`) / MS);
const iso = (day: number) => new Date(day * MS).toISOString().slice(0, 10);
const HEAD = 28;
const BAR = 22;
const THIN = 7;
const MOVE = { type: "spring", stiffness: 200, damping: 27 } as const;
const REST = 230;
/** Where the one in the hand lies, from the tip of the pointer. It stays inside the month, so that its name is never cut. */
const LABEL = [8, 10] as const;
const list = (all: string[]) => (all.length < 2 ? (all[0] ?? "") : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`);
const firstName = (name: string) => name.trim().split(/\s+/)[0]!;

/** A date without the comma some browsers put after the day of the week. */
const plain = (f: Intl.DateTimeFormat) => ({ format: (d: Date | number) => f.format(d).replace(",", "") });

/**
 * A month of events. Pick one up, by hand, by touch or by keyboard, and each day says whether it would do.
 */
export function EventCalendar({
  label,
  events: eventsProp,
  defaultEvents,
  onEventsChange,
  people = [],
  away = [],
  month: monthProp,
  defaultMonth,
  onMonthChange,
  today: todayProp,
  weekStartsOn = 1,
  closed,
  locale = "en-GB",
  className,
  ...props
}: EventCalendarProps) {
  const still = useStill();
  const [own, setOwn] = useState<CalendarEvent[]>(defaultEvents ?? []);
  const events = eventsProp ?? own;
  // the real day is only known in the browser, so the server and the first render agree on nothing
  const [realToday, setRealToday] = useState<string | null>(null);
  useEffect(() => {
    const now = new Date();
    setRealToday(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
  }, []);
  const today = todayProp ?? realToday;
  const now = today ? num(today) : null;
  const [ownMonth, setOwnMonth] = useState(defaultMonth ?? todayProp?.slice(0, 7) ?? defaultEvents?.[0]?.start.slice(0, 7) ?? events[0]?.start.slice(0, 7) ?? "2027-01");
  const month = monthProp ?? ownMonth;
  const showMonth = (to: string) => {
    if (monthProp === undefined) setOwnMonth(to);
    if (to !== month) onMonthChange?.(to);
  };
  const step = (by: number) => {
    const [y, m] = month.split("-").map(Number) as [number, number];
    showMonth(new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7));
  };

  const words = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }),
      // the same English is "Tue 12 Jan" in one browser and "Tue, 12 Jan" in another; a server may write one and the page the other
      day: plain(new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })),
      whole: plain(new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })),
      week: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
    }),
    [locale],
  );
  const shut = (closed ?? []).join();
  /** Whether something could be put on a day at all. */
  const open = useCallback((d: number) => (now === null || d >= now) && !shut.split(",").includes(String(new Date(d * MS).getUTCDay())), [now, shut]);
  const nameOf = useCallback((id: string) => people.find((p) => p.id === id)?.name ?? id, [people]);
  const spanOf = (e: CalendarEvent) => [num(e.start), e.end ? Math.max(num(e.start), num(e.end)) : num(e.start)] as const;

  /* ---- who a day doesn't suit, and why ---- */
  const against = useCallback(
    (e: CalendarEvent, start: number) => {
      const [a, b] = spanOf(e);
      const last = start + b - a;
      const out: { who: string; why: string }[] = [];
      for (const who of e.who ?? []) {
        const gone = away.find((x) => x.who === who && num(x.from) <= last && num(x.to ?? x.from) >= start);
        if (gone) {
          out.push({ who, why: gone.why ?? "is away" });
          continue;
        }
        const other = events.find((o) => {
          if (o.id === e.id || !o.who?.includes(who)) return false;
          const [c, d] = spanOf(o);
          return c <= last && d >= start && (!o.time || !e.time || o.time === e.time);
        });
        if (other) out.push({ who, why: `has ${other.title}` });
      }
      return out;
    },
    [events, away],
  );
  const reasons = (all: { who: string; why: string }[]) => list(all.map((r) => `${firstName(nameOf(r.who))} ${r.why}`));
  /** The nearest day, from today on, that would do. */
  const nearest = useCallback(
    (e: CalendarEvent) => {
      const at = num(e.start);
      for (let d = 1; d < 92; d++) for (const day of [at + d, at - d]) if (open(day) && !against(e, day).length) return day;
      return null;
    },
    [against, open],
  );

  /* ---- the month ---- */
  const [gridRef, w] = useWidth<HTMLDivElement>();
  const small = w > 0 && w < 520;
  const { first, weeks, from, to } = useMemo(() => {
    const [y, m] = month.split("-").map(Number) as [number, number];
    const from = Date.UTC(y, m - 1, 1) / MS;
    const to = Date.UTC(y, m, 0) / MS;
    const lead = (((new Date(from * MS).getUTCDay() - weekStartsOn) % 7) + 7) % 7;
    const first = from - lead;
    return { first, weeks: Math.ceil((to - first + 1) / 7), from, to };
  }, [month, weekStartsOn]);
  /** Each event in each week it touches, on the first line that is free. */
  const { bars, lines } = useMemo(() => {
    const sorted = [...events].sort((a, b) => num(a.start) - num(b.start) || spanOf(b)[1] - spanOf(b)[0] - (spanOf(a)[1] - spanOf(a)[0]) || (a.time ?? "").localeCompare(b.time ?? ""));
    const bars: { e: CalendarEvent; key: string; week: number; a: number; b: number; line: number; starts: boolean; ends: boolean }[] = [];
    const lines: number[] = [];
    for (let week = 0; week < weeks; week++) {
      const taken: number[] = [];
      const [ws, we] = [first + week * 7, first + week * 7 + 6];
      for (const e of sorted) {
        const [s, t] = spanOf(e);
        if (t < ws || s > we) continue;
        const [a, b] = [Math.max(s, ws) - ws, Math.min(t, we) - ws];
        let line = 0;
        while ((taken[line] ?? -1) >= a) line++;
        taken[line] = b;
        bars.push({ e, key: `${e.id}.${week - Math.max(0, Math.floor((s - first) / 7))}`, week, a, b, line, starts: s >= ws, ends: t <= we });
      }
      lines.push(taken.length);
    }
    return { bars, lines };
  }, [events, first, weeks]);
  const bar = small ? THIN : BAR;
  const tall = lines.map((n) => HEAD + Math.max(small ? 2 : 2, n) * bar + (small ? 7 : 9));
  const top = (week: number) => tall.slice(0, week).reduce((a, b) => a + b, 0);
  const col = w / 7;
  const spots = useMemo(() => new Map(bars.map((b) => [b.key, [b.a * col + 3, top(b.week) + HEAD + b.line * bar, (b.b - b.a + 1) * col - 6, bar - 3]])), [bars, col, bar]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastShape = useRef(`${w}|${month}`);
  const turned = lastShape.current !== `${w}|${month}`;
  lastShape.current = `${w}|${month}`;
  /** Where the hand let go of one, and which it was, until it lies still. */
  const [thrown, setThrown] = useState<((to: number[], key: string) => number[] | undefined) | undefined>();
  const [landing, setLanding] = useState<string | null>(null);
  const live = useGlideMap(spots, { still: still || turned, spring: MOVE, thrown });

  /* ---- an event that has been picked up ---- */
  const [picked, setPicked] = useState<{ id: string; day: number; via: "hand" | "press"; grip: number; x: number; y: number } | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: CalendarEvent } | null>(null);
  const held = picked ? events.find((e) => e.id === picked.id) : undefined;
  const answers = useMemo(() => {
    const out = new Map<number, { who: string; why: string }[]>();
    if (held) for (let d = first; d < first + weeks * 7; d++) out.set(d, against(held, d));
    return out;
  }, [held, against, first, weeks]);
  const pick = (e: CalendarEvent, via: "hand" | "press", grip = 0, x = 0, y = 0) => {
    if (e.fixed) return;
    setSaid(null);
    setPicked({ id: e.id, day: num(e.start), via, grip, x, y });
  };
  const days = useRef(new Map<number, HTMLButtonElement>());
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const back = useRef<string | null>(null);
  const put = (e: CalendarEvent, day: number, from?: CalendarEvent) => {
    const [a, b] = spanOf(e);
    setPicked(null);
    back.current = e.id;
    if (day === a) return;
    const next = events.map((o) => (o.id === e.id ? { ...o, start: iso(day), ...(o.end ? { end: iso(day + b - a) } : {}) } : o));
    const no = against(e, day);
    if (eventsProp === undefined) setOwn(next);
    onEventsChange?.(next);
    if (iso(day).slice(0, 7) !== month && day > to) showMonth(iso(day).slice(0, 7));
    setSaid(from ? { text: `${e.title} is back on ${words.day.format(day * MS)}.` } : { text: `${e.title} is now ${words.day.format(day * MS)}${no.length ? `, though ${reasons(no)}` : ""}.`, undo: { ...e } });
  };
  const letGo = () => {
    if (held) back.current = held.id;
    setPicked(null);
  };
  const carried = useRef<HTMLSpanElement>(null);
  /** It comes down from the hand: from where it was let go, at the size it had there. What runs on into the next week grows out of its edge. */
  const land = (e: CalendarEvent) => {
    const el = carried.current;
    if (still || !picked || !el) return;
    // a whole pixel over: the width it is given back is rounded down, and its name would be cut for a moment
    const at = [Math.min(picked.x + LABEL[0], w - el.offsetWidth - 4), Math.min(picked.y + LABEL[1], top(weeks) - el.offsetHeight - 4), el.offsetWidth + 1, el.offsetHeight];
    setLanding(e.id);
    setThrown(() => (to: number[], key: string) => (key.slice(0, key.lastIndexOf(".")) !== e.id ? undefined : key.endsWith(".0") ? at : [to[0]!, to[1]!, 0, to[3]!]));
  };
  // the focus goes to the days while something is held, and back to it afterwards
  const byPress = picked?.via === "press";
  useEffect(() => {
    if (picked?.via === "press") days.current.get(picked.day)?.focus({ preventScroll: true });
    else if (!picked && back.current) {
      const id = back.current;
      back.current = null;
      if (document.activeElement === document.body || document.activeElement?.closest("[data-slot=moon-event-calendar]")) cards.current.get(id)?.focus({ preventScroll: true });
    }
  }, [picked?.id, picked?.day, byPress, month]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDayKey = (e: React.KeyboardEvent, d: number) => {
    if (!held) return;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const go = (day: number) => {
      const next = now === null ? day : Math.max(now, day);
      setPicked((p) => p && { ...p, day: next });
      const m = iso(next).slice(0, 7);
      if (next < first || next >= first + weeks * 7) showMonth(m);
    };
    if (by) go(d + by);
    else if (e.key === "Home") go(nearest(held) ?? d);
    else if (e.key === "Escape") letGo();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  /* ---- by hand ---- */
  const hand = useRef<{ e: CalendarEvent; x: number; y: number; grip: number; touch: boolean; timer?: number; moved: boolean } | null>(null);
  const dayAt = (cx: number, cy: number) => {
    const box = gridRef.current!.getBoundingClientRect();
    const [x, y] = [clamp(cx - box.left, 0, box.width - 1), clamp(cy - box.top, 0, box.height - 1)];
    let week = 0;
    while (week < weeks - 1 && y >= top(week + 1)) week++;
    return first + week * 7 + Math.floor(x / (box.width / 7));
  };
  const begin = (cx: number, cy: number) => {
    const h = hand.current;
    if (!h) return;
    h.moved = true;
    const box = gridRef.current!.getBoundingClientRect();
    pick(h.e, "hand", h.grip, cx - box.left, cy - box.top);
  };
  useEffect(() => {
    const el = gridRef.current;
    const stop = (e: TouchEvent) => hand.current?.moved && e.cancelable && e.preventDefault();
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => el?.removeEventListener("touchmove", stop);
  }, [gridRef]);
  const onBar = (e: CalendarEvent) => ({
    onPointerDown: (ev: React.PointerEvent) => {
      if (ev.button !== 0 || e.fixed || byPress) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const h = { e, x: ev.clientX, y: ev.clientY, grip: dayAt(ev.clientX, ev.clientY) - num(e.start), touch: ev.pointerType !== "mouse", moved: false, timer: undefined as number | undefined };
      if (h.touch) h.timer = window.setTimeout(() => hand.current === h && begin(h.x, h.y), REST);
      hand.current = h;
    },
    onPointerMove: (ev: React.PointerEvent) => {
      const h = hand.current;
      if (!h) return;
      const far = Math.hypot(ev.clientX - h.x, ev.clientY - h.y);
      if (!h.moved) {
        if (h.touch && far > 9) {
          window.clearTimeout(h.timer);
          hand.current = null;
        } else if (!h.touch && far > 4) begin(ev.clientX, ev.clientY);
        return;
      }
      const box = gridRef.current!.getBoundingClientRect();
      const day = dayAt(ev.clientX, ev.clientY) - h.grip;
      setPicked((p) => p && { ...p, day, x: ev.clientX - box.left, y: ev.clientY - box.top });
    },
    onPointerUp: (ev: React.PointerEvent) => {
      const h = hand.current;
      window.clearTimeout(h?.timer);
      if (h?.moved) {
        const day = dayAt(ev.clientX, ev.clientY) - h.grip;
        land(h.e);
        if (open(day)) put(h.e, day);
        else letGo();
      }
      // its own and no other: on a busy machine the next press can come first
      window.setTimeout(() => hand.current === h && (hand.current = null), 0);
    },
    onPointerCancel: () => {
      window.clearTimeout(hand.current?.timer);
      hand.current = null;
      setPicked(null);
    },
    onClick: () => {
      if (!hand.current?.moved) pick(e, "press");
    },
  });

  /* ---- in words ---- */
  const missing = events
    .filter((e) => !e.fixed && (now === null || num(e.start) >= now) && num(e.start) <= to && spanOf(e)[1] >= from)
    .map((e) => ({ e, no: against(e, num(e.start)) }))
    .filter((m) => m.no.length)
    .sort((a, b) => num(a.e.start) - num(b.e.start));
  const wrong = missing[0];
  const better = useMemo(() => (wrong ? nearest(wrong.e) : null), [wrong?.e, nearest]); // eslint-disable-line react-hooks/exhaustive-deps
  const suits = held ? [...answers].filter(([d, no]) => d >= from && d <= to && open(d) && !no.length && d !== num(held.start)).map(([d]) => d) : [];
  const over = picked && held ? answers.get(picked.day) : undefined;
  const text = picked && held
    ? picked.day !== num(held.start) && over
      ? !open(picked.day)
        ? `${words.day.format(picked.day * MS)} ${now !== null && picked.day < now ? "has gone" : "is a day off"}.`
        : over.length
          ? `${words.day.format(picked.day * MS)}: ${reasons(over)}.`
          : `${words.day.format(picked.day * MS)} suits ${held.who && held.who.length > 1 ? "everybody" : "them"}.`
      : `${held.title}${held.who?.length ? `, with ${list(held.who.map((p) => firstName(nameOf(p))))}` : ""}. ${suits.length ? `${suits.length} other ${suits.length === 1 ? "day" : "days"} this month would suit.` : "No other day this month would suit."}`
    : said
      ? said.text
      : wrong
        ? `${wrong.e.title} on ${words.day.format(num(wrong.e.start) * MS)} has somebody missing: ${reasons(wrong.no)}.`
        : events.length
          ? "Pick up an event to see which days would suit."
          : "Nothing planned yet.";

  const dayNames = Array.from({ length: 7 }, (_, i) => words.week.format((first + i) * MS));
  const inMonth = events.filter((e) => num(e.start) <= to && spanOf(e)[1] >= from).sort((a, b) => num(a.start) - num(b.start));
  const describe = (e: CalendarEvent) => {
    const [a, b] = spanOf(e);
    const no = against(e, a);
    return `, ${words.whole.format(a * MS)}${b > a ? ` to ${words.whole.format(b * MS)}` : ""}${e.time ? `, ${e.time}` : ""}${e.who?.length ? `, with ${list(e.who.map(nameOf))}` : ""}${no.length && !e.fixed ? `. Somebody is missing: ${reasons(no)}` : ""}${e.fixed ? ". It can’t be moved" : ""}`;
  };
  const span = held ? spanOf(held)[1] - spanOf(held)[0] : 0;

  return (
    <section data-slot="moon-event-calendar" aria-label={label} data-picking={picked ? picked.via : undefined} className={cn("moon-plot moon-events min-w-0", className)} {...props}>
      <header className="moon-events-bar">
        <h3 aria-live="polite">{words.month.format(from * MS)}</h3>
        <div className="flex items-center gap-1">
          {now !== null && (now < from || now > to) && (
            <button type="button" className="moon-events-today moon-target" onClick={() => showMonth(today!.slice(0, 7))}>
              Today
            </button>
          )}
          <button type="button" className="moon-events-turn moon-target" aria-label="The month before" onClick={() => step(-1)}>
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" className="moon-events-turn moon-target" aria-label="The month after" onClick={() => step(1)}>
            <ChevronRight aria-hidden />
          </button>
        </div>
      </header>
      <div aria-hidden className="moon-events-names">
        {dayNames.map((d) => (
          <span key={d}>{small ? d.slice(0, 1) : d}</span>
        ))}
      </div>
      <div ref={gridRef} className="moon-events-grid" dir="ltr" style={{ height: top(weeks) }}>
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = first + i;
          const week = Math.floor(i / 7);
          const no = answers.get(d) ?? [];
          const could = !!held && open(d);
          const here = !!picked && d >= picked.day && d <= picked.day + span;
          return (
            <button
              key={d}
              ref={(el) => {
                if (el) days.current.set(d, el);
                else days.current.delete(d);
              }}
              type="button"
              className="moon-events-day"
              // only something to press while an event is held; the events are what you reach otherwise
              tabIndex={byPress && picked!.day === d ? 0 : -1}
              aria-hidden={!byPress || undefined}
              disabled={!byPress || (now !== null && d < now)}
              data-out={d < from || d > to || undefined}
              data-gone={(now !== null && d < now) || undefined}
              data-shut={(held && !could && (now === null || d >= now)) || undefined}
              data-today={d === now || undefined}
              data-suits={(could && !no.length) || undefined}
              data-against={(could && no.length > 0) || undefined}
              data-here={(here && could) || undefined}
              style={{ left: `${((i % 7) / 7) * 100}%`, top: top(week), height: tall[week] }}
              onPointerEnter={() => byPress && could && setPicked((p) => p && { ...p, day: d })}
              onFocus={() => byPress && picked!.day !== d && setPicked((p) => p && { ...p, day: d })}
              onKeyDown={(e) => onDayKey(e, d)}
              onClick={() => held && could && put(held, d)}
            >
              <span aria-hidden className="moon-events-number">
                {new Date(d * MS).getUTCDate()}
              </span>
              {could && (
                <span aria-hidden className="moon-events-answer" data-small={small || undefined}>
                  {no.length ? !small && <span>{firstName(nameOf(no[0]!.who))}{no.length > 1 && ` +${no.length - 1}`}</span> : <Check strokeWidth={2.4} />}
                </span>
              )}
              <span className="sr-only">
                {words.whole.format(d * MS)}
                {could ? (no.length ? `: ${reasons(no)}` : ": suits everybody") : held ? ": can’t be chosen" : ""}
              </span>
            </button>
          );
        })}
        {w > 0 &&
          bars.map((b) => {
            const r = live.get(b.key) ?? spots.get(b.key);
            if (!r) return null;
            const no = b.e.fixed ? [] : against(b.e, num(b.e.start));
            const lead = b.week === bars.find((x) => x.e.id === b.e.id)!.week;
            return (
              <button
                key={b.key}
                ref={(el) => {
                  if (!lead) return;
                  if (el) cards.current.set(b.e.id, el);
                  else cards.current.delete(b.e.id);
                }}
                type="button"
                className="moon-events-event"
                tabIndex={lead && !small && !byPress ? 0 : -1}
                aria-hidden={!lead || small || byPress || undefined}
                aria-disabled={b.e.fixed || undefined}
                data-small={small || undefined}
                data-fixed={b.e.fixed || undefined}
                data-missing={(no.length > 0 && (now === null || num(b.e.start) >= now)) || undefined}
                data-held={picked?.id === b.e.id || undefined}
                data-landing={landing === b.e.id || undefined}
                onAnimationEnd={(e) => e.target === e.currentTarget && setLanding(null)}
                data-starts={b.starts || undefined}
                data-ends={b.ends || undefined}
                style={{ transform: `translate(${r[0]!.toFixed(1)}px, ${r[1]!.toFixed(1)}px)`, width: Math.max(0, r[2]!), height: r[3] }}
                {...onBar(b.e)}
              >
                {!small && (
                  <>
                    {/* by the room it will have, so that it doesn’t come and go on the way */}
                    {b.e.time && b.starts && b.e.title.length * 6.4 + 58 < spots.get(b.key)![2]! && <time>{b.e.time}</time>}
                    <span className="truncate">{b.e.title}</span>
                    <span className="sr-only">{describe(b.e)}</span>
                  </>
                )}
              </button>
            );
          })}
        {picked?.via === "hand" && held && (
          <span ref={carried} aria-hidden className="moon-events-carried" style={{ transform: `translate(min(${picked.x + LABEL[0]}px, ${w - 4}px - 100%), min(${picked.y + LABEL[1]}px, ${top(weeks) - 4}px - 100%))` }}>
            {held.title}
          </span>
        )}
      </div>
      <div className="moon-events-foot">
        <p aria-live={picked?.via === "hand" ? "off" : "polite"}>{text}</p>
        {byPress ? (
          <button type="button" className="moon-events-act moon-target" onClick={letGo}>
            Leave it where it is
          </button>
        ) : said?.undo ? (
          <button type="button" className="moon-events-act moon-target" onClick={() => put(events.find((e) => e.id === said.undo!.id)!, num(said.undo!.start), said.undo)}>
            Undo
          </button>
        ) : !picked && wrong && better !== null && !said ? (
          <button type="button" className="moon-events-act moon-target" onClick={() => put(wrong.e, better)}>
            Move it to {words.day.format(better * MS)}
          </button>
        ) : null}
      </div>
      {small && (
        <ul className="moon-events-list">
          {inMonth.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                ref={(el) => {
                  if (el) cards.current.set(e.id, el);
                  else cards.current.delete(e.id);
                }}
                aria-disabled={e.fixed || undefined}
                data-held={picked?.id === e.id || undefined}
                data-missing={(!e.fixed && against(e, num(e.start)).length > 0) || undefined}
                onClick={() => (picked?.id === e.id ? letGo() : pick(e, "press"))}
              >
                <span aria-hidden>{words.day.format(num(e.start) * MS)}</span>
                <b>{e.title}</b>
                <span className="sr-only">{describe(e)}</span>
              </button>
            </li>
          ))}
          {!inMonth.length && events.length > 0 && <li className="moon-events-none">Nothing this month</li>}
        </ul>
      )}
    </section>
  );
}
