"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./timeline.css";

/*
 * Activity timeline, with a spine that grows.
 *
 * Adapted from Arc UI Timeline (MIT, uiarc.dev; licence at the foot of this file): day groups with pinned labels, fresh
 * rows that open at the top while the rest are carried down, and the announcement of
 * what arrived. Restyled to one ink and rebuilt around the spine.
 *
 * Newest first. Past events are solid dots on a solid spine; anything still to come is a
 * dashed ring on a dashed spine. When an event arrives, its row opens, the spine grows
 * up from the event before it to meet it, and the dot lands as the spine arrives. Day
 * labels stay pinned while their events scroll under them; the spine runs past them.
 * Every state is in text too, and DOM order is the order in time shown on screen.
 */

export type TimelineEvent = {
  id: string;
  /** When it happened (or will), as an ISO string, epoch milliseconds or a Date. */
  at: string | number | Date;
  /** What happened, completing the actor: "sent INV-2041". Also read out when it arrives. */
  title: string;
  /** Who did it, set first in the ink colour. */
  actor?: string;
  /** Short context under the title. */
  meta?: React.ReactNode;
  /** The state in words, shown beside the time: "Sent", "Paid". Upcoming events default to "Scheduled". */
  status?: string;
};

export type TimelineProps = Omit<React.ComponentProps<"div">, "children"> & {
  events: TimelineEvent[];
  /** The present, in epoch ms. Events after it are upcoming. Pass a fixed value for server rendering. */
  now: number;
  /** Accessible name for the feed. */
  label: string;
  /** Time zone for day groups and times. Fixed by default so server and client agree. */
  timeZone?: string;
  locale?: string;
  /** Height of the scrolling area. Without it the feed grows with the page. */
  maxHeight?: number | string;
  /** Heading level for the day labels. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

type Row = TimelineEvent & { time: number; upcoming: boolean };
type Group = { day: string; label: string; rows: Row[] };

const HOUR = 3_600_000;

/* motion */
const QUIET = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
const OPEN: Transition = { type: "spring", visualDuration: 0.46, bounce: 0 }; // the row opens; the rest are carried down
const SPINE: Transition = { type: "spring", visualDuration: 0.54, bounce: 0, delay: 0.06 }; // grows up to meet the new dot
const LAND: Transition = { type: "spring", visualDuration: 0.36, bounce: 0.1, delay: 0.34, opacity: { duration: 0.3, ease: QUIET, delay: 0.34 } }; // set down as the spine arrives; last to finish
const DROP: Transition = { y: { type: "spring", visualDuration: 0.46, bounce: 0 }, opacity: { duration: 0.42, ease: QUIET, delay: 0.08 }, filter: { duration: 0.42, ease: QUIET, delay: 0.08 } };
const LEAVE: Transition = { type: "spring", visualDuration: 0.36, bounce: 0, opacity: { duration: 0.22, ease: QUIET } }; // the ink goes first, then the gap closes
const FADE: Transition = { duration: 0.12, ease: QUIET }; // reduced motion: opacity only

const subscribeNothing = () => () => {};
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

function dayKey(time: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(time);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** A dot for what happened; a dashed ring for what is still to come. */
function Marker({ upcoming }: { upcoming: boolean }) {
  return upcoming ? (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden focusable="false" className="block">
      <circle cx="6" cy="6" r="4.6" fill="var(--timeline-surface)" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2.1 1.51" />
    </svg>
  ) : (
    <span className="block size-[7px] rounded-full bg-current" />
  );
}

function TimelineRow({
  row,
  fresh,
  carried,
  reduced,
  lastInGroup,
  lastOverall,
  firstOverall,
  afterUpcoming,
  timeLabel,
  timeFull,
}: {
  row: Row;
  fresh: boolean;
  carried: boolean;
  reduced: boolean;
  lastInGroup: boolean;
  lastOverall: boolean;
  firstOverall: boolean;
  afterUpcoming: boolean;
  timeLabel: string;
  timeFull: string;
}) {
  const opens = fresh && !carried && !reduced;
  // clip only while opening, so the spine can reach past the row once it has
  const [entering, setEntering] = useState(opens);
  const status = row.status ?? (row.upcoming ? "Scheduled" : undefined);
  return (
    <motion.li
      data-slot="moon-timeline-item"
      data-state={row.upcoming ? "upcoming" : "done"}
      data-last-in-group={lastInGroup || undefined}
      data-first={firstOverall || undefined}
      data-after-upcoming={afterUpcoming || undefined}
      data-entering={entering || undefined}
      className="moon-timeline-item"
      initial={opens ? { height: 0 } : false}
      animate={{ height: "auto" }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: LEAVE }}
      transition={OPEN}
      onAnimationStart={() => setEntering(true)}
      onAnimationComplete={() => setEntering(false)}
    >
      <motion.span
        aria-hidden
        className="moon-timeline-marker"
        initial={fresh ? (reduced ? { opacity: 0 } : { scale: 0.9, opacity: 0 }) : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={reduced ? FADE : LAND}
      >
        <Marker upcoming={row.upcoming} />
      </motion.span>
      {!lastOverall && (
        <motion.span
          aria-hidden
          className="moon-timeline-segment"
          data-dashed={row.upcoming || undefined}
          // revealed from the bottom with a clip, so the dashes keep their length while it grows
          initial={fresh && !reduced ? { clipPath: "inset(100% -2px 0% -2px)" } : false}
          animate={{ clipPath: "inset(0% -2px 0% -2px)" }}
          transition={SPINE}
        />
      )}
      <motion.div
        className="moon-timeline-body"
        initial={fresh ? (reduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(2px)" }) : false}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={reduced ? FADE : DROP}
      >
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            <span className="sr-only">{row.upcoming ? "Upcoming: " : "Done: "}</span>
            {row.actor && <span className="font-medium text-foreground">{row.actor} </span>}
            {row.title}
          </p>
          {row.meta && <p className="mt-0.5 text-[13px]/[18px] text-(--moon-subtle-foreground)">{row.meta}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <time dateTime={new Date(row.time).toISOString()} title={timeFull} className="tabular-nums text-[13px]/[18px] text-foreground">
            {timeLabel}
            <span className="sr-only">, {timeFull}</span>
          </time>
          {status && (
            <span data-slot="moon-timeline-status" className="text-[12px] leading-4 text-muted-foreground">
              {status}
            </span>
          )}
        </div>
      </motion.div>
    </motion.li>
  );
}

/** A day that arrives opens from nothing and carries the older days down; it clips only while it opens. */
function DaySection({ fresh, reduced, labelledBy, children }: { fresh: boolean; reduced: boolean; labelledBy: string; children: React.ReactNode }) {
  const opens = fresh && !reduced;
  const [entering, setEntering] = useState(opens);
  return (
    <motion.section
      aria-labelledby={labelledBy}
      data-slot="moon-timeline-day"
      data-entering={entering || undefined}
      className="moon-timeline-group"
      initial={opens ? { height: 0, opacity: 0 } : false}
      animate={{ height: "auto", opacity: 1 }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: LEAVE }}
      transition={{ height: OPEN, opacity: { duration: 0.4, ease: QUIET } }}
      onAnimationStart={() => setEntering(true)}
      onAnimationComplete={() => setEntering(false)}
    >
      {children}
    </motion.section>
  );
}

/**
 * A vertical activity feed, newest first, grouped by day under pinned labels.
 * New events open at the top and the spine grows up to meet them; upcoming
 * events are dashed. Arrivals are announced politely.
 */
export function Timeline({
  events,
  now,
  label,
  timeZone = "UTC",
  locale = "en-GB",
  maxHeight,
  headingLevel = 3,
  className,
  style,
  ...props
}: TimelineProps) {
  const reduced = useReducedMotionSafe();
  const id = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrolls = maxHeight !== undefined;
  const Heading = `h${headingLevel}` as const;

  // Rows that arrive after the first render are fresh; their arrival is announced.
  const ids = events.map((e) => e.id).join("|");
  const [known, setKnown] = useState(() => ({ ids, set: new Set(events.map((e) => e.id)), fresh: new Set<string>(), days: new Set<string>(), announcement: "" }));

  const groups = useMemo<Group[]>(() => {
    const today = dayKey(now, timeZone);
    const yesterday = dayKey(now - 24 * HOUR, timeZone);
    const tomorrow = dayKey(now + 24 * HOUR, timeZone);
    const heading = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone });
    const byDay = new Map<string, Row[]>();
    events
      .map((e) => ({ ...e, time: new Date(e.at).getTime() }))
      .map((e) => ({ ...e, upcoming: e.time > now }))
      .sort((a, b) => b.time - a.time)
      .forEach((row) => {
        const day = dayKey(row.time, timeZone);
        byDay.set(day, [...(byDay.get(day) ?? []), row]);
      });
    return [...byDay].map(([day, rows]) => ({
      day,
      rows,
      label: day === today ? "Today" : day === yesterday ? "Yesterday" : day === tomorrow ? "Tomorrow" : heading.format(rows[0].time),
    }));
  }, [events, now, timeZone, locale]);

  if (known.ids !== ids) {
    const added = events.filter((e) => !known.set.has(e.id));
    const oldDays = new Set(events.filter((e) => known.set.has(e.id)).map((e) => dayKey(new Date(e.at).getTime(), timeZone)));
    const newDays = new Set(groups.map((g) => g.day).filter((d) => !oldDays.has(d)));
    setKnown({
      ids,
      set: new Set(events.map((e) => e.id)),
      fresh: new Set([...known.fresh, ...added.map((e) => e.id)]),
      days: new Set([...known.days, ...newDays]),
      announcement: added.length
        ? [...added]
            .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
            .map((e) => `${new Date(e.at).getTime() > now ? "Scheduled" : "New event"}: ${[e.actor, e.title].filter(Boolean).join(" ")}`)
            .join(". ")
        : known.announcement,
    });
  }

  const formats = useMemo(
    () => ({
      clock: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }),
      full: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }),
    }),
    [locale, timeZone],
  );

  // The feed fades at its foot while there is more below.
  const mark = (el: HTMLElement) => el.toggleAttribute("data-more", el.scrollHeight - el.clientHeight - el.scrollTop > 4);
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !scrolls) return;
    const ro = new ResizeObserver(() => mark(el));
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    return () => ro.disconnect();
  }, [scrolls, ids]);

  // A new event while the feed is scrolled down: bring the top back into view.
  const newest = known.announcement;
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || el.scrollTop < 1) return;
    el.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [newest, reduced]);

  const flat = groups.flatMap((g) => g.rows);
  const lastId = flat.at(-1)?.id;
  const firstId = flat[0]?.id;
  const upcomingBefore = new Set(flat.filter((_, i) => flat[i - 1]?.upcoming).map((r) => r.id));

  return (
    <div data-slot="moon-timeline" role="region" aria-label={label} className={cn("moon-timeline relative min-w-0", className)} style={style} {...props}>
      <div
        ref={scrollerRef}
        data-slot="moon-timeline-scroller"
        data-scrolls={scrolls || undefined}
        tabIndex={scrolls ? 0 : undefined}
        className="moon-timeline-scroller"
        style={scrolls ? { maxHeight } : undefined}
        onScroll={(e) => mark(e.currentTarget)}
      >
        <AnimatePresence initial={false}>
          {groups.map((group) => {
            const freshDay = known.days.has(group.day);
            const headingId = `${id}-${group.day}`;
            return (
              <DaySection key={group.day} fresh={freshDay} reduced={reduced} labelledBy={headingId}>
                <Heading id={headingId} data-slot="moon-timeline-day-label" className="moon-timeline-day">
                  <span>{group.label}</span>
                  <span className="tabular-nums text-[12px] font-normal text-(--moon-subtle-foreground)">
                    {group.rows.length} {group.rows.length === 1 ? "event" : "events"}
                  </span>
                </Heading>
                <ol className="moon-timeline-list">
                  <AnimatePresence initial={false}>
                    {group.rows.map((row, i) => {
                      const sameDayNow = dayKey(row.time, timeZone) === dayKey(now, timeZone);
                      return (
                        <TimelineRow
                          key={row.id}
                          row={row}
                          fresh={known.fresh.has(row.id)}
                          carried={freshDay}
                          reduced={reduced}
                          lastInGroup={i === group.rows.length - 1}
                          lastOverall={row.id === lastId}
                          firstOverall={row.id === firstId}
                          afterUpcoming={upcomingBefore.has(row.id)}
                          timeLabel={formats.clock.format(row.time)}
                          timeFull={sameDayNow ? `today, ${formats.full.format(row.time)}` : formats.full.format(row.time)}
                        />
                      );
                    })}
                  </AnimatePresence>
                </ol>
              </DaySection>
            );
          })}
        </AnimatePresence>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {known.announcement}
      </p>
    </div>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
