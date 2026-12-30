"use client";

import { Slider } from "@base-ui/react/slider";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import "./moonlit.css";
import "./block.css";
import "./availability.css";

/*
 * Whose turn it is to stay up.
 *
 * Every world clock will find the hour that suits most people. It is always the same hour, so it is always the same
 * person who takes the call in the dark, and nobody has counted. Here everybody’s day lies on yours, with a dot for
 * each time it was held, amber where it fell outside their day. One press finds the fairest hour, which is not the
 * easiest one: it remembers who has done it before.
 */

export type AvailabilityPerson = {
  id: string;
  name: string;
  place: string;
  /** Such as "Asia/Singapore". */
  zone: string;
  /** Their own day, by their own clock. */
  from: number;
  to: number;
};
export type AvailabilityProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** You are the first of them. */
  people?: AvailabilityPerson[];
  /** When it has been held before. */
  past?: Date[];
  /** The day it is for, as clocks change. */
  day?: Date;
  /** The hour it is usually held, by your clock. */
  usual?: number;
  onChoose?: (hour: number) => unknown;
  locale?: string;
};

const PLACES = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
const [WAKES, SLEEPS] = [7, 22.5];
const wrap = (h: number) => ((h % 24) + 24) % 24;
const clock = (h: number) => `${String(Math.floor(wrap(h))).padStart(2, "0")}:${String(Math.round((wrap(h) % 1) * 60)).padStart(2, "0")}`;

/** How many hours a place is ahead of Greenwich, on that day. */
function ahead(zone: string, day: Date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(day).map((p) => [p.type, Number(p.value)]));
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - Math.floor(day.getTime() / 6e4) * 6e4) / 9e5) / 4;
}
/** How far outside somebody’s day an hour of theirs is. 0 is inside it. */
const outside = (p: AvailabilityPerson, h: number) => {
  const l = wrap(h);
  // the meeting takes an hour, and all of it has to fit
  if (l >= p.from && l + 1 <= p.to) return 0;
  return Math.min(wrap(p.from - l), wrap(l + 1 - p.to));
};
const span = (h: number) => (h === 1 ? "an hour" : `${Math.floor(h) || ""}${h % 1 ? "½" : ""} hours`);
const asleep = (h: number) => wrap(h) < WAKES || wrap(h) + 1 > SLEEPS + 0.5;

/** Everybody’s day on yours, who has been put out so far, and the fairest hour for the next. */
export function Availability({ people = SAMPLE_PEOPLE, past = SAMPLE_PAST, day = new Date(Date.UTC(2027, 0, 14, 12)), usual = 14, onChoose, locale = "en-GB", className, ...props }: AvailabilityProps) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(usual);
  const [sent, setSent] = useState(false);
  const moving = useRef(0);
  useEffect(() => () => cancelAnimationFrame(moving.current), []);

  const rows = useMemo(() => {
    const you = ahead(people[0].zone, day);
    return people.map((p) => {
      const shift = ahead(p.zone, day) - you;
      const held = past.map((d) => {
        const theirs = d.getUTCHours() + d.getUTCMinutes() / 60 + ahead(p.zone, d);
        return { yours: wrap(d.getUTCHours() + d.getUTCMinutes() / 60 + ahead(people[0].zone, d)), out: outside(p, theirs) > 0 };
      });
      return { p, shift, held, gave: held.filter((h) => h.out).length };
    });
  }, [people, past, day]);

  const out = rows.filter((r) => outside(r.p, at + r.shift) > 0);
  /* an hour costs whoever is put out by it, more the further it is from their day, a great deal if they'd be asleep,
     and more again if they have done it before */
  const fairest = useMemo(() => {
    const cost = (h: number) => rows.reduce((n, r) => n + (outside(r.p, h + r.shift) + (outside(r.p, h + r.shift) && asleep(h + r.shift) ? 12 : 0)) * (1 + r.gave * 0.35), 0);
    return Array.from({ length: 47 }, (_, i) => i / 2).reduce((a, b) => (cost(b) < cost(a) - 1e-9 ? b : a));
  }, [rows]);
  const fair = Math.abs(at - fairest) < 0.01;

  const go = (to: number) => {
    cancelAnimationFrame(moving.current);
    setSent(false);
    if (reduced) return setAt(to);
    const [a, began] = [at, performance.now()];
    const step = (t: number) => {
      const p = Math.min(1, (t - began) / 900);
      const v = a + (to - a) * (1 - (1 - p) ** 4);
      setAt(p < 1 ? Math.round(v * 4) / 4 : to);
      if (p < 1) moving.current = requestAnimationFrame(step);
    };
    moving.current = requestAnimationFrame(step);
  };

  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const you = (r: (typeof rows)[number]) => (r === rows[0] ? "you" : r.p.name);
  const first = out.length ? `of you would be out of ${out.length === 1 ? "their" : "your"} day: ${names.format(out.map((r) => `${you(r)} at ${clock(at + r.shift)}`))}.` : "of you would be out of your day.";
  const tired = [...out].sort((a, b) => b.gave - a.gave)[0];
  const second = !out.length ? "It suits everybody." : tired.gave > 1 ? `It would be ${you(tired) === "you" ? "your" : `${tired.p.name}’s`} ${PLACES[tired.gave + 1] ?? `${tired.gave + 1}th`} time in ${past.length + 1}${outside(tired.p, usual + tired.shift) > outside(tired.p, at + tired.shift) ? `, but by ${span(outside(tired.p, at + tired.shift))} instead of ${span(outside(tired.p, usual + tired.shift))}` : ""}.` : out.length === 1 ? "It’s about time." : "Nobody has done this more than once.";

  return (
    <section data-slot="moon-availability" aria-label="When to meet" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-4 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={out.length}
          ms={200}
          said={`${out.length} ${first} ${second}`}
          action={
            <Button size="sm" variant={fair ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => go(fair ? usual : fairest)}>
              {fair ? "Back to the usual hour" : "Whose turn is it?"}
            </Button>
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div className="moon-noon-all mt-5">
          <ul>
            {rows.map((r) => {
              const l = at + r.shift;
              const is = outside(r.p, l);
              /** A stretch of their clock, laid on yours, and cut in two where it goes over midnight. */
              const lay = (a: number, b: number) => {
                const s = wrap(a - r.shift);
                const e = s + (b - a);
                return e <= 24 ? [[s, e]] : [[s, 24], [0, e - 24]];
              };
              const seen = new Map<number, number>();
              return (
                <li key={r.p.id} className="moon-noon-who">
                  <div className="flex max-w-full items-baseline justify-between gap-3 @[640px]:grid @[640px]:h-full @[640px]:w-[196px] @[640px]:grid-cols-[minmax(0,1fr)_auto] @[640px]:content-center @[640px]:items-center">
                    <p className="min-w-0">
                      <span className="font-[550]">{r === rows[0] ? `${r.p.name}, you` : r.p.name}</span>
                      <span className="ms-1.5 text-[12.5px] text-muted-foreground @[640px]:ms-0 @[640px]:block @[640px]:text-[12px]/[16px]">{r.p.place}</span>
                    </p>
                    <p className={cn("text-end text-[15px]/[20px] font-[570] tracking-[-0.014em] tabular-nums transition-colors duration-200", is ? "text-(--moon-warning)" : "")}>
                      {clock(l)}
                      <span className="ms-1.5 text-[12px]/[16px] font-[450] tracking-normal text-muted-foreground @[640px]:ms-0 @[640px]:block">{is ? (asleep(l) ? "asleep" : wrap(l) < r.p.from ? "early" : "late") : "at work"}</span>
                    </p>
                    <span className="sr-only">{r.gave ? ` Out of their day ${r.gave} ${r.gave === 1 ? "time" : "times"} in ${past.length}.` : " Never out of their day."}</span>
                  </div>
                  <div aria-hidden className="moon-noon-day">
                    {lay(WAKES, SLEEPS).map(([a, b]) => (
                      <span key={`d${a}`} className="moon-noon-part" style={{ "--a": a / 24, "--b": b / 24 } as React.CSSProperties} />
                    ))}
                    {lay(r.p.from, r.p.to).map(([a, b]) => (
                      <span key={`w${a}`} className="moon-noon-part" data-is="work" style={{ "--a": a / 24, "--b": b / 24 } as React.CSSProperties} />
                    ))}
                  </div>
                  {r.held.map((h, i) => {
                    const k = seen.get(h.yours) ?? 0;
                    seen.set(h.yours, k + 1);
                    // five to a row, as they are counted on a hand
                    const of = r.held.filter((o) => o.yours === h.yours).length;
                    const row = Math.floor(k / 5);
                    return <i key={i} aria-hidden className="moon-noon-past" data-out={h.out ? "" : undefined} style={{ "--x": (h.yours + 0.5) / 24, "--k": k % 5, "--of": Math.min(5, of - row * 5), "--row": row } as React.CSSProperties} />;
                  })}
                </li>
              );
            })}
          </ul>
          <Slider.Root
            // the hand is an hour wide, and is held by its middle
            value={at + 0.5}
            min={0}
            max={24}
            step={0.5}
            largeStep={3}
            onValueChange={(v) => {
              cancelAnimationFrame(moving.current);
              setSent(false);
              setAt(Math.min(23, Math.max(0, Math.round(((v as number) - 0.5) * 2) / 2)));
            }}
            className="moon-noon-field"
          >
            <Slider.Control className="size-full touch-pan-y cursor-ew-resize">
              <Slider.Track className="relative size-full">
                <Slider.Thumb className="moon-noon-hand" aria-label="The hour, by your clock" getAriaValueText={() => `${clock(at)}. ${out.length} ${first}`}>
                  <span aria-hidden style={{ "--nudge": `${((0.5 - (at + 0.5) / 24) * 2) ** 5 * 22}px` } as React.CSSProperties}>
                    {clock(at)}
                  </span>
                </Slider.Thumb>
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
          <div aria-hidden className="moon-noon-axis">
            {[3, 6, 9, 12, 15, 18, 21].map((h) => (
              <span key={h} className={cn(h % 6 !== 0 && "@max-[480px]:hidden")} style={{ left: `${(h / 24) * 100}%`, opacity: Math.abs(h - at - 0.5) < 3 ? 0 : 1 }}>
                {clock(h)}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-[12px]/[16px] text-muted-foreground">
          {(
            [
              ["h-2.5 w-4 rounded-[3px] bg-[color-mix(in_oklab,var(--moon-brand)_36%,var(--card))]", "Their day"],
              ["h-2.5 w-4 rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_11%,var(--card))]", "Asleep"],
              ["size-1.5 rounded-full bg-(--moon-amber)", "A meeting that put them out"],
            ] as const
          ).map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={c} /> {t}
            </span>
          ))}
          <Button size="sm" variant="secondary" register={false} disabled={sent} className="ms-auto h-auto min-h-9 max-w-full shrink tabular-nums [&>span]:py-1.5" onClick={() => (setSent(true), void onChoose?.(at))}>
            {sent ? `Put to everybody, for ${clock(at)}` : `Ask everybody about ${clock(at)}`}
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ---- a sample team, and the last twelve times they met ---- */
export const SAMPLE_PEOPLE: AvailabilityPerson[] = [
  { id: "1", name: "Ines", place: "London", zone: "Europe/London", from: 9, to: 18 },
  { id: "2", name: "Tomas", place: "Berlin", zone: "Europe/Berlin", from: 9, to: 18 },
  { id: "3", name: "Pia", place: "New York", zone: "America/New_York", from: 9, to: 17.5 },
  { id: "4", name: "Noor", place: "Singapore", zone: "Asia/Singapore", from: 9, to: 18 },
  { id: "5", name: "Ada", place: "Nairobi", zone: "Africa/Nairobi", from: 8, to: 18 },
];
export const SAMPLE_PAST = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, 10, 5 + i * 5, i === 4 ? 13 : i === 9 ? 9 : 14)));
