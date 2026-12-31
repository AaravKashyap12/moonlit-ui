"use client";

import { ChevronLeft, ChevronRight, GripVertical, Lock, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Calendar } from "./date-picker";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./calendar-app.css";

/*
 * A calendar of the time you have left.
 *
 * Other calendars colour in what is taken. This one leaves the meetings plain and colours the longest clear stretch
 * of each day, because that is the part you work in. Lift a meeting and the stretch grows and shrinks as you carry
 * it, so you can see what each place would cost you. “Make room” does it for the whole week: whatever is yours to
 * move is put against something that isn’t, and you can put it all back.
 */

export type CalendarEvent = {
  id: string;
  title: string;
  /** The day, such as 2026-12-14. */
  date: string;
  /** From and until, on a 24 hour clock: “09:30”. */
  start: string;
  end: string;
  who?: { name: string; tint?: string }[];
  /** It isn’t yours to move. */
  fixed?: boolean;
};
export type CalendarAppProps = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  events?: CalendarEvent[];
  /** Any day in the week to open on. Defaults to this week. */
  defaultDate?: string;
  /** Told every time something is moved, added, changed or taken out. */
  onChange?: (events: CalendarEvent[]) => void;
  /** The hours shown, and the hours you work, which is where time is counted. */
  hours?: [from: number, until: number];
  /** Show Saturday and Sunday too. They are for looking at: their time isn’t counted, and “Make room” leaves them be. */
  weekend?: boolean;
  work?: [from: number, until: number];
  locale?: string;
};

type Slot = { from: number; until: number };
const DAY = 86400000;
const STEP = 15;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (s: string) => new Date(`${s}T00:00:00Z`);
const monday = (s: string) => {
  const d = utc(s);
  return iso(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY));
};
/** A day as it is written here, and back: the small calendar works in the reader’s own time zone. */
const written = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const here = (s: string) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
const today = () => written(new Date());
/** “2 h 15”, “45 min”. */
export const lasting = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}`);

/** What is left of a working day once everything in it is taken out. */
function clear(taken: Slot[], [from, until]: [number, number]): Slot[] {
  const out: Slot[] = [];
  let at = from;
  for (const s of [...taken].sort((a, b) => a.from - b.from)) {
    if (s.from > at) out.push({ from: at, until: Math.min(s.from, until) });
    at = Math.max(at, s.until);
  }
  if (at < until) out.push({ from: at, until });
  return out.filter((s) => s.until > s.from);
}
const longest = (gaps: Slot[]) => gaps.reduce<Slot | null>((a, b) => (!a || b.until - b.from > a.until - a.from ? b : a), null);
const slotOf = (e: CalendarEvent): Slot => ({ from: minutes(e.start), until: minutes(e.end) });

/** The free place nearest to where a hand is holding something, if the day has one. */
function settle(want: number, long: number, taken: Slot[], [from, until]: [number, number]) {
  let best: number | null = null;
  for (const g of clear(taken, [from, until])) {
    if (g.until - g.from < long) continue;
    const at = Math.min(g.until - long, Math.max(g.from, want));
    if (best === null || Math.abs(at - want) < Math.abs(best - want)) best = at;
  }
  return best;
}

/** Puts one day’s loose meetings against its fixed ones, wherever that leaves the longest stretch and moves them least. */
function gather(day: CalendarEvent[], work: [number, number]): Map<string, number> {
  const fixed = day.filter((e) => e.fixed).map(slotOf);
  const loose = day.filter((e) => !e.fixed).slice(0, 5);
  let best = { score: -Infinity, at: new Map<string, number>() };
  const place = (i: number, taken: Slot[], at: Map<string, number>, moved: number) => {
    if (i === loose.length) {
      const gap = longest(clear(taken, work));
      const score = (gap ? gap.until - gap.from : 0) - moved * 0.04;
      if (score > best.score) best = { score, at: new Map(at) };
      return;
    }
    const { from, until } = slotOf(loose[i]);
    const long = until - from;
    const tries = new Set([from, work[0], work[1] - long, ...taken.flatMap((t) => [t.until, t.from - long])]);
    for (const start of tries) {
      if (start < work[0] || start + long > work[1] || taken.some((t) => start < t.until && start + long > t.from)) continue;
      at.set(loose[i].id, start);
      place(i + 1, [...taken, { from: start, until: start + long }], at, moved + Math.abs(start - from) + (start === from ? 0 : 60));
    }
  };
  place(0, fixed, new Map(), 0);
  return best.at;
}

/** Side by side, when two things are at once. */
function lanes(day: CalendarEvent[]) {
  const out = new Map<string, { in: number; of: number }>();
  let group: { e: CalendarEvent; lane: number }[] = [];
  let end = -1;
  const close = () => {
    const of = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) out.set(g.e.id, { in: g.lane / of, of });
    group = [];
  };
  for (const e of [...day].sort((a, b) => minutes(a.start) - minutes(b.start))) {
    const s = slotOf(e);
    if (s.from >= end) close();
    let lane = 0;
    while (group.some((g) => g.lane === lane && slotOf(g.e).until > s.from)) lane++;
    group.push({ e, lane });
    end = Math.max(end, s.until);
  }
  close();
  return out;
}

/** A working week: the meetings, the clear stretches between them, and a hand to move things about. */
export function CalendarApp({ events: given = SAMPLE, defaultDate, onChange, hours = [8, 18], work = [9, 17.5], weekend = false, locale = "en-GB", className, ...props }: CalendarAppProps) {
  const uid = useId();
  const box = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState(given);
  const [week, setWeek] = useState(() => monday(defaultDate ?? (given === SAMPLE ? SAMPLE[0].date : "2026-01-05")));
  /** The leaf the small calendar is turned to, once somebody has turned it. */
  const [month, setMonth] = useState<Date>();
  const [picked, setPicked] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [now, setNow] = useState<{ date: string; at: number } | null>(null);
  const [lifted, setLifted] = useState<{ id: string; was: CalendarEvent } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  /** The week as it was before room was made in it. */
  const [before, setBefore] = useState<CalendarEvent[] | null>(null);
  const drag = useRef<{ id: string; x: number; y: number; from: number; day: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const seq = useRef(0);

  useEffect(() => {
    const tell = () => {
      const d = new Date();
      setNow({ date: today(), at: d.getHours() * 60 + d.getMinutes() });
    };
    tell();
    if (!defaultDate && given !== SAMPLE) setWeek(monday(today()));
    const t = setInterval(tell, 60000);
    const el = box.current;
    const ro = new ResizeObserver(() => el && setNarrow(el.clientWidth < 640));
    if (el) ro.observe(el);
    return () => {
      clearInterval(t);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const span = useMemo<[number, number]>(() => [work[0] * 60, work[1] * 60], [work[0], work[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const dates = useMemo(() => Array.from({ length: weekend ? 7 : 5 }, (_, i) => iso(new Date(utc(week).getTime() + i * DAY))), [week, weekend]);
  const off = (d: string) => [0, 6].includes(utc(d).getUTCDay());
  const working = dates.filter((d) => !off(d));
  const say = useMemo(() => {
    const f = (o: Intl.DateTimeFormatOptions) => (d: string) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o }).format(utc(d));
    return { short: f({ weekday: "short" }), long: f({ weekday: "long" }), num: f({ day: "numeric" }), full: f({ weekday: "long", day: "numeric", month: "long" }), month: f({ day: "numeric", month: "long" }) };
  }, [locale]);
  const shown = narrow ? [dates[picked]] : dates;
  const top = hours[0] * 60;

  const save = (next: CalendarEvent[]) => {
    setEvents(next);
    onChange?.(next);
  };
  const change = (id: string, part: Partial<CalendarEvent>) => save(events.map((e) => (e.id === id ? { ...e, ...part } : e)));
  const onDay = (date: string, all = events) => all.filter((e) => e.date === date);
  const stretch = (date: string, all = events) => {
    const gap = longest(clear(onDay(date, all).map(slotOf), span));
    return gap ? gap.until - gap.from : 0;
  };
  /** Moves an event as near as it can go to a day and a time. */
  const carry = (e: CalendarEvent, date: string, from: number) => {
    const long = minutes(e.end) - minutes(e.start);
    const at = settle(Math.round(from / STEP) * STEP, long, onDay(date).filter((x) => x.id !== e.id).map(slotOf), [hours[0] * 60, hours[1] * 60]);
    if (at === null || (date === e.date && at === minutes(e.start))) return;
    change(e.id, { date, start: clock(at), end: clock(at + long) });
  };

  const total = working.reduce((n, d) => n + stretch(d), 0);
  const loose = working.flatMap((d) => onDay(d)).filter((e) => !e.fixed);
  const makeRoom = () => {
    setBefore(events);
    save(
      events.map((e) => {
        if (e.fixed || !working.includes(e.date)) return e;
        const at = gather(onDay(e.date), span).get(e.id);
        return at === undefined ? e : { ...e, start: clock(at), end: clock(at + minutes(e.end) - minutes(e.start)) };
      }),
    );
    setOpenId(null);
  };
  const was = (e: CalendarEvent) => before?.find((b) => b.id === e.id);
  const movedCount = before ? events.filter((e) => was(e) && was(e)?.start !== e.start).length : 0;
  const bestDay = working.reduce((a, b) => (stretch(b) > stretch(a) ? b : a));
  const wasTotal = before ? working.reduce((n, d) => n + stretch(d, before), 0) : total;

  const go = (by: number) => {
    setWeek(iso(new Date(utc(week).getTime() + by * 7 * DAY)));
    setMonth(undefined);
    setBefore(null);
    setOpenId(null);
  };

  return (
    <section ref={box} data-slot="moon-calendar-app" aria-label="Calendar" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <header className="flex flex-wrap items-center gap-x-1.5 gap-y-2 px-2.5 pt-1.5 pb-2.5">
        <h2 className="me-1 text-[17px]/[24px] font-[580] tracking-[-0.02em] tabular-nums">
          {say.num(dates[0])} to {say.month(dates[dates.length - 1])}
        </h2>
        <Button variant="ghost" size="icon-sm" aria-label="The week before" className="text-muted-foreground" onClick={() => go(-1)}>
          <ChevronLeft className="rtl:-scale-x-100" />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="The week after" className="-ms-1.5 text-muted-foreground" onClick={() => go(1)}>
          <ChevronRight className="rtl:-scale-x-100" />
        </Button>
        <div role="status" className="ms-auto flex flex-wrap items-center gap-2">
          {before ? (
            <span className="moon-arrive flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">
                {movedCount ? (
                  <>
                    {movedCount} moved. {say.long(bestDay)} has <span className="font-[560] text-(--moon-brand-text)">{lasting(stretch(bestDay))}</span> clear
                  </>
                ) : (
                  "There is no more room to make"
                )}
              </span>
              <Button variant="secondary" size="sm" register={false} onClick={() => (save(before), setBefore(null))}>
                Put it back
              </Button>
              <Button size="sm" register={false} onClick={() => setBefore(null)}>
                Keep it
              </Button>
            </span>
          ) : (
            <Button size="sm" register={false} disabled={!loose.length} onClick={makeRoom}>
              Make room
            </Button>
          )}
        </div>
      </header>

      <div className="flex gap-[5px]">
        <aside className="hidden w-[232px] shrink-0 flex-col @[1040px]:flex">
          <div className="moon-panel px-[11px] pt-3 pb-3">
            <Calendar
              mode="single"
              required
              weekStartsOn={1}
              month={month ?? here(dates[0])}
              onMonthChange={setMonth}
              selected={here(shown[0])}
              onSelect={(d: Date) => {
                setWeek(monday(written(d)));
                setPicked(Math.min(dates.length - 1, (d.getDay() + 6) % 7));
                setBefore(null);
              }}
              aria-label="Choose a week"
              className="[--cal-cell-h:29px] [--cal-cell-w:30px] [--cal-pad:0px]"
            />
          </div>
          <dl className="mt-4 space-y-2.5 px-3 text-[12px]/[18px]">
            {(
              [
                ["Your longest clear stretch", <span key="a" className="mt-[3px] block size-3 rounded-[4px] bg-[color-mix(in_oklab,var(--moon-brand)_24%,transparent)]" />],
                ["Yours to move", <span key="b" className="mt-[3px] block size-3 rounded-[4px] bg-card shadow-[0_0_0_1px_var(--moon-border-strong)]" />],
                ["Somebody else’s", <span key="c" className="mt-[3px] block size-3 rounded-[4px] bg-(--moon-well)" />],
              ] as const
            ).map(([t, mark]) => (
              <div key={t} className="flex gap-2.5 text-muted-foreground">
                <dt aria-hidden>{mark}</dt>
                <dd>{t}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-auto px-3 pt-4 pb-2 text-muted-foreground">
            <span className="block text-[24px]/[30px] font-[580] tracking-[-0.03em] text-foreground tabular-nums">{lasting(total)}</span>
            in long stretches this week
            {total !== wasTotal && <span className="text-(--moon-success)">, {lasting(Math.abs(total - wasTotal))} {total > wasTotal ? "more" : "less"}</span>}
          </p>
        </aside>

        <div className="moon-panel min-w-0 flex-1 overflow-clip">
          {/* the days, and how much of each is left */}
          <div className="grid border-b ps-[46px]" style={{ gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`, paddingInlineStart: narrow ? 8 : undefined, paddingInlineEnd: narrow ? 8 : undefined }}>
            {dates.map((d, i) => {
              const s = stretch(d);
              const change = lifted && (lifted.was.date === d || events.find((e) => e.id === lifted.id)?.date === d) ? s - stretch(d, events.map((e) => (e.id === lifted.id ? lifted.was : e))) : 0;
              const inside = (
                <>
                  <span className={cn("block text-[12px]/[18px] font-[560] tabular-nums", now?.date === d && "text-destructive")}>
                    <span className="whitespace-nowrap">{say.short(d)}</span> <span className={cn("whitespace-nowrap", narrow && dates.length > 5 && "block")}>{say.num(d)}</span>
                  </span>
                  <span className={cn("block truncate text-[12px]/[17px] tabular-nums", narrow && dates.length > 5 && "text-[11px] tracking-[-0.03em]", change > 0 ? "text-(--moon-success)" : change < 0 ? "text-(--moon-destructive-text)" : "text-muted-foreground")}>
                    {off(d) ? "Off" : s ? lasting(s) : "None"}
                    {off(d) ? null : narrow ? <span className="sr-only"> clear</span> : (change ? `, ${change > 0 ? "+" : "−"}${lasting(Math.abs(change))}` : " clear")}
                  </span>
                  <span aria-hidden className={cn("moon-week-share mt-1.5", off(d) && "invisible")}>
                    <span style={{ "--share": (s / (span[1] - span[0])).toFixed(3) } as React.CSSProperties} />
                  </span>
                </>
              );
              return narrow ? (
                <button key={d} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className={cn("my-1.5 min-w-0 rounded-[9px] py-1.5 text-start outline-none focus-visible:outline-2 focus-visible:outline-ring", dates.length > 5 ? "px-[3px]" : "px-1.5", i === picked && "bg-(--moon-well)")}>
                  {inside}
                </button>
              ) : (
                <div key={d} className="px-2.5 py-2">
                  {inside}
                </div>
              );
            })}
          </div>

          <div className="flex pt-2 pb-2">
            <div aria-hidden className="w-[46px] shrink-0 text-end text-[11px] text-(--moon-subtle-foreground) tabular-nums">
              {Array.from({ length: hours[1] - hours[0] }, (_, i) => (
                <span key={i} className="block h-[62px] pe-2">
                  <span className="relative -top-[7px]">{i ? clock((hours[0] + i) * 60) : ""}</span>
                </span>
              ))}
            </div>
            <div
              ref={grid}
              className="moon-week min-w-0 flex-1 [direction:ltr]"
              data-lifting={lifted ? "" : undefined}
              style={{ "--hours": hours[1] - hours[0], "--days": shown.length } as React.CSSProperties}
              // press an empty place and something new is begun there
              onClick={(e) => {
                if (e.target !== e.currentTarget || openId) return;
                const r = e.currentTarget.getBoundingClientRect();
                const date = shown[Math.min(shown.length - 1, Math.floor(((e.clientX - r.left) / r.width) * shown.length))];
                const at = settle(top + Math.floor((((e.clientY - r.top) / r.height) * (hours[1] - hours[0]) * 60) / 30) * 30, 30, onDay(date).map(slotOf), [hours[0] * 60, hours[1] * 60]);
                if (at === null) return;
                const id = `${uid}${++seq.current}`;
                save([...events, { id, title: "", date, start: clock(at), end: clock(at + 30) }]);
                setOpenId(id);
              }}
            >
              {shown.map((d, i) => i > 0 && <span key={d} aria-hidden className="moon-week-line" style={{ "--day": i } as React.CSSProperties} />)}

              {shown.map((d, i) => {
                if (off(d)) return null;
                const gaps = clear(onDay(d).map(slotOf), span);
                const most = longest(gaps);
                // the longest keeps its name as it moves, so it can be seen to travel
                return [
                  ...(most ? [{ g: most, key: `${i}-most`, most: true }] : []),
                  ...gaps.filter((g) => g !== most && g.until - g.from >= 45).map((g, k) => ({ g, key: `${d}-${k}`, most: false })),
                ].map(({ g, key, most }) => (
                  <span key={key} className="moon-week-at moon-week-clear" data-most={most ? "" : undefined} style={{ "--day": i, "--from": g.from - top, "--long": g.until - g.from } as React.CSSProperties}>
                    <span>{lasting(g.until - g.from)}</span>
                  </span>
                ));
              })}

              {shown.flatMap((d, i) => {
                const side = lanes(onDay(d));
                return onDay(d).map((e) => {
                  const s = slotOf(e);
                  const place = side.get(e.id) ?? { in: 0, of: 1 };
                  const old = was(e);
                  const long = s.until - s.from;
                  return (
                    <div
                      key={e.id}
                      className="moon-week-at moon-week-event"
                      data-loose={e.fixed ? undefined : ""}
                      data-short={long < 30 ? "least" : long < 45 ? "" : undefined}
                      data-moved={old && old.start !== e.start ? "" : undefined}
                      data-lifted={lifted?.id === e.id ? "" : undefined}
                      style={{ "--day": i, "--from": s.from - top, "--long": long, "--in": place.in, "--wide": 1 / place.of } as React.CSSProperties}
                    >
                      <Popover open={openId === e.id} onOpenChange={(o) => (dragged.current ? (dragged.current = false) : setOpenId(o ? e.id : null))}>
                        <PopoverTrigger
                          render={<button type="button" />}
                          nativeButton
                          aria-label={`${e.title || "New"} ${e.start} to ${e.end}, ${say.full(e.date)}, ${e.fixed ? "fixed" : "yours to move"}`}
                          onPointerDown={(p) => {
                            dragged.current = false;
                            if (e.fixed || p.button) return;
                            // a finger moves the page, unless it takes hold of the grip
                            if (p.pointerType !== "mouse" && !(p.target as Element).closest(".moon-week-grip")) return;
                            drag.current = { id: e.id, x: p.clientX, y: p.clientY, from: s.from, day: i, moved: false };
                            p.currentTarget.setPointerCapture(p.pointerId);
                          }}
                          onPointerMove={(p) => {
                            const g = drag.current;
                            const r = grid.current?.getBoundingClientRect();
                            if (!g || g.id !== e.id || !r) return;
                            const [dx, dy] = [p.clientX - g.x, p.clientY - g.y];
                            if (!g.moved && Math.hypot(dx, dy) < 5) return;
                            if (!g.moved) {
                              g.moved = true;
                              setLifted({ id: e.id, was: e });
                              setOpenId(null);
                            }
                            const day = Math.min(shown.length - 1, Math.max(0, g.day + Math.round(dx / (r.width / shown.length))));
                            carry(e, shown[day], g.from + (dy / r.height) * (hours[1] - hours[0]) * 60);
                          }}
                          onPointerUp={() => {
                            dragged.current = !!drag.current?.moved;
                            drag.current = null;
                            setLifted(null);
                          }}
                          onPointerCancel={() => {
                            drag.current = null;
                            setLifted(null);
                          }}
                          onKeyDown={(k: React.KeyboardEvent) => {
                            const by = ({ ArrowUp: [0, -STEP], ArrowDown: [0, STEP], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[k.key];
                            if (!by || e.fixed) return;
                            k.preventDefault();
                            const date = shown[i + by[0]];
                            if (!date) return;
                            // a step that meets something goes on to the far side of it
                            const others = onDay(date).filter((x) => x.id !== e.id).map(slotOf);
                            let want = s.from + by[1];
                            const met = by[1] ? others.find((o) => want < o.until && want + long > o.from) : undefined;
                            if (met) want = by[1] > 0 ? met.until : met.from - long;
                            carry(e, date, want);
                          }}
                        >
                          <span className={cn("flex min-w-0 items-center gap-1 font-[560]", long < 30 ? "flex-1 text-[11px]/[13px]" : "text-[12px]/[16px]")}>
                            <span className="moon-week-name">{e.title || "New"}</span>
                            {e.fixed && <Lock className="moon-week-lock ms-auto size-2.5 shrink-0 text-(--moon-subtle-foreground)" aria-hidden />}
                          </span>
                          {" "}
                          {/* with seven days there is no room for both: the words stay, and the hour is at the side */}
                          {long >= 30 && !(long < 45 && shown.length > 5 && (!old || old.start === e.start)) && (
                            <span className={cn("moon-week-hour truncate text-[11px]/[15px] text-muted-foreground tabular-nums", long < 45 && "shrink-0")}>
                              {old && old.start !== e.start ? <span className="text-(--moon-brand-text)">{long < 45 ? `was ${old.start}` : `${e.start}, was ${old.start}`}</span> : e.start}
                            </span>
                          )}
                          {!e.fixed && (
                            <span aria-hidden className="moon-week-grip">
                              <GripVertical className="size-3.5" />
                            </span>
                          )}
                        </PopoverTrigger>
                        <PopoverContent side={narrow ? "bottom" : "right"} align="start" className="w-[264px]">
                          <PopoverTitle className="sr-only">{e.title || "New"}</PopoverTitle>
                          <form
                            onSubmit={(f) => {
                              f.preventDefault();
                              setOpenId(null);
                            }}
                          >
                            <Input aria-label="What it is" placeholder="What is it?" value={e.title} onChange={(t) => change(e.id, { title: t.target.value })} autoFocus={!e.title} className="h-8" />
                          </form>
                          <p className="mt-2.5 text-[13px]/[18px] text-muted-foreground tabular-nums">
                            {say.full(e.date)}
                            <br />
                            {e.start} to {e.end}, {lasting(long)}
                          </p>
                          {!!e.who?.length && (
                            <ul className="mt-3 space-y-1.5">
                              {e.who.map((w) => (
                                <li key={w.name} className="flex items-center gap-2 text-[13px]/[18px]">
                                  <Avatar name={w.name} tint={w.tint} size="xs" aria-hidden />
                                  {w.name}
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-3 flex items-center gap-2 border-t pt-2.5 text-[13px]/[18px]">
                            <label className="flex items-center gap-2.5">
                              <Switch size="sm" checked={!e.fixed} onCheckedChange={(on) => change(e.id, { fixed: !on })} />
                              Can be moved
                            </label>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Take out ${e.title || "this"}`}
                              className="ms-auto text-muted-foreground"
                              onClick={() => {
                                setOpenId(null);
                                save(events.filter((x) => x.id !== e.id));
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  );
                });
              })}
              {now && shown.includes(now.date) && now.at > top && now.at < hours[1] * 60 && <span aria-hidden className="moon-week-now" style={{ "--day": shown.indexOf(now.date), "--from": now.at - top } as React.CSSProperties} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const P = { mei: { name: "Mei Tanaka", tint: "#0f8a8a" }, theo: { name: "Theo Lark", tint: "#12925a" }, priya: { name: "Priya Nair", tint: "#b4472e" }, ines: { name: "Ines Moreau", tint: "#c02c68" }, hana: { name: "Hana Ito", tint: "#a86400" } };
const SAMPLE: CalendarEvent[] = [
  { id: "m1", title: "Morning catch-up", date: "2026-12-14", start: "10:00", end: "10:15", fixed: true, who: [P.mei, P.theo, P.priya] },
  { id: "m2", title: "Mei, one to one", date: "2026-12-14", start: "11:30", end: "12:00", who: [P.mei] },
  { id: "m3", title: "Release 4.2", date: "2026-12-14", start: "14:00", end: "15:00", fixed: true, who: [P.ines, P.theo] },
  { id: "m4", title: "Hiring", date: "2026-12-14", start: "15:45", end: "16:15", who: [P.priya] },
  { id: "t1", title: "Morning catch-up", date: "2026-12-15", start: "10:00", end: "10:15", fixed: true, who: [P.mei, P.theo, P.priya] },
  { id: "t2", title: "Design review", date: "2026-12-15", start: "11:15", end: "12:00", who: [P.mei, P.hana] },
  { id: "t3", title: "Customer call", date: "2026-12-15", start: "13:30", end: "14:15", fixed: true, who: [P.hana] },
  { id: "t4", title: "The bank", date: "2026-12-15", start: "16:00", end: "16:30" },
  { id: "w1", title: "Morning catch-up", date: "2026-12-16", start: "10:00", end: "10:15", fixed: true, who: [P.mei, P.theo, P.priya] },
  { id: "w2", title: "Lunch with Theo", date: "2026-12-16", start: "12:00", end: "13:00", fixed: true, who: [P.theo] },
  { id: "w3", title: "Budget", date: "2026-12-16", start: "14:30", end: "15:15", who: [P.priya] },
  { id: "w4", title: "Read the notes", date: "2026-12-16", start: "16:15", end: "16:45" },
  { id: "h1", title: "Morning catch-up", date: "2026-12-17", start: "10:00", end: "10:15", fixed: true, who: [P.mei, P.theo, P.priya] },
  { id: "h2", title: "Interview", date: "2026-12-17", start: "11:00", end: "11:45", fixed: true, who: [P.priya] },
  { id: "h3", title: "Priya, one to one", date: "2026-12-17", start: "13:00", end: "13:30", who: [P.priya] },
  { id: "h4", title: "Looking back", date: "2026-12-17", start: "15:15", end: "16:00", who: [P.mei, P.theo] },
  { id: "f1", title: "Morning catch-up", date: "2026-12-18", start: "10:00", end: "10:15", fixed: true, who: [P.mei, P.theo, P.priya] },
  { id: "f2", title: "Planning", date: "2026-12-18", start: "11:45", end: "12:30", who: [P.ines] },
  { id: "f3", title: "Ines, one to one", date: "2026-12-18", start: "14:00", end: "14:30", who: [P.ines] },
  { id: "f4", title: "Show and tell", date: "2026-12-18", start: "16:00", end: "16:45", fixed: true, who: [P.mei, P.hana, P.theo] },
];
