"use client";

import { Bus, Car, Footprints, Plane, Ship, TrainFront } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count } from "./count";
import { moonTonight } from "./engrave";
import { Slider } from "./slider";
import { sunOn } from "./sun";
import { TripView } from "./trip-view";
import "./moonlit.css";
import "./block.css";
import "./trip.css";

/*
 * A journey, and how late it can be.
 *
 * An itinerary is written for a day on which nothing goes wrong. This one can be made late. The day is the picture,
 * from the morning on the left to the night on the right, and every train and boat stands at the minute it gets in.
 * Take hold of one and pull it along: the platform closes up, and at some minute the next one goes without you and
 * everything after it slides on into the dark. That minute is the thing to know before you book.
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
  /** When the sun rises and sets that day. Left out, it’s worked out from the date, for about as far north as London. */
  sun?: { rises: Date; sets: Date };
  locale?: string;
};

const MIN = 6e4;
const ICONS = { train: TrainFront, boat: Ship, bus: Bus, plane: Plane, car: Car, walk: Footprints };
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];
/** Hours since the midnight before it all began. */
const hour = (t: Date | number, day: Date) => (Number(t) - day.getTime()) / 36e5;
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
export function Trip({ legs: given, earlier: sooner, defaultLate = 0, most = 90, sun, locale = "en-GB", className, ...props }: TripProps) {
  const legs = given ?? SAMPLE_LEGS;
  // the sample has an earlier train; a journey of your own has one if you say so
  const earlier = sooner ?? (given ? undefined : EARLIER);
  const [which, setWhich] = useState(0);
  const [late, setLate] = useState(defaultLate);
  const [early, setEarly] = useState(false);
  const [held, setHeld] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const pull = useRef<{ x: number; late: number } | null>(null);

  const first = early ? earlier : undefined;
  const now = run(legs, which, late, first);
  const plan = run(legs, 0, 0, first);
  /** The first minute at which something is missed, for whichever part is late. */
  const breaks = (i: number) => Array.from({ length: 301 }, (_, m) => m).find((m) => run(legs, i, m, first).some((r) => r.missed));
  const limit = breaks(which);
  const lost = now.findIndex((r) => r.missed);
  const last = now[now.length - 1];
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const day = new Date(legs[0].leaves.getFullYear(), legs[0].leaves.getMonth(), legs[0].leaves.getDate());
  const minutes = (t: number) => Math.round((t - day.getTime()) / MIN);
  const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
  const the = legs[which].name.replace(/^./, (c) => c.toUpperCase());
  const after = limit === undefined ? null : run(legs, which, limit, first);
  const gone = after ? after.findIndex((r) => r.missed) : -1;

  const headline = last.stuck ? "tomorrow, and a night somewhere on the way." : `at ${legs[legs.length - 1].to}.`;
  const [short, rest] =
    lost >= 0
      ? [`You’d have missed ${legs[lost].name} by ${lasting(Math.max(1, Math.round((now[lost - 1].arrives + (legs[lost].change ?? 0) * MIN - plan[lost].leaves) / MIN)))},`, `and waited ${lasting(now[lost].room)} at ${legs[lost].from} for the next.`]
      : limit === undefined
        ? [`${the} can be as late as it likes.`, ""]
        : [`${the} can be ${lasting(Math.max(0, limit - 1))} late.`, `After that you miss ${legs[gone].name}, and it’s ${after![after!.length - 1].stuck ? "tomorrow" : time.format(after![after!.length - 1].arrives)}.`];

  /* long enough for the worst of it, so that nothing moves off the end */
  const all = legs.flatMap((l) => [l.arrives, ...(l.later ?? []).map((o) => o.arrives)].map((d) => hour(d, day)));
  const [start, end] = [hour(legs[0].leaves, day), Math.max(...all)];
  const from = Math.min(start - (end - start) * 0.075, earlier ? hour(earlier.leaves, day) - 0.2 : Infinity);
  const to = end + (end - from) * 0.104;
  const light = sun ? { rises: hour(sun.rises, day), sets: hour(sun.sets, day) } : sunOn(day);
  const step = to - from > 30 ? 6 : 3;
  const hours = Array.from({ length: Math.floor(to / step) - Math.ceil(from / step) + 1 }, (_, i) => (Math.ceil(from / step) + i) * step).map((at) => ({ at, text: time.format(new Date(day.getFullYear(), day.getMonth(), day.getDate(), at)) }));

  /** Which part of the journey is under a pointer, if any is. */
  const under = (e: React.PointerEvent) => {
    const r = view.current!.getBoundingClientRect();
    const at = from + ((e.clientX - r.left) / r.width) * (to - from);
    const near = (10 / r.width) * (to - from);
    return e.clientY < r.top + r.height * 0.42 ? -1 : now.findIndex((l) => !l.stuck && at > hour(l.leaves, day) - near && at < hour(l.arrives, day) + near);
  };

  return (
    <section data-slot="moon-trip" aria-label="Your journey" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div
        ref={view}
        className="moon-trip-view"
        data-held={held ? "" : undefined}
        onPointerDown={(e) => {
          const i = e.button ? -1 : under(e);
          if (i < 0) return;
          if (i !== which) setWhich(i);
          pull.current = { x: e.clientX, late };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = pull.current;
          if (!p) return void (e.currentTarget.style.cursor = under(e) < 0 ? "" : "grab");
          if (!held && Math.abs(e.clientX - p.x) < 4) return;
          setHeld(true);
          setLate(Math.min(most, Math.max(0, Math.round(p.late + ((e.clientX - p.x) / view.current!.clientWidth) * (to - from) * 60))));
        }}
        onPointerUp={() => ((pull.current = null), setHeld(false))}
        onPointerCancel={() => ((pull.current = null), setHeld(false))}
      >
        <TripView
          key={legs.length}
          className="absolute inset-0 rounded-[inherit]"
          rides={legs.map((l, i) => ({
            by: l.by,
            from: l.from,
            to: l.to,
            leaves: hour(now[i].leaves, day),
            arrives: hour(now[i].arrives, day),
            plan: [hour(plan[i].leaves, day), hour(plan[i].arrives, day)],
            missed: now[i].missed,
            late: now[i].late / 36e5,
            tight: i > 0 && now[i].room < (l.change ?? 0) + 6,
            wait: now[i].stuck && !now[i - 1]?.stuck ? "until tomorrow" : undefined,
          }))}
          from={from}
          to={to}
          sun={light}
          moon={moonTonight(legs[0].leaves)}
          hours={hours}
          lasting={lasting}
          words={[186, 110]}
          duration={held ? 260 : 1250}
        />
        <div role="status" aria-label={`${time.format(last.arrives)} ${headline} ${short} ${rest}`.trim()} className="moon-trip-told">
          <span aria-hidden className="block text-[40px]/[42px] font-[540] tracking-[-0.045em] tabular-nums">
            <Count to={minutes(last.arrives)} ms={held ? 160 : 1100} format={clock} />
          </span>
          <span aria-hidden className="mt-0.5 block max-w-[21ch] text-[13px]/[18px] font-[480] text-pretty">
            {headline}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 px-3 pt-2.5 pb-2 @[560px]:px-4">
        <p aria-hidden className="min-w-0 flex-1 basis-[230px] text-pretty text-muted-foreground">
          <span className={cn("font-[560] transition-colors duration-(--moon-tempo-swap)", lost >= 0 ? "text-(--moon-warning)" : "text-foreground")}>{short}</span> {rest}
        </p>
        {earlier && (
          <Button size="sm" variant="secondary" register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => setEarly(!early)}>
            {early ? "Take the later one" : `Leave at ${time.format(earlier.leaves)} instead`}
          </Button>
        )}
      </div>

      <div className="moon-panel px-2 pt-2 pb-4 @[560px]:px-2.5">
        <ol className="moon-trip-legs" style={{ "--n": legs.length } as React.CSSProperties}>
          {legs.map((l, i) => {
            const r = now[i];
            const Icon = ICONS[l.by];
            return (
              <li key={l.id} className="min-w-0">
                <button type="button" aria-pressed={which === i} className="moon-trip-pick" onClick={() => setWhich(i)}>
                  <span className="block truncate text-[14px]/[19px] font-[550]">{l.from}</span>
                  <span className={cn("mt-px block text-[13px]/[18px] tabular-nums", r.missed ? "font-[540] text-(--moon-warning)" : "text-muted-foreground")}>
                    <span className="whitespace-nowrap">
                      {time.format(r.leaves)} to {time.format(r.arrives)}
                    </span>
                    {r.missed && (
                      <span className="ms-1.5 whitespace-nowrap">
                        <span className="sr-only">, </span>
                        {r.stuck ? "tomorrow" : `+${lasting(Math.round((r.leaves - plan[i].leaves) / MIN))}`}
                      </span>
                    )}
                    {i > 0 && !r.stuck && <span className="sr-only">, with {lasting(r.room)} to change</span>}
                  </span>
                  <Icon aria-hidden className="moon-trip-by" />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3.5 px-2 @[560px]:px-2.5">
          <Slider className="[overflow-wrap:break-word]" label={`${the} is late by, in minutes`} min={0} max={most} value={late} ticks={{ minor: 5, major: 15 }} onValueChange={(v) => (setHeld(true), setLate(v))} onValueCommitted={() => setHeld(false)} />
          <p className="mt-2 text-[13px]/[18px] text-muted-foreground">
            {NUMBERS[legs.length - 1] ?? legs.length - 1} {legs.length === 2 ? "change" : "changes"}. Press any part of it, or pull it along in the picture, to make that one late instead.
          </p>
        </div>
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
