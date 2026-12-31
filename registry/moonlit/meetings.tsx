"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count, Told, useUntilPressed } from "./count";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import "./moonlit.css";
import "./block.css";
import "./meetings.css";

/*
 * What your meetings took, and who still comes.
 *
 * A meeting is started for a reason, and goes on without one. People stop coming one at a time, and nobody is told,
 * because a calendar only knows who was asked. So here is every one of them for a year, a bar for each week, as tall as
 * the people who were in the room. Where the bars have sunk, the year has already decided. Meet every other week, or
 * for half as long, or not at all, and it says how many hours of people’s time that is.
 */

export type MeetingChoice = "as" | "half" | "short" | "none";
export type Meeting = {
  id: string;
  name: string;
  /** How many are asked. */
  asked: number;
  minutes: number;
  /** Each week of the year, and how many came. null where it wasn’t held. */
  came: (number | null)[];
};
export type MeetingsProps = Omit<React.ComponentProps<"section">, "children"> & {
  meetings?: Meeting[];
  /** The Monday of the first week. */
  from?: Date;
  onChange?: (choices: Record<string, MeetingChoice>) => void;
  /** The hours in a working week. */
  week?: number;
  locale?: string;
};

const CHOICES: Record<MeetingChoice, string> = { as: "As it is", half: "Every other week", short: "Half as long", none: "Not at all" };
const long = (m: number) => (m === 60 ? "an hour" : m === 30 ? "half an hour" : m === 15 ? "a quarter of an hour" : m === 90 ? "an hour and a half" : `${m} minutes`);

/** A year of the meetings that repeat, by who was there. */
export function Meetings({ meetings = YEAR, from = new Date(2026, 0, 5), onChange, week = 37.5, locale = "en-GB", className, ...props }: MeetingsProps) {
  const [choice, setChoice] = useState<Record<string, MeetingChoice>>({});
  const [lit, setLit] = useState<{ id: string; i: number } | null>(null);
  useUntilPressed(lit !== null, () => setLit(null));
  const list = useMemo(
    () =>
      meetings.map((m) => {
        const held = m.came.filter((c): c is number => c !== null);
        const lately = held.slice(-8);
        const come = Math.round(lately.reduce((a, b) => a + b, 0) / Math.max(1, lately.length));
        return { ...m, held: held.length, come, empty: come < m.asked * 0.55 };
      }),
    [meetings],
  );
  /** Whether this week would have been held, and for how much of its time. */
  const kept = (m: (typeof list)[number], i: number, c: MeetingChoice) => (m.came[i] === null || c === "none" || (c === "half" && m.came.slice(0, i).filter((x) => x !== null).length % 2 === 1) ? 0 : c === "short" ? 0.5 : 1);
  const hours = (m: (typeof list)[number], c: MeetingChoice) => m.came.reduce<number>((n, x, i) => n + ((x ?? 0) * m.minutes * kept(m, i, c)) / 60, 0);
  const was = list.reduce((n, m) => n + hours(m, "as"), 0);
  const now = list.reduce((n, m) => n + hours(m, choice[m.id] ?? "as"), 0);
  const some = Object.values(choice).some((c) => c !== "as");
  const empty = list.filter((m) => m.empty);
  const set = (next: Record<string, MeetingChoice>) => {
    setChoice(next);
    onChange?.(next);
  };
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const dated = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const day = (i: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i * 7);
  const back = was - now;
  const first = some ? "hours it would have been." : `hours of people’s time went into these in ${from.getFullYear()}.`;
  const second = some ? `${whole.format(back)} hours back, or ${whole.format(back / week)} working weeks.` : `That is ${whole.format(was / week)} working weeks.${empty.length ? ` ${["", "One", "Two", "Three", "Four", "Five"][empty.length] ?? empty.length} of the meetings ${empty.length === 1 ? "has" : "have"} half emptied.` : ""}`;
  const weeks = Math.max(...list.map((m) => m.came.length));

  return (
    <section data-slot="moon-meetings" aria-label="Your meetings" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-1.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={now}
          ms={1200}
          format={(n) => whole.format(n)}
          said={`${whole.format(now)} ${first} ${second}`}
          action={
            (some || empty.length > 0) && (
              <Button size="sm" variant={some ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => set(some ? {} : Object.fromEntries(empty.map((m) => [m.id, "half"])))}>
                {some ? "Put it back" : "Halve the emptied ones"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{some ? <span className="font-[560] text-(--moon-success) tabular-nums">{second}</span> : second}</span>
        </Told>

        <ul className="mt-2">
          {list.map((m) => {
            const c = choice[m.id] ?? "as";
            const shown = lit?.id === m.id && m.came[lit.i] !== null ? lit.i : null;
            const point = (e: React.PointerEvent) => {
              const r = e.currentTarget.getBoundingClientRect();
              setLit({ id: m.id, i: Math.min(weeks - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * weeks))) });
            };
            return (
              <li key={m.id} className="border-b border-border/70 pt-3 pb-3.5 last:border-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <p className="min-w-0 flex-1 basis-[170px]">
                    <span className={cn("font-[560] transition-colors duration-300", c === "none" && "text-(--moon-subtle-foreground) line-through")}>{m.name}</span>
                    <span className="block text-[13px]/[18px] text-muted-foreground tabular-nums">
                      <span className={cn(m.empty && "text-(--moon-warning)")}>
                        {m.come} of {m.asked} still come
                      </span>
                      , for {long(m.minutes)}
                    </span>
                  </p>
                  <span className="w-[70px] text-end tabular-nums">
                    <span className="font-[560]">
                      <Count to={hours(m, c)} ms={900} format={(n) => whole.format(n)} />
                    </span>{" "}
                    hours
                  </span>
                  <Select items={CHOICES} value={c} onValueChange={(v) => set({ ...choice, [m.id]: v as MeetingChoice })}>
                    <SelectTrigger aria-label={`How to hold ${m.name}`} className="h-8 w-[172px] min-w-0 text-[13px]" />
                    <SelectContent>
                      {(Object.keys(CHOICES) as MeetingChoice[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {CHOICES[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div
                  aria-hidden
                  className="moon-rooms mt-2"
                  style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
                  onPointerDown={point}
                  onPointerMove={point}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setLit(null)}
                >
                  {m.came.map((n, i) => {
                    const k = kept(m, i, c);
                    return (
                      <span key={i} className="moon-rooms-week" data-not={n === null ? "" : undefined} data-out={n !== null && !k ? "" : undefined} data-short={k === 0.5 ? "" : undefined} data-lit={shown === i ? "" : undefined} style={{ "--v": ((n ?? 0) / m.asked).toFixed(3), "--late": `${i * 9}ms` } as React.CSSProperties}>
                        {n !== null && <span className="moon-rooms-came" />}
                      </span>
                    );
                  })}
                  {shown !== null && (
                    <span className="moon-say moon-rooms-say" style={{ "--x": (shown + 0.5) / weeks } as React.CSSProperties}>
                      <span className="block font-[560] text-foreground tabular-nums">
                        {m.came[shown]} of {m.asked} came
                      </span>
                      <span className="block text-muted-foreground tabular-nums">
                        The week of {dated.format(day(shown))}, {whole.format(((m.came[shown] ?? 0) * m.minutes) / 60)} hours between them
                      </span>
                    </span>
                  )}
                </div>
                <p className="sr-only">
                  Held {m.held} times. In the first weeks {m.came.find((x) => x !== null)} of {m.asked} came, and lately {m.come}.
                </p>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="relative mb-2 h-4 text-[12px]/[16px] text-(--moon-subtle-foreground)">
          {[0, 3, 6, 9].map((k) => (
            <span key={k} className="absolute" style={{ left: `${(((new Date(from.getFullYear(), k, 1).getTime() - from.getTime()) / 6048e5 / weeks) * 100).toFixed(2).replace(/^-.*/, "0")}%` }}>
              {new Date(from.getFullYear(), k, 1).toLocaleDateString(locale, { month: "long" })}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample year in a team of a dozen or so ---- */
const YEAR: Meeting[] = (() => {
  let seed = 41;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const make = (id: string, name: string, asked: number, minutes: number, begins: number, first: number, last: number, every = 1): Meeting => ({
    id,
    name,
    asked,
    minutes,
    came: Array.from({ length: 52 }, (_, i) => {
      // nobody meets at Easter, in the middle of August or at Christmas
      if (i < begins || (i - begins) % every || [13, 32, 33, 51].includes(i)) return null;
      const t = (i - begins) / (51 - begins);
      const share = first + (last - first) * (t < 0.15 ? t / 3 : 0.05 + ((t - 0.15) / 0.85) * 0.95);
      return Math.min(asked, Math.max(1, Math.round(asked * (share + (chance() - 0.5) * 0.17))));
    }),
  });
  return [
    make("all", "Monday, all of us", 14, 60, 0, 0.98, 0.36),
    make("plan", "What to do next", 8, 60, 0, 0.95, 0.88),
    make("launch", "Launch room", 11, 45, 8, 0.96, 0.27),
    make("look", "Looking at the work", 7, 90, 2, 0.9, 0.8, 2),
    make("numbers", "The numbers", 9, 30, 0, 0.8, 0.42),
  ];
})();
