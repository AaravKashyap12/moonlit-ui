"use client";

import { Check, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told, useUntilPressed } from "./count";
import "./moonlit.css";
import "./block.css";
import "./time-off.css";

/*
 * A team's holidays, and the ones nobody has booked.
 *
 * A calendar of leave shows who is away. It says nothing about who isn't, and it's they who will lose nine days at the
 * end of March. So every day somebody is owed is a square: on the week they took it, or in a pile at the end of their
 * row. Spread them out, and each pile goes to the weeks that are left, whole weeks first, with never too many away.
 */

export type TeamPerson = {
  id: string;
  name: string;
  /** The days they are owed in the year. */
  owed: number;
  /** Every working day taken or booked, such as 2026-08-10. */
  off: string[];
};
export type TimeOffProps = Omit<React.ComponentProps<"section">, "children"> & {
  people?: TeamPerson[];
  /** The first day of the year they are counted in, and the last. */
  from?: Date;
  until?: Date;
  now?: Date;
  /** How many can be away on one day. */
  together?: number;
  /** Put it to them. Nothing is booked for anybody. */
  onSuggest?: (days: Record<string, string[]>) => unknown;
  locale?: string;
};

const DAY = 864e5;
const NUMBERS = ["Nobody", "One person", "Two people", "Three people", "Four people", "Five people", "Six people", "Seven people", "Eight people"];
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

/** Everybody's days off for a year, and what to do about the ones that are left. */
export function TimeOff({ people = SAMPLE_TEAM, from = new Date(2026, 3, 1), until = new Date(2027, 2, 31), now = new Date(2027, 0, 5), together = 2, onSuggest, locale = "en-GB", className, ...props }: TimeOffProps) {
  const [spread, setSpread] = useState(false);
  const [sent, setSent] = useState(false);
  const [near, setNear] = useState<number | null>(null);
  useUntilPressed(near !== null, () => setNear(null));

  const start = utc(from) - ((new Date(utc(from)).getUTCDay() + 6) % 7) * DAY;
  const last = utc(until);
  const today = utc(now);
  const weeks = Math.floor((last - start) / DAY / 7) + 1;
  const spot = (t: number) => ({ w: Math.floor((t - start) / DAY / 7), d: Math.round((t - start) / DAY) % 7 });

  const rows = useMemo(
    () =>
      people.map((p) => {
        const off = p.off.map((s) => Date.parse(`${s}T00:00:00Z`)).filter((t) => t >= start && t <= last).sort((a, b) => a - b);
        /* a week off is five days, near enough: four count */
        const by = new Map<number, number>();
        for (const t of off) if (t < today) by.set(spot(t).w, (by.get(spot(t).w) ?? 0) + 1);
        const week = [...by].filter(([, n]) => n >= 4).map(([w]) => w).pop();
        return { p, off, left: Math.max(0, p.owed - off.length), week };
      }),
    [people, start, last, today], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* whole weeks first, to whoever has the most, each where the fewest others are away; then the odd days, by a weekend */
  const ideas = useMemo(() => {
    const away = new Map<number, number>();
    for (const r of rows) for (const t of r.off) away.set(t, (away.get(t) ?? 0) + 1);
    const out: Record<string, number[]> = Object.fromEntries(rows.map((r) => [r.p.id, []]));
    const first = spot(today).w + 1;
    const ahead = Array.from({ length: Math.max(0, weeks - first) }, (_, i) => first + i);
    const at = (w: number, d: number) => start + (w * 7 + d) * DAY;
    const free = (id: string, off: number[], t: number) => t > today && t <= last && (away.get(t) ?? 0) < together && !off.includes(t) && !out[id].includes(t);
    const take = (id: string, t: number) => {
      out[id].push(t);
      away.set(t, (away.get(t) ?? 0) + 1);
    };
    for (const r of [...rows].sort((a, b) => b.left - a.left)) {
      const whole = Math.floor(r.left / 5);
      for (let j = 0; j < whole; j++) {
        const wish = first + ((j + 0.5) * ahead.length) / whole;
        const w = ahead
          .filter((w) => [0, 1, 2, 3, 4].every((d) => free(r.p.id, r.off, at(w, d))))
          .map((w) => ({ w, bad: [0, 1, 2, 3, 4].reduce((n, d) => n + (away.get(at(w, d)) ?? 0) * 1.4, 0) + Math.abs(w - wish) + (out[r.p.id].some((t) => Math.abs(spot(t).w - w) < 2) ? 9 : 0) }))
          .sort((a, b) => a.bad - b.bad)[0];
        if (w) [0, 1, 2, 3, 4].forEach((d) => take(r.p.id, at(w.w, d)));
      }
      for (let k = r.left - out[r.p.id].length; k > 0; k--) {
        const t = ahead
          .flatMap((w) => [at(w, 4), at(w, 0)])
          .filter((t) => free(r.p.id, r.off, t))
          .map((t) => ({ t, bad: (away.get(t) ?? 0) * 2 - Math.min(5, ...[...r.off, ...out[r.p.id]].map((o) => Math.abs(o - t) / DAY / 7)) }))
          .sort((a, b) => a.bad - b.bad)[0];
        if (t) take(r.p.id, t.t);
      }
    }
    return out;
  }, [rows, weeks, start, last, today, together]); // eslint-disable-line react-hooks/exhaustive-deps

  const lost = rows.reduce((n, r) => n + r.left - (spread ? ideas[r.p.id].length : 0), 0);
  const all = rows.reduce((n, r) => n + r.left, 0);
  const tired = rows.filter((r) => r.left > 0 && (r.week === undefined || spot(today).w - r.week >= 20)).length;
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  const end = day.format(last);
  const first = lost === 1 ? `day will be lost on ${end}.` : `days ${spread ? "would" : "will"} be lost on ${end}.`;
  const second = spread ? `Never more than ${together === 1 ? "one" : together === 2 ? "two" : together} away at once. Nothing is booked until they say so.` : tired ? `${NUMBERS[tired] ?? `${tired} people`} ${tired === 1 ? "hasn’t" : "haven’t"} had a week off since the summer.` : "Everybody has had a week off lately.";
  const x = (w: number) => w / weeks;

  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const who = near === null ? [] : rows.filter((r) => [...r.off, ...(spread ? ideas[r.p.id] : [])].some((t) => spot(t).w === near)).map((r) => r.p.name);
  const months = Array.from({ length: 12 }, (_, i) => Date.UTC(from.getFullYear(), from.getMonth() + i, 1)).filter((t) => t < last);
  const point = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    const w = Math.floor(((e.clientX - b.left) / (b.width - 68)) * weeks);
    setNear(w >= 0 && w < weeks ? w : null);
  };

  return (
    <section data-slot="moon-time-off" aria-label="Days off" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={lost}
          ms={1300}
          said={`${lost} ${first} ${second}`}
          action={
            all > 0 && (
              <Button size="sm" variant={spread ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => (setSpread(!spread), setSent(false), setNear(null))}>
                {spread ? "Put them back" : "Spread them out"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <ul className="mt-5 grid gap-y-3 @[620px]:gap-y-2.5">
          {rows.map((r, k) => {
            const ideasOf = ideas[r.p.id];
            const loose = r.left - ideasOf.length;
            return (
              <li key={r.p.id} className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 @[620px]:grid-cols-[134px_minmax(0,1fr)]">
                <p className="flex min-w-0 items-baseline gap-2 @[620px]:block">
                  <span className="font-[550]">{r.p.name}</span>
                  <span className={cn("block text-[12px]/[16px] tabular-nums", !spread && r.left > 5 ? "text-(--moon-warning)" : "text-muted-foreground")}>
                    {r.left ? `${r.left} left` : "All booked"}
                    {r.left > 0 && r.week !== undefined && spot(today).w - r.week >= 20 && `, no week since ${month.format(start + r.week * 7 * DAY)}`}
                  </span>
                  <span className="sr-only">
                    {spread && ideasOf.length ? `. It could be ${names.format([...ideasOf].sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > 3 * DAY).map((t) => day.format(t)))}` : ""}
                  </span>
                </p>
                <div
                  aria-hidden
                  className="moon-off"
                  style={{ "--n": weeks } as React.CSSProperties}
                  onPointerDown={point}
                  onPointerMove={point}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
                >
                  <div className="moon-off-row">
                    {near !== null && <span className="moon-off-week" style={{ left: `calc((100% - 68px) * ${x(near)})`, width: `calc((100% - 68px) / ${weeks})` }} />}
                    {r.off.map((t) => (
                      <i key={t} className="moon-off-day" data-past={t < today ? "" : undefined} style={{ "--x": x(spot(t).w).toFixed(5), "--y": spot(t).d } as React.CSSProperties} />
                    ))}
                    {Array.from({ length: r.left }, (_, i) => {
                      // the ones that fit nowhere stay at the bottom of the pile
                      const t = spread && i >= loose ? ideasOf[r.left - 1 - i] : undefined;
                      const [px, py] = t === undefined ? [Math.floor(i / 5), 4 - (i % 5)] : [x(spot(t).w).toFixed(5), spot(t).d];
                      return <i key={i} className="moon-off-day" data-loose={t === undefined ? "" : undefined} data-idea={t === undefined ? undefined : ""} style={{ "--x": px, "--y": py, "--late": `${k * 55 + (r.left - i) * 13}ms` } as React.CSSProperties} />;
                    })}
                    <span className="moon-off-line" style={{ left: `calc((100% - 68px) * ${((today - start) / DAY / 7 / weeks).toFixed(5)})` }} />
                    {near !== null && k === 0 && (
                      <span className="moon-say moon-off-say" style={{ left: `clamp(0px, calc((100% - 68px) * ${x(near)} - 90px), calc(100% - 210px))`, top: "calc(100% + 8px)" }}>
                        <span className="block font-[560] text-foreground">The week of {day.format(start + near * 7 * DAY)}</span>
                        <span className="block text-muted-foreground">{who.length ? `${names.format(who)} ${who.length === 1 ? "is" : "are"} away` : "Everybody is here"}</span>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="grid grid-cols-[minmax(0,1fr)] gap-x-3 @[620px]:grid-cols-[134px_minmax(0,1fr)]">
          <div className="relative mt-2 h-4 text-[12px]/[16px] whitespace-nowrap text-(--moon-subtle-foreground) @[620px]:col-start-2">
            {months.map((t, i) => {
              const at = (t - start) / DAY / 7 / weeks;
              return (
                i % 2 === 0 &&
                Math.abs(at - (today - start) / DAY / 7 / weeks) > 0.07 && (
                  <span key={t} className={cn("absolute", Math.abs(at - (today - start) / DAY / 7 / weeks) < 0.15 && "@max-[560px]:hidden")} style={{ left: `calc((100% - 68px) * ${Math.max(0, at)})` }}>
                    {new Date(t).toLocaleDateString(locale, { month: "short", timeZone: "UTC" })}
                  </span>
                )
              );
            })}
            <span className="absolute -translate-x-1/2 font-[560] text-foreground" style={{ left: `calc((100% - 68px) * ${(today - start) / DAY / 7 / weeks})` }}>
              Today
            </span>
            <span className={cn("absolute end-0 whitespace-nowrap transition-opacity duration-500", !lost && "opacity-0")}>
              Not booked
            </span>
          </div>
        </div>
        <div className="mt-3 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-[12px]/[16px] text-muted-foreground">
          {[
            ["bg-(--moon-brand)", "Booked"],
            ["bg-[color-mix(in_oklab,var(--moon-brand)_42%,var(--card))]", "Taken"],
            spread ? ["bg-[color-mix(in_oklab,var(--moon-success)_78%,var(--card))]", "Could be"] : ["bg-(--moon-amber)", "Not booked"],
          ].map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2 rounded-[2px]", c)} /> {t}
            </span>
          ))}
          {spread && (
            <Button size="sm" register={false} disabled={sent} className="moon-arrive ms-auto h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => (setSent(true), void onSuggest?.(Object.fromEntries(Object.entries(ideas).map(([id, l]) => [id, [...l].sort((a, b) => a - b).map(iso)]))))}>
              {sent ? <Check /> : <Send />} {sent ? "Put to them" : "Put it to them"}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample team of seven, counted from April ---- */
export const SAMPLE_TEAM: TeamPerson[] = (() => {
  const run = (s: string, days: number) => {
    const out: string[] = [];
    for (let t = Date.parse(`${s}T00:00:00Z`); out.length < days; t += DAY) if (![0, 6].includes(new Date(t).getUTCDay())) out.push(iso(t));
    return out;
  };
  const make = (id: string, name: string, owed: number, ...off: [string, number][]): TeamPerson => ({ id, name, owed, off: off.flatMap(([s, n]) => run(s, n)) });
  return [
    make("1", "Noor", 25, ["2026-04-06", 1], ["2026-06-08", 5], ["2026-10-30", 1], ["2026-12-24", 2]),
    make("2", "Ines", 25, ["2026-05-01", 1], ["2026-08-03", 10], ["2026-10-19", 3], ["2026-12-21", 5], ["2027-02-15", 5]),
    make("3", "Tomas", 25, ["2026-07-20", 5], ["2026-09-04", 1], ["2026-12-24", 3]),
    make("4", "Pia", 28, ["2026-04-20", 5], ["2026-08-10", 10], ["2026-11-02", 5], ["2026-12-28", 4], ["2027-03-01", 4]),
    make("5", "Marek", 25, ["2026-05-25", 5], ["2026-08-24", 5], ["2026-12-23", 4]),
    make("6", "Ada", 22, ["2026-04-07", 4], ["2026-07-06", 10], ["2026-12-21", 4]),
    make("7", "Vera", 25, ["2026-06-22", 5], ["2026-09-14", 5], ["2026-11-27", 1], ["2026-12-24", 6], ["2027-01-29", 1]),
  ];
})();
