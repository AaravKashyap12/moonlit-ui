"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Count } from "./count";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./status-page.css";

/*
 * A status page about you.
 *
 * “Elevated error rates in one region” is for whoever is mending it. What the person reading wants to know is whether
 * anything of theirs was lost. So under each time that something was wrong are the things they were doing then, each a
 * mark, and the ones it touched stand up. Most of the time the answer is that they were asleep, and that is worth
 * saying as well. It can be turned over, to see how it was for everybody.
 */

export type StatusMoment = {
  at: Date;
  /** What they did: “A letter to Ines”. */
  what: string;
  /** It was held up: when it went in the end. Leave it out if it wasn’t. */
  went?: Date;
  /** It was lost. */
  lost?: boolean;
};
export type StatusFault = {
  id: string;
  /** In plain words: “Letters went out slowly”. */
  what: string;
  from: Date;
  /** Leave it out while it is going on. */
  to?: Date;
  why?: string;
  /** What they were doing, from a while before to a while after. */
  yours: StatusMoment[];
  /** How many people it touched. */
  everybody: number;
};
export type StatusPageProps = Omit<React.ComponentProps<"section">, "children"> & {
  parts?: { name: string; ok: boolean }[];
  faults?: StatusFault[];
  now?: Date;
  /** How far back it looks, in days. */
  days?: number;
  /** When it was last looked at, in seconds. */
  checked?: number;
  locale?: string;
};

const MIN = 6e4;
const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const many = (n: number) => NUMBERS[n] ?? String(n);
const lasting = (ms: number) => {
  const m = Math.round(ms / MIN);
  return m < 60 ? `${m} ${m === 1 ? "minute" : "minutes"}` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
};

/** What works, what didn’t, and what that was to you. */
export function StatusPage({ parts = PARTS, faults = FAULTS, now = new Date(2026, 11, 31, 10, 20), days = 90, checked = 40, locale = "en-GB", className, ...props }: StatusPageProps) {
  const [who, setWho] = useState<"you" | "all">("you");
  const list = useMemo(() => [...faults].sort((a, b) => b.from.getTime() - a.from.getTime()), [faults]);
  const going = list.find((f) => !f.to);
  const all = list.flatMap((f) => f.yours);
  const held = all.filter((m) => m.went || m.lost);
  const lost = all.filter((m) => m.lost).length;
  const waiting = going?.yours.filter((m) => m.went === undefined && !m.lost && m.at >= going.from) ?? [];
  const wrong = parts.filter((p) => !p.ok);

  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const count = new Intl.NumberFormat(locale);
  const names = new Intl.ListFormat(locale, { type: "conjunction" });

  const title = going ? `${going.what} at the moment` : "All of it is working";
  const text = going ? (waiting.length ? `${many(waiting.length)} of yours ${waiting.length === 1 ? "is" : "are"} waiting, and will go by ${waiting.length === 1 ? "itself" : "themselves"}. There’s no need to send ${waiting.length === 1 ? "it" : "them"} again.` : "Nothing of yours is waiting.") : `We looked ${checked} seconds ago.`;
  const people = list.reduce((n, f) => n + f.everybody, 0);

  return (
    <section data-slot="moon-status-page" aria-label="Status" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-5">
        <div role="status">
          <h2 className="flex items-center gap-3 text-[clamp(23px,3.8cqw,32px)] leading-[1.14] font-[590] tracking-[-0.036em]">
            <span aria-hidden className="moon-status-dot !size-3" data-is={going || wrong.length ? "slow" : undefined} />
            {title}
          </h2>
          <p className="mt-1.5 text-[14px]/[21px] text-pretty text-muted-foreground">{text}</p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5">
          {parts.map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span aria-hidden className="moon-status-dot" data-is={p.ok ? undefined : "slow"} />
              {p.name}
              <span className={cn(p.ok ? "sr-only" : "text-(--moon-warning)")}>{p.ok ? " is working" : "slow"}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="moon-panel mt-[5px] px-4 pt-3.5 pb-1 @[560px]:px-6 @[560px]:pt-4">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-[230px] items-center gap-3">
            <span aria-hidden className="text-[38px]/[42px] font-[580] tracking-[-0.045em] tabular-nums">
              <Count to={who === "you" ? held.length : people} ms={900} format={(n) => count.format(Math.round(n))} />
            </span>
            <p className="min-w-0 text-[12.5px]/[17px] text-pretty text-muted-foreground" aria-live="polite">
              <span className="sr-only">{count.format(who === "you" ? held.length : people)} </span>
              {who === "you" ? (
                <>
                  {held.length === 1 ? "thing" : "things"} of yours {held.length === 1 ? "was" : "were"} held up in {days} days.
                  <span className="block font-[560] text-foreground">{lost ? `${many(lost)} ${lost === 1 ? "was" : "were"} lost, and we have written to you.` : held.length ? "None of them was lost." : "You wouldn’t have noticed."}</span>
                </>
              ) : (
                <>
                  people were held up by something in {days} days.
                  <span className="block">You were {held.length ? "one of them." : "not one of them."}</span>
                </>
              )}
            </p>
          </div>
          <Tabs value={who} onValueChange={(v) => setWho(v as "you" | "all")} className="gap-0">
            <TabsList aria-label="Whose">
              <TabsTab value="you">You</TabsTab>
              <TabsTab value="all">Everybody</TabsTab>
            </TabsList>
          </Tabs>
        </div>

        <ul className="mt-2">
          {list.map((f, k) => {
            const end = f.to?.getTime() ?? now.getTime();
            const long = end - f.from.getTime();
            // as much again on either side, so that what was ordinary can be seen as well
            const a = f.from.getTime() - Math.max(long * 0.7, 25 * MIN);
            const b = f.to ? end + Math.max(long * 0.7, 25 * MIN) : now.getTime() + 4 * MIN;
            const x = (t: number) => (t - a) / (b - a);
            const mine = f.yours.filter((m) => m.at.getTime() > a && m.at.getTime() < b);
            const hit = mine.filter((m) => m.went || m.lost || (!f.to && m.at >= f.from));
            const worst = Math.max(0, ...hit.map((m) => (m.went?.getTime() ?? now.getTime()) - m.at.getTime()));
            return (
              <li key={f.id} className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-2.5 border-b border-border/70 py-4 last:border-0 @[640px]:grid-cols-[minmax(0,0.86fr)_minmax(0,1fr)]">
                <div>
                  <h3 className="text-[14px]/[20px] font-[560]">{f.what}</h3>
                  <p className="text-muted-foreground tabular-nums">
                    {day.format(f.from).replace(",", "")}, {f.to ? `for ${lasting(long)}` : `since ${time.format(f.from)}`}
                  </p>
                  <p className="mt-1.5 text-pretty">
                    {who === "you" ? (
                      hit.length ? (
                        <>
                          <span className="font-[560] text-(--moon-brand-text)">
                            {hit.some((m) => m.lost) ? `${many(hit.filter((m) => m.lost).length)} of yours was lost.` : f.to ? `${many(hit.length)} of yours ${hit.length === 1 ? "was" : "were"} held up, for ${lasting(worst)}${hit.length === 1 ? "" : " at most"}.` : `${many(hit.length)} of yours ${hit.length === 1 ? "is" : "are"} waiting.`}
                          </span>{" "}
                          <span className="text-muted-foreground">{names.format(hit.slice(0, 3).map((m) => m.what)).replace(/^./, (c) => c.toUpperCase())}.</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">{mine.length ? "Everything you did went through." : f.from.getHours() < 7 || f.from.getHours() > 22 ? "You were asleep, or ought to have been." : "You weren’t here."}</span>
                      )
                    ) : (
                      <>
                        <span className="font-[560] tabular-nums">{count.format(f.everybody)} people.</span> <span className="text-muted-foreground">{f.why}</span>
                      </>
                    )}
                  </p>
                </div>
                <div aria-hidden>
                  <div className="moon-fault" data-all={who === "all" ? "" : undefined} style={{ "--late": `${k * 60}ms` } as React.CSSProperties}>
                    <span className="moon-fault-band" data-open={f.to ? undefined : ""} style={{ "--a": x(f.from.getTime()), "--b": f.to ? x(end) : 1 } as React.CSSProperties} />
                    <Crowd seed={k + 3} from={x(f.from.getTime())} to={f.to ? x(end) : 1} />
                    {mine.map((m, i) => {
                      const on = hit.includes(m);
                      // the first of them has the tallest arch, and the others go under it
                      const up = Math.min(3, hit.length - 1 - hit.indexOf(m));
                      return (
                        <span key={i} className="contents">
                          <span className="moon-fault-mark" data-hit={on ? "" : undefined} style={{ "--x": x(m.at.getTime()).toFixed(4), "--k": up } as React.CSSProperties} />
                          {m.went && <span className="moon-fault-wait" style={{ "--x": x(m.at.getTime()).toFixed(4), "--k": up, "--w": (Math.min(1, x(m.went.getTime())) - x(m.at.getTime())).toFixed(4) } as React.CSSProperties} />}
                        </span>
                      );
                    })}
                  </div>
                  <div className="relative mt-1.5 h-4 text-[11.5px]/[16px] text-(--moon-subtle-foreground) tabular-nums">
                    <span className="absolute -translate-x-1/2" style={{ left: `${x(f.from.getTime()) * 100}%` }}>
                      {time.format(f.from)}
                    </span>
                    <span className={cn("absolute", f.to ? "-translate-x-1/2" : "end-0")} style={f.to ? { left: `${x(end) * 100}%` } : undefined}>
                      {f.to ? time.format(f.to) : "Now"}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
          {!list.length && <li className="py-5 text-muted-foreground">Nothing has been wrong in {days} days.</li>}
        </ul>
      </div>
    </section>
  );
}

/** Everybody else, a column for each minute or so: pale if it went through, amber if it didn’t. */
function Crowd({ seed, from, to }: { seed: number; from: number; to: number }) {
  const bars = Array.from({ length: 60 }, (_, i) => {
    const h = 20 + 9 * Math.sin(i / 9 + seed) + 6 * Math.sin(i * 1.9 + seed * 3) + 3 * Math.sin(i * 5.1);
    const inside = (i + 0.5) / 60 > from && (i + 0.5) / 60 < to;
    return { h, bad: inside ? h * (0.34 + 0.12 * Math.sin(i * 2.3 + seed)) : 0 };
  });
  return (
    <svg className="moon-fault-crowd" viewBox="0 0 60 44" preserveAspectRatio="none">
      {bars.map((b, i) => (
        <g key={i}>
          <rect x={i + 0.14} y={44 - b.h} width=".72" height={b.h} fill="color-mix(in oklab, var(--muted-foreground) 26%, var(--card))" />
          {b.bad > 0 && <rect x={i + 0.14} y={44 - b.h} width=".72" height={b.bad} fill="var(--moon-amber)" />}
        </g>
      ))}
    </svg>
  );
}

/* ---- a sample of ninety days, and of somebody who writes letters ---- */
const PARTS = [
  { name: "Sending", ok: true },
  { name: "Reading", ok: true },
  { name: "Signing in", ok: true },
  { name: "Files", ok: true },
];
const at = (m: number, d: number, h: number, min = 0) => new Date(2026, m - 1, d, h, min);
const did = (m: number, d: number, list: [h: number, min: number, what: string, waited?: number][]): StatusMoment[] => list.map(([h, min, what, waited]) => ({ at: at(m, d, h, min), what, went: waited ? at(m, d, h, min + waited) : undefined }));
export const SAMPLE_FAULTS: StatusFault[] = [
  { id: "1", what: "Letters went out slowly", from: at(12, 22, 14, 10), to: at(12, 22, 14, 52), why: "A queue filled up, and nobody had been told it could.", everybody: 41200, yours: did(12, 22, [[13, 48, "a note to yourself"], [13, 55, "an answer to Tomas"], [14, 16, "a letter to Ines", 31], [14, 24, "the November bill", 25], [14, 41, "an answer to Noor", 12], [15, 5, "the opening page"], [15, 12, "a letter to Marek"]]) },
  { id: "2", what: "Nobody could sign in", from: at(12, 3, 3, 5), to: at(12, 3, 3, 26), why: "A certificate ran out. It renews itself now.", everybody: 2900, yours: [] },
  { id: "3", what: "Pictures didn’t load", from: at(11, 11, 9, 30), to: at(11, 11, 10, 45), why: "The shop that keeps them had a fault of its own.", everybody: 18400, yours: did(11, 11, [[8, 52, "a list"], [9, 41, "the harbour plan"], [9, 44, "a note"], [10, 12, "an answer to Pia"], [10, 31, "a list"], [11, 20, "a note"]]) },
];
const FAULTS = SAMPLE_FAULTS;
