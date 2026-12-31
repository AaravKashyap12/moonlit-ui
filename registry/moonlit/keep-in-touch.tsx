"use client";

import { Check, Undo2 } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Told, useUntilPressed } from "./count";
import "./moonlit.css";
import "./block.css";
import "./keep-in-touch.css";

/*
 * Who you haven’t spoken to for a while.
 *
 * “It’s been 60 days” means nothing by itself: with one friend that is how it has always been, and with another it has
 * never happened. So each person is a thread, tied at every time you spoke, and the end since the last hangs loose. It
 * hangs lower the longer it is than the two of you usually leave it. Speak, and it is picked up and tied.
 */

export type Friend = {
  id: string;
  name: string;
  /** Who they are to you. */
  who?: string;
  picture?: string;
  /** Every day you spoke, such as 2026-10-14. */
  spoke: string[];
  /** What it was about, the last time. */
  about?: string;
};
export type KeepInTouchProps = Omit<React.ComponentProps<"section">, "children"> & {
  people?: Friend[];
  now?: Date;
  /** How much longer than usual is quiet. */
  patience?: number;
  /** You spoke, or it was a mistake and you didn’t. */
  onSpoke?: (friend: Friend, spoke: boolean) => void;
  locale?: string;
};

const DAY = 864e5;
const TOP = 9;
const at = (s: string) => new Date(`${s}T12:00:00`).getTime();
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0;
const NUMBERS = ["Nobody", "One person", "Two people", "Three people", "Four people", "Five people", "Six people"];
const lasting = (d: number) => (d < 1 ? "today" : d < 2 ? "a day" : d < 60 ? `${Math.round(d)} days` : `${Math.round(d / 30.4)} months`);

/** Everybody you speak to, how often that is, and who has gone quiet. */
export function KeepInTouch({ people = SAMPLE_FRIENDS, now = new Date(2027, 0, 5, 18), patience = 1.6, onSpoke, locale = "en-GB", className, ...props }: KeepInTouchProps) {
  const [spoken, setSpoken] = useState<string[]>([]);
  const from = now.getTime() - 365 * DAY;
  const list = useMemo(
    () =>
      people
        .map((p) => {
          const days = p.spoke.map(at).sort((a, b) => a - b);
          const usual = Math.max(1, middle(days.slice(1).map((d, i) => (d - days[i]) / DAY)));
          const since = (now.getTime() - days[days.length - 1]) / DAY;
          return { p, days, usual, since, over: since / usual, quiet: since > usual * patience && since - usual > 3 };
        })
        .sort((a, b) => b.over - a.over),
    [people, now, patience],
  );
  const quiet = list.filter((f) => f.quiet && !spoken.includes(f.p.id));
  const next = quiet[0];
  const mark = (p: Friend, on: boolean) => {
    setSpoken((s) => (on ? [...s, p.id] : s.filter((i) => i !== p.id)));
    onSpoke?.(p, on);
  };
  const first = `${quiet.length === 1 ? "person has" : "people have"} gone quiet.`;
  const second = quiet.length ? "Quiet for them: longer than you two usually leave it." : "Everybody has heard from you as often as they usually do.";
  const months = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)).filter((d) => d.getTime() > from);

  return (
    <section data-slot="moon-keep-in-touch" aria-label="People" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-1.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={quiet.length}
          ms={500}
          said={`${NUMBERS[quiet.length] ?? `${quiet.length} people`} ${quiet.length > 1 ? "have" : "has"} gone quiet. ${second}`}
          action={
            next && (
              <Button size="sm" register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => mark(next.p, true)}>
                I’ve rung {next.p.name}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div aria-hidden className="mt-4 hidden grid-cols-[184px_minmax(0,1fr)_172px] text-[12px]/[16px] text-(--moon-subtle-foreground) @[620px]:grid">
          <span className="relative col-start-2 h-4">
            {months.map((d, i) => i % 3 === 0 && (
              <span key={i} className="absolute" style={{ left: `${((d.getTime() - from) / (365 * DAY)) * 100}%` }}>
                {d.toLocaleDateString(locale, { month: "short" })}
              </span>
            ))}
            <span className="absolute end-0 translate-x-1/2 font-[560] text-foreground">Today</span>
          </span>
        </div>
        <ul>
          {list.map((f) => {
            const done = spoken.includes(f.p.id);
            return (
              <li key={f.p.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-x-3 border-b border-border/70 py-2.5 last:border-0 @[620px]:grid-cols-[172px_minmax(0,1fr)_160px] @[620px]:py-1.5">
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={f.p.name} src={f.p.picture} size="sm" />
                  <span className="min-w-0">
                    <span className="block font-[550]">{f.p.name}</span>
                    {f.p.who && <span className="block text-[12px]/[16px] text-muted-foreground">{f.p.who}</span>}
                  </span>
                </span>
                <Thread f={f} from={from} now={now.getTime()} done={done} locale={locale} />
                <span className="flex items-center justify-end gap-2.5 @[620px]:ps-1">
                  <span className="text-end text-[13px]/[18px] tabular-nums @[620px]:whitespace-nowrap">
                    <span className={cn("block font-[560]", f.quiet && !done && "text-(--moon-warning)")}>{done ? "Today" : f.since < 1 ? "Today" : lasting(f.since)}</span>
                    <span className="block text-[12px]/[16px] text-muted-foreground">usually {lasting(f.usual)}</span>
                  </span>
                  <Button variant="secondary" size="icon-sm" register={false} className="moon-target" aria-label={done ? `You haven’t spoken to ${f.p.name} after all` : `You’ve spoken to ${f.p.name}`} onClick={() => mark(f.p, !done)}>
                    {done ? <Undo2 /> : <Check />}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

type Shown = { p: Friend; days: number[]; usual: number; since: number; over: number; quiet: boolean };
/** One person’s year. A thread sags with the time between two knots, and its end hangs by how late it is. */
function Thread({ f, from, now, done, locale }: { f: Shown; from: number; now: number; done: boolean; locale: string }) {
  const reduced = useReducedMotion();
  const loose = useRef<SVGPathElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState<number | null>(null);
  useUntilPressed(near !== null, () => setNear(null));
  const x = (t: number) => ((t - from) / (now - from)) * 100;
  const sag = (days: number) => Math.min(30, 2.5 * Math.sqrt(days));
  const seen = f.days.filter((d) => d >= from);
  const before = f.days.findLast((d) => d < from);
  const last = f.days[f.days.length - 1];
  const hang = Math.min(34, Math.max(2, f.over * 5.2));
  const state = useRef({ drop: done ? 0 : hang, deep: 0 });

  useEffect(() => {
    const a = Math.max(0, x(last));
    const draw = (drop: number, pluck: number) => {
      state.current = { drop, deep: pluck };
      const s = sag(f.since) * (1 - Math.min(1, drop / hang) * 0.35) + pluck;
      loose.current?.setAttribute("d", `M${a.toFixed(2)} ${TOP}C${(a + (100 - a) * 0.3).toFixed(2)} ${(TOP + s).toFixed(2)} ${(a + (100 - a) * 0.72).toFixed(2)} ${(TOP + drop + s * 0.75).toFixed(2)} 100 ${(TOP + drop).toFixed(2)}`);
      if (end.current) end.current.style.top = `${TOP + drop}px`;
    };
    const to = done ? 0 : hang;
    const was = state.current.drop;
    if (reduced || was === to) return draw(to, 0);
    // it is picked up at once, goes a little past, and comes to rest
    const run = animate(0, 1, { type: "spring", stiffness: 170, damping: done ? 9.5 : 13, mass: 0.9, onUpdate: (v) => draw(was + (to - was) * v, done ? (1 - v) * -7 : 0) });
    return () => run.stop();
    // it is drawn again when it is tied or let go, and when the person is another
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, reduced, f, from, now]);

  const dated = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const i = near === null ? -1 : f.days.indexOf(near);
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const best = seen.reduce<number | null>((b, d) => (Math.abs(x(d) - px) * r.width < 1400 && (b === null || Math.abs(x(d) - px) < Math.abs(x(b) - px)) ? d : b), null);
    setNear(best);
  };
  return (
    <div
      className="moon-kept-line order-last col-span-2 @[620px]:order-none @[620px]:col-span-1"
      onPointerDown={point}
      onPointerMove={point}
      onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
    >
      <svg aria-hidden viewBox="0 0 100 50" preserveAspectRatio="none">
        {(before === undefined ? seen : [before, ...seen]).slice(0, -1).map((d, k, all) => {
          const [a, b] = [Math.max(0, x(d)), x(all[k + 1] ?? last)];
          const s = sag(((all[k + 1] ?? last) - d) / DAY);
          return <path key={d} d={`M${a} ${TOP}Q${(a + b) / 2} ${TOP + s * 1.5} ${b} ${TOP}`} />;
        })}
        <path ref={loose} data-loose={done ? undefined : ""} data-quiet={f.quiet && !done ? "" : undefined} />
      </svg>
      {seen.map((d) => (
        <i key={d} aria-hidden className="moon-kept-line-knot" data-lit={near === d ? "" : undefined} style={{ "--x": x(d) / 100 } as React.CSSProperties} />
      ))}
      <span ref={end} aria-hidden className="moon-kept-line-end" data-quiet={f.quiet ? "" : undefined} style={{ opacity: done ? 0 : 1 }} />
      {done && <i aria-hidden className="moon-kept-line-knot" data-new="" style={{ "--x": 1 } as React.CSSProperties} />}
      <p className="sr-only">
        You last spoke {f.since < 1 || done ? "today" : `${lasting(f.since)} ago, on ${dated.format(last)}`}
        {f.p.about ? `, about ${f.p.about}` : ""}. Usually it is every {lasting(f.usual)}.
      </p>
      {near !== null && (
        <span aria-hidden className="moon-say moon-kept-line-say" style={{ "--x": x(near) / 100 } as React.CSSProperties}>
          <span className="block font-[560] text-foreground">{dated.format(near)}</span>
          <span className="block text-muted-foreground tabular-nums">{near === last && f.p.about ? `The last time, about ${f.p.about}` : i > 0 ? `${lasting((near - f.days[i - 1]) / DAY)} after the time before` : "The first time"}</span>
        </span>
      )}
    </div>
  );
}

/* ---- a sample of people, and none of them real ---- */
export const SAMPLE_FRIENDS: Friend[] = (() => {
  let seed = 17;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const today = Date.UTC(2027, 0, 5);
  const make = (id: string, name: string, who: string, every: number, since: number, about: string): Friend => {
    const spoke: string[] = [];
    for (let d = since; d < 400; d += Math.max(1, Math.round(every * (0.55 + chance() * 0.9)))) spoke.push(new Date(today - d * DAY).toISOString().slice(0, 10));
    return { id, name, who, about, spoke: spoke.reverse() };
  };
  return [
    make("1", "Marek", "From the old office", 16, 74, "a chair to give away"),
    make("2", "Ines", "Your oldest friend", 9, 31, "the harbour film"),
    make("3", "Dad", "On Sundays, mostly", 7, 19, "the gutter"),
    make("4", "Noor", "Two streets away", 12, 8, "the captions"),
    make("5", "Pia", "In another country", 58, 64, "nothing at all, for an hour"),
    make("6", "Tomas", "Plays on Thursdays", 14, 5, "Thursday"),
    make("7", "Aunt Vera", "Writes letters", 88, 40, "the winter of 1987"),
  ];
})();
