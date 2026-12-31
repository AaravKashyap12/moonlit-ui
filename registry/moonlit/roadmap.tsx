"use client";

import { Slider } from "@base-ui/react/slider";
import { Check, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import "./moonlit.css";
import "./block.css";
import "./roadmap.css";

/*
 * A roadmap that remembers what it said.
 *
 * Roadmaps are always true, because they are rewritten every month. This one keeps every date it gave. Each thing has a
 * trail from where it was first promised to where it is now, and a hand goes through all of them: pull it back, and
 * the whole plan is as it was on that day, with nothing late yet and everything still possible.
 */

export type RoadmapItem = {
  id: string;
  what: string;
  /** Every time you gave a date for it: when you said it, and for when. */
  promises: { said: Date; for: Date }[];
  done?: Date;
  /** You decided against it. */
  dropped?: Date;
  /** Why it slipped, or was dropped. */
  why?: string;
};
export type RoadmapProps = Omit<React.ComponentProps<"section">, "children"> & {
  items?: RoadmapItem[];
  now?: Date;
  /** Days late that nobody would mind. */
  grace?: number;
  locale?: string;
};

const DAY = 864e5;
const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const lasting = (d: number) => (d < 11 ? `${Math.round(d)} days` : d < 60 ? `${Math.round(d / 7)} weeks` : `${Math.round(d / 30.4)} months`);

/** What is coming, what came, and when you said it would. */
export function Roadmap({ items = SAMPLE_PLAN, now = new Date(2026, 11, 31), grace = 7, locale = "en-GB", className, ...props }: RoadmapProps) {
  const reduced = useReducedMotion();
  const today = now.getTime();
  const all = items.flatMap((i) => i.promises.flatMap((p) => [p.said.getTime(), p.for.getTime()])).concat(today);
  const [start, end] = [Math.min(...all), Math.max(...all) + 20 * DAY];
  const [at, setAt] = useState(today);
  const moving = useRef(0);
  useEffect(() => () => cancelAnimationFrame(moving.current), []);
  const x = (t: number) => (t - start) / (end - start);
  const back = at < today - DAY / 2;

  const go = (to: number) => {
    cancelAnimationFrame(moving.current);
    if (reduced) return setAt(to);
    const [from, began] = [at, performance.now()];
    const step = (t: number) => {
      const p = Math.min(1, (t - began) / 1900);
      setAt(from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2));
      if (p < 1) moving.current = requestAnimationFrame(step);
    };
    moving.current = requestAnimationFrame(step);
  };

  /* the plan as it was on the day the hand is on */
  const rows = items.map((i) => {
    const said = i.promises.filter((p) => p.said.getTime() <= at + DAY / 2);
    const is = i.done && i.done.getTime() <= at ? "done" : i.dropped && i.dropped.getTime() <= at ? "dropped" : "coming";
    const first = said[0]?.for.getTime();
    const place = is === "done" ? i.done!.getTime() : (said[said.length - 1]?.for.getTime() ?? first);
    return { i, said, is, first, place, late: first === undefined || place === undefined ? 0 : (place - first) / DAY };
  });
  const known = rows.filter((r) => r.first !== undefined);
  const came = known.filter((r) => r.is === "done");
  const kept = came.filter((r) => r.late <= grace);
  const slips = known.filter((r) => r.is !== "dropped" && r.late > grace);
  const usual = [...slips].sort((a, b) => a.late - b.late)[Math.floor(slips.length / 2)]?.late ?? 0;
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const month = new Intl.DateTimeFormat(locale, { month: "long" });
  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

  const first = came.length ? `of the ${came.length} that ${back ? "were" : "are"} here came when we first said.` : `had come yet, on ${day.format(at)}.`;
  const second = slips.length ? `${NUMBERS[slips.length] ?? slips.length} ${slips.length === 1 ? "has" : "have"} slipped, by ${lasting(usual)} or so.` : "Nothing was late, and everything was still possible.";
  const months = Array.from({ length: 24 }, (_, i) => new Date(new Date(start).getFullYear(), new Date(start).getMonth() + 1 + i, 1).getTime()).filter((t) => t < end);

  return (
    <section data-slot="moon-roadmap" aria-label="Roadmap" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-4 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={kept.length}
          ms={300}
          said={`${kept.length} ${first} ${second}`}
          action={
            <Button size="sm" variant={back ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => go(back ? today : start + DAY)}>
              {back ? "Back to today" : `What we said in ${month.format(start)}`}
            </Button>
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div className="moon-road mt-5">
          <ul>
            {rows.map((r) => (
              <li key={r.i.id} className="moon-road-row">
                <p className={cn("moon-road-what transition-opacity duration-300", r.first === undefined && "opacity-0")}>
                  <span className={cn("block text-[13.5px]/[19px] font-[550]", r.is === "dropped" && "text-muted-foreground line-through")}>{r.i.what}</span>
                  <span className={cn("hidden truncate text-[12px]/[16px] @[720px]:block", r.late > grace && r.is !== "dropped" ? "text-(--moon-warning)" : "text-muted-foreground")}>{told(r, grace, day)}</span>
                  <span className="sr-only @[720px]:hidden">. {told(r, grace, day)}</span>
                </p>
                {r.first !== undefined && r.place !== undefined && (
                  <span aria-hidden className="moon-road-line">
                    <span className="moon-road-slip" style={{ "--a": x(r.first).toFixed(5), "--b": x(Math.max(r.first, r.place)).toFixed(5), opacity: r.late > 0 && r.is !== "dropped" ? 1 : 0 } as React.CSSProperties} />
                    {r.said.slice(0, -1).map((p) => (
                      <span key={p.said.getTime()} className="moon-road-said" style={{ "--x": x(p.for.getTime()).toFixed(5) } as React.CSSProperties} />
                    ))}
                    {r.is === "done" && r.late > 0 && <span className="moon-road-said" style={{ "--x": x(r.said[r.said.length - 1].for.getTime()).toFixed(5) } as React.CSSProperties} />}
                    <span className="moon-road-now" data-is={r.is} style={{ "--x": x(r.place).toFixed(5) } as React.CSSProperties}>
                      {r.is === "done" ? <Check className="size-3" strokeWidth={3.2} /> : r.is === "dropped" ? <X className="size-3" strokeWidth={3.2} /> : null}
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
          <Slider.Root
            value={Math.round((at - start) / DAY)}
            min={0}
            max={Math.round((end - start) / DAY)}
            step={1}
            largeStep={30}
            onValueChange={(v) => {
              cancelAnimationFrame(moving.current);
              // nobody knows what will have slipped by next month
              setAt(Math.min(today, start + (v as number) * DAY));
            }}
            className="moon-road-field"
          >
            <Slider.Control className="size-full touch-pan-y cursor-ew-resize">
              <Slider.Track className="relative size-full">
                <Slider.Thumb className="moon-road-hand" aria-label="The plan as it was on" getAriaValueText={() => `${day.format(at)}. ${kept.length} ${first} ${second}`}>
                  <span aria-hidden style={{ "--nudge": `${Math.max(0, 0.5 - x(at) * 6) * 40}px` } as React.CSSProperties}>
                    {back ? short.format(at) : "Today"}
                  </span>
                </Slider.Thumb>
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
          <div aria-hidden className="moon-road-axis">
            {months.map((t, i) => (
              <span key={t} className={cn(i % 3 && "hidden", i % 3 === 0 && i % 6 && "@max-[480px]:hidden")} style={{ left: `${x(t) * 100}%`, translate: x(t) > 0.96 ? "-100% 0" : undefined, opacity: Math.abs(x(t) - x(at)) < 0.09 ? 0 : 1 }}>
                {new Date(t).toLocaleDateString(locale, { month: "short" })}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          {(
            [
              [<span key="c" className="grid size-3.5 place-items-center rounded-full bg-(--moon-success) text-(--moon-success-foreground)"><Check className="size-2.5" strokeWidth={3.4} /></span>, "Here"],
              [<span key="o" className="block size-3.5 rounded-full shadow-[inset_0_0_0_2px_var(--moon-brand)]" />, "Coming"],
              [<span key="s" className="flex items-center"><span className="size-2 rounded-full shadow-[inset_0_0_0_1.75px_var(--moon-amber)]" /><span className="h-1 w-4 rounded-full bg-(--moon-amber)" /></span>, "First promised, and how far it went"],
            ] as const
          )
            // nothing to explain if no date was ever moved
            .slice(0, items.some((i) => i.promises.length > 1) ? 3 : 2)
            .map(([m, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden>{m}</span> {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function told(r: { i: RoadmapItem; is: string; late: number; first?: number; place?: number }, grace: number, day: Intl.DateTimeFormat) {
  if (r.first === undefined || r.place === undefined) return "Not thought of yet";
  if (r.is === "dropped") return r.i.why ?? "We decided not to";
  const late = r.late > grace;
  if (r.is === "done") return late ? `${lasting(r.late)} late${r.i.why ? `. ${r.i.why}` : ""}` : r.late < -grace ? `${lasting(-r.late)} early` : `On ${day.format(r.place)}, as we said`;
  return late ? `${day.format(r.place)}, not ${day.format(r.first)}` : `For ${day.format(r.place)}`;
}

/* ---- a sample year of promises ---- */
const on = (y: number, m: number, d = 1) => new Date(y, m - 1, d);
export const SAMPLE_PLAN: RoadmapItem[] = [
  { id: "1", what: "Search in every note", promises: [{ said: on(2026, 1, 8), for: on(2026, 2, 16) }], done: on(2026, 2, 18) },
  { id: "2", what: "Spanish", promises: [{ said: on(2026, 1, 8), for: on(2026, 3, 9) }, { said: on(2026, 3, 2), for: on(2026, 4, 27) }], done: on(2026, 5, 6), why: "It was more than words" },
  { id: "3", what: "Sums in tables", promises: [{ said: on(2026, 1, 8), for: on(2026, 5, 11) }, { said: on(2026, 4, 28), for: on(2026, 8, 3) }, { said: on(2026, 7, 20), for: on(2026, 11, 2) }, { said: on(2026, 10, 26), for: on(2027, 2, 15) }], why: "We began again twice" },
  { id: "4", what: "Take it all with you", promises: [{ said: on(2026, 1, 8), for: on(2026, 6, 8) }], done: on(2026, 5, 27) },
  { id: "5", what: "A dark page", promises: [{ said: on(2026, 2, 20), for: on(2026, 4, 6) }], done: on(2026, 4, 9) },
  { id: "6", what: "Drawing with a finger", promises: [{ said: on(2026, 1, 8), for: on(2026, 7, 13) }], dropped: on(2026, 6, 30), why: "Forty tried it, three came back" },
  { id: "7", what: "All of it on a telephone", promises: [{ said: on(2026, 3, 12), for: on(2026, 9, 7) }, { said: on(2026, 8, 24), for: on(2026, 10, 19) }], done: on(2026, 10, 30), why: "The keyboard" },
  { id: "8", what: "Somebody to ask at night", promises: [{ said: on(2026, 6, 4), for: on(2026, 11, 16) }], done: on(2026, 11, 20) },
  { id: "9", what: "Share one note with anybody", promises: [{ said: on(2026, 7, 20), for: on(2026, 12, 7) }, { said: on(2026, 12, 3), for: on(2027, 1, 25) }] },
  { id: "10", what: "A calendar beside the notes", promises: [{ said: on(2026, 10, 26), for: on(2027, 4, 12) }] },
];
