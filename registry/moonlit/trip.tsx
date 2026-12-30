"use client";

import { Bus, Car, Footprints, Plane, Ship, TrainFront } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import { Slider } from "./slider";
import "./moonlit.css";
import "./block.css";
import "./trip.css";

/*
 * A journey, and how late it can be.
 *
 * An itinerary is written for a day on which nothing goes wrong. This one can be made late. Choose which part of it,
 * and slide: the rest is pushed along, the room for changing closes up, and at some minute a boat goes without you
 * and everything after it is another evening. That minute is the thing to know before you book.
 */

export type TripTime = { leaves: Date; arrives: Date };
export type TripLeg = TripTime & {
  id: string;
  by: "train" | "boat" | "bus" | "plane" | "car" | "walk";
  from: string;
  to: string;
  /** What it is called in a sentence: “the boat”. */
  name: string;
  /** Minutes it takes to change on to it. */
  change?: number;
  /** The ones after it, if it’s missed. */
  later?: TripTime[];
};
export type TripProps = Omit<React.ComponentProps<"section">, "children"> & {
  legs?: TripLeg[];
  /** The first one before the first one, if they’d get up for it. */
  earlier?: TripTime;
  defaultLate?: number;
  /** The most it can be made late by, in minutes. */
  most?: number;
  locale?: string;
};

const MIN = 6e4;
const ICONS = { train: TrainFront, boat: Ship, bus: Bus, plane: Plane, car: Car, walk: Footprints };
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];
const lasting = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}`);

type Ride = { leaves: number; arrives: number; missed: boolean; stuck: boolean; room: number; late: number };
/** What the day becomes, if one part of it is so many minutes late. */
function run(legs: TripLeg[], which: number, late: number, first?: TripTime): Ride[] {
  let here = -Infinity;
  let stuck = false;
  return legs.map((l, i) => {
    const plan: TripTime = i === 0 && first ? first : l;
    const options = [plan, ...(l.later ?? [])];
    const need = here + (l.change ?? 0) * MIN;
    const at = options.findIndex((o) => o.leaves.getTime() >= need);
    // when there is no later one, it is the same tomorrow
    if (at < 0) stuck = true;
    const go = at < 0 ? { leaves: plan.leaves.getTime() + 864e5, arrives: plan.arrives.getTime() + 864e5 } : { leaves: options[at].leaves.getTime(), arrives: options[at].arrives.getTime() };
    const extra = i === which ? late * MIN : 0;
    const room = here === -Infinity ? 0 : Math.round((go.leaves - here) / MIN);
    here = go.arrives + extra;
    return { leaves: go.leaves, arrives: here, missed: at !== 0, stuck, room, late: extra };
  });
}

/** Every part of a journey, the room between them, and the minute at which it falls to pieces. */
export function Trip({ legs = SAMPLE_LEGS, earlier = EARLIER, defaultLate = 0, most = 90, locale = "en-GB", className, ...props }: TripProps) {
  const [which, setWhich] = useState(0);
  const [late, setLate] = useState(defaultLate);
  const [early, setEarly] = useState(false);
  const [held, setHeld] = useState(false);

  const first = early ? earlier : undefined;
  const now = run(legs, which, late, first);
  const plan = run(legs, 0, 0, first);
  /** The first minute at which something is missed, for whichever part is late. */
  const breaks = (i: number) => Array.from({ length: 301 }, (_, m) => m).find((m) => run(legs, i, m, first).some((r) => r.missed));
  const limit = breaks(which);
  const lost = now.findIndex((r) => r.missed);
  const last = now[now.length - 1];
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const minutes = (t: number) => Math.round((t - new Date(legs[0].leaves.getFullYear(), legs[0].leaves.getMonth(), legs[0].leaves.getDate()).getTime()) / MIN);
  const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
  const the = legs[which].name.replace(/^./, (c) => c.toUpperCase());
  const after = limit === undefined ? null : run(legs, which, limit, first);
  const gone = after ? after.findIndex((r) => r.missed) : -1;

  const headline = last.stuck ? "tomorrow, and a night somewhere on the way." : `at ${legs[legs.length - 1].to}.`;
  const second =
    lost >= 0
      ? `You’d have missed ${legs[lost].name} by ${lasting(Math.max(1, Math.round((now[lost - 1].arrives + (legs[lost].change ?? 0) * MIN - plan[lost].leaves) / MIN)))}, and waited ${lasting(now[lost].room)} at ${legs[lost].from} for the next.`
      : limit === undefined
        ? `${the} can be as late as it likes.`
        : `${the} can be ${lasting(Math.max(0, limit - 1))} late. After that you miss ${legs[gone].name}, and it’s ${after![after!.length - 1].stuck ? "tomorrow" : time.format(after![after!.length - 1].arrives)}.`;

  /* long enough for the worst of it, so that nothing moves off the end */
  const start = Math.min(legs[0].leaves.getTime(), earlier?.leaves.getTime() ?? Infinity) - 10 * MIN;
  const end = Math.max(...legs.flatMap((l) => [l.arrives, ...(l.later ?? []).map((o) => o.arrives)].map((d) => d.getTime()))) + 25 * MIN;
  const x = (t: number) => ((Math.min(end, t) - start) / (end - start)).toFixed(5);
  const hours = Array.from({ length: 24 }, (_, i) => new Date(legs[0].leaves.getFullYear(), legs[0].leaves.getMonth(), legs[0].leaves.getDate(), i).getTime()).filter((t) => t > start && t < end);

  return (
    <section data-slot="moon-trip" aria-label="Your journey" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-4 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={minutes(last.arrives)}
          ms={held ? 160 : 800}
          format={clock}
          said={`${time.format(last.arrives)} ${headline} ${second}`}
          action={
            earlier && (
              <Button size="sm" variant={early ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => setEarly(!early)}>
                {early ? "Take the later one" : `Leave at ${time.format(earlier.leaves)} instead`}
              </Button>
            )
          }
        >
          {headline}
          <span className={cn("block", lost >= 0 && "text-(--moon-warning)")}>{second}</span>
        </Told>

        <ol className="moon-trip mt-5" data-held={held ? "" : undefined}>
          {legs.map((l, i) => {
            const r = now[i];
            const Icon = ICONS[l.by];
            const planned = plan[i];
            return (
              <li key={l.id} className="moon-trip-leg" style={{ "--late": `${i * 70}ms` } as React.CSSProperties}>
                <button type="button" aria-pressed={which === i} className="moon-trip-pick moon-target @[680px]:flex @[680px]:h-full @[680px]:w-[210px] @[680px]:items-center" onClick={() => setWhich(i)}>
                  <span className="flex items-center gap-2.5">
                    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-[8px] transition-colors duration-200", which === i ? "bg-foreground text-background" : "bg-(--moon-well) text-muted-foreground")}>
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13.5px]/[18px] font-[550]">{l.from}</span>
                      <span className={cn("block text-[12.5px]/[16px] tabular-nums", r.missed ? "font-[540] text-(--moon-warning)" : "text-muted-foreground")}>
                        {time.format(r.leaves)} to {time.format(r.arrives)}
                        {r.stuck ? ", tomorrow" : r.missed ? ", the next one" : ""}
                        {i > 0 && !r.stuck && <span className="font-[450] text-muted-foreground @[680px]:sr-only">, with {lasting(r.room)} to change</span>}
                      </span>
                    </span>
                  </span>
                </button>
                <span aria-hidden className="moon-trip-line">
                  {i > 0 && !r.stuck && (
                    <span className="moon-trip-room" data-tight={r.room < (l.change ?? 0) + 6 ? "" : undefined} data-flip={(now[i].leaves - start) / (end - start) > 0.86 ? "" : undefined} style={{ "--a": x(now[i - 1].arrives), "--b": x(r.leaves) } as React.CSSProperties}>
                      <span>{lasting(r.room)}</span>
                    </span>
                  )}
                  <span className="moon-trip-gone" style={{ "--a": x(planned.leaves), "--b": x(planned.arrives), opacity: r.missed ? 1 : 0 } as React.CSSProperties} />
                  <span className="moon-trip-ride" data-is={r.missed ? "later" : undefined} style={{ "--a": x(r.leaves), "--b": x(r.arrives - r.late) } as React.CSSProperties} />
                  <span className="moon-trip-over" style={{ "--a": x(r.arrives - r.late), "--b": x(r.arrives) } as React.CSSProperties} />
                </span>
              </li>
            );
          })}
          <li aria-hidden className="moon-trip-axis">
            {hours.map((t, i) => (
              <span key={t} className={cn(i % 3 !== 1 && "hidden", i % 6 !== 1 && "@max-[480px]:hidden")} style={{ left: `${Number(x(t)) * 100}%` }}>
                {time.format(t)}
              </span>
            ))}
          </li>
        </ol>
      </div>
      <div className="moon-panel mt-[5px] px-4 pt-3.5 pb-4 @[560px]:px-5">
        <Slider className="[overflow-wrap:break-word]" label={`${the} is late by, in minutes`} min={0} max={most} value={late} ticks={{ minor: 5, major: 15 }} onValueChange={(v) => (setHeld(true), setLate(v))} onValueCommitted={() => setHeld(false)} />
        <p className="mt-2 text-[12.5px]/[18px] text-muted-foreground">
          {NUMBERS[legs.length - 1] ?? legs.length - 1} {legs.length === 2 ? "change" : "changes"}. Press any part of it to make that one late instead.
        </p>
      </div>
    </section>
  );
}

/* ---- a sample journey. The places and the times are made up ---- */
const at = (h: number, m: number) => new Date(2027, 2, 12, h, m);
const go = (a: [number, number], b: [number, number]): TripTime => ({ leaves: at(...a), arrives: at(...b) });
const EARLIER = go([8, 10], [9, 52]);
export const SAMPLE_LEGS: TripLeg[] = [
  { id: "1", by: "train", from: "Home", to: "Halden", name: "the first train", ...go([9, 10], [10, 52]) },
  { id: "2", by: "train", from: "Halden", to: "Port of Aske", name: "the second train", change: 8, ...go([11, 26], [13, 40]), later: [go([12, 26], [14, 40]), go([13, 26], [15, 40])] },
  { id: "3", by: "boat", from: "Port of Aske", to: "Norhavn", name: "the boat", change: 20, ...go([14, 30], [17, 45]), later: [go([18, 30], [21, 45])] },
  { id: "4", by: "bus", from: "Norhavn", to: "the house", name: "the bus", change: 5, ...go([18, 5], [18, 40]), later: [go([19, 5], [19, 40]), go([22, 5], [22, 40])] },
];
