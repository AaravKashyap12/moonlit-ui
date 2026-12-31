"use client";

import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told, useGlide, useUntilPressed } from "./count";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./home-energy.css";

/*
 * What your home uses when you aren’t using it.
 *
 * Everybody looks at the peaks, because they are tall: the oven, the shower, the wash. But they are only there for
 * half an hour. Under all of them, day and night, is a floor that never moves, and in most homes it is a third of the
 * bill. So the week is drawn standing on it, and the floor is made of the things it is made of. Turn one off, and the
 * whole week comes down.
 */

export type AlwaysOn = {
  id: string;
  name: string;
  watts: number;
  /** Something that has to be on, like a fridge. */
  must?: boolean;
  note?: string;
};
export type HomeEnergyProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** What was used in each half hour of a week, in watts, floor and all: 336 of them. */
  week?: number[];
  /** What the floor is made of. */
  always?: AlwaysOn[];
  /** The price of a unit, in pounds or whatever it is. */
  price?: number;
  from?: Date;
  /** Watts above this run off the top, so that the floor can be seen. */
  ceiling?: number;
  onChange?: (off: string[]) => void;
  currency?: string;
  locale?: string;
};

const HALVES = 48;

/** A week of power, and the part of it that is never turned off. */
export function HomeEnergy({ week = WEEK, always = SAMPLE_FLOOR, price = 0.26, from = new Date(2027, 0, 4), ceiling = 1300, onChange, currency = "GBP", locale = "en-GB", className, ...props }: HomeEnergyProps) {
  const [off, setOff] = useState<string[]>([]);
  const [lit, setLit] = useState<string | null>(null);
  const [near, setNear] = useState<number | null>(null);
  useUntilPressed(near !== null, () => setNear(null));
  const layers = useRef<(HTMLElement | null)[]>([]);
  const used = useRef<SVGGElement>(null);

  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const watts = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  /** Of one watt, for a year. */
  const year = (365 * 24 * price) / 1000;
  const known = always.reduce((n, a) => n + a.watts, 0);
  const lowest = useMemo(() => [...week].sort((a, b) => a - b)[Math.floor(week.length * 0.03)] ?? 0, [week]);
  /* what nobody has found yet is part of the floor as well */
  const floor = useMemo<AlwaysOn[]>(() => (lowest - known > 4 ? [...always, { id: "\0rest", name: "Something else", watts: Math.round(lowest - known), note: "Nobody has found it yet", must: true }] : always), [always, known, lowest]);
  const all = floor.reduce((n, a) => n + a.watts, 0);
  const now = floor.reduce((n, a) => n + (off.includes(a.id) ? 0 : a.watts), 0);
  const spare = floor.filter((a) => !a.must);
  const tallest = Math.max(...week);
  const whichever = week.reduce((n, w) => n + w, 0) / week.length;

  /* from the bottom up: what has to be on, and then the rest, the hungriest last */
  const order = useMemo(() => [...floor].sort((a, b) => Number(!!b.must) - Number(!!a.must) || a.watts - b.watts), [floor]);
  useGlide(
    order.map((a) => (off.includes(a.id) ? 0 : a.watts)),
    (now) => {
      let low = 0;
      now.forEach((w, i) => {
        layers.current[i]?.style.setProperty("--low", (low / ceiling).toFixed(5));
        layers.current[i]?.style.setProperty("--tall", (w / ceiling).toFixed(5));
        low += w;
      });
      used.current?.setAttribute("transform", `translate(0 ${(((all - low) / ceiling) * 100).toFixed(3)})`);
    },
    900,
    260,
  );
  const shape = useMemo(() => {
    const y = (w: number) => (100 - (Math.max(all, w) / ceiling) * 100).toFixed(2);
    return `M0 ${y(0)}${week.map((w, i) => `V${y(w)}H${(((i + 1) / week.length) * 100).toFixed(3)}`).join("")}V${y(0)}Z`;
  }, [week, all, ceiling]);

  const toggle = (next: string[]) => {
    setOff(next);
    onChange?.(next);
  };
  const some = off.length > 0;
  const saved = (all - now) * year;
  const first = some ? "a year, for what would still be on." : "a year, for what is never turned off.";
  const share = Math.round((all / whichever) * 100);
  const second = some ? `${whole.format(saved)} less, and nothing you would miss.` : `${watts.format(all)} watts, day and night. It is ${share}% of what you use.`;
  const time = (i: number) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 0, i * 30);
    return `${d.toLocaleDateString(locale, { weekday: "long" })}, ${d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`;
  };
  const w = near === null ? 0 : week[near];
  const say = near === null ? null : { title: time(near), text: `${watts.format(w)} watts, ${w - all > 60 ? `${watts.format(w - all)} of them for something you were doing` : "and nobody was using any of it"}` };
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setNear(Math.min(week.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * week.length))));
  };

  return (
    <section data-slot="moon-home-energy" aria-label="What your home uses" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={now * year}
          ms={1100}
          format={(n) => whole.format(n)}
          said={`${whole.format(now * year)} ${first} ${second}`}
          action={
            spare.length > 0 && (
              <Button size="sm" variant={some ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => toggle(some ? [] : spare.map((a) => a.id))}>
                {some ? "Put it back" : "Turn off what can be"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">
            {some ? (
              <>
                <span className="font-[560] text-(--moon-success) tabular-nums">{whole.format(saved)} less</span>, and nothing you would miss.
              </>
            ) : (
              second
            )}
          </span>
        </Told>

        <div
          role="group"
          tabIndex={0}
          aria-label="What was used in each half hour of the week. The left and right arrows go from one to the next."
          className="moon-power mt-5"
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
          onBlur={() => setNear(null)}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: HALVES, PageUp: -HALVES }[e.key];
            if (e.key === "Escape") setNear(null);
            if (!by) return;
            e.preventDefault();
            setNear((n) => Math.min(week.length - 1, Math.max(0, n === null ? 0 : n + by)));
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} aria-hidden className="moon-power-day" style={{ left: `${((i + 1) / 7) * 100}%` }} />
          ))}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
            <g ref={used}>
              <path className="moon-power-used" d={shape} />
            </g>
          </svg>
          {order.map((a, i) => (
            <span key={a.id} ref={(el) => void (layers.current[i] = el)} aria-hidden className="moon-power-layer" data-must={a.must ? "" : undefined} data-lit={lit === a.id ? "" : undefined} />
          ))}
          <span aria-hidden className="moon-power-was" style={{ "--low": all / ceiling, opacity: some ? 1 : 0 } as React.CSSProperties} />
          {near !== null && <span aria-hidden className="moon-power-at" style={{ "--x": (near + 0.5) / week.length } as React.CSSProperties} />}
          {say && near !== null && (
            <span aria-hidden className="moon-say moon-power-say" style={{ [near < week.length / 2 ? "left" : "right"]: `min(calc(${((near < week.length / 2 ? near + 1 : week.length - near) / week.length) * 100}% + 9px), calc(100% - 200px))` }}>
              <span className="block font-[560] text-foreground">{say.title}</span>
              <span className="block text-muted-foreground tabular-nums">{say.text}</span>
            </span>
          )}
        </div>
        <div aria-hidden className="mt-2 grid grid-cols-7 text-[12px]/[16px] text-(--moon-subtle-foreground)">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{new Date(from.getFullYear(), from.getMonth(), from.getDate() + i).toLocaleDateString(locale, { weekday: "short" })}</span>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}.` : ""}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          {[
            ["bg-[color-mix(in_oklab,var(--muted-foreground)_40%,var(--card))]", "What you did"],
            ["bg-(--moon-brand)", "Never off, and could be"],
            ["bg-[color-mix(in_oklab,var(--moon-brand)_45%,var(--card))]", "Has to be on"],
          ].map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 rounded-[3px]", c)} /> {t}
            </span>
          ))}
          {/* some of it is taller than the picture, and that is said */}
          {tallest > ceiling * 1.05 && <span className="tabular-nums @[560px]:ms-auto">The tallest go on, to {watts.format(tallest)} watts</span>}
        </div>
      </div>

      <ul className="moon-panel mt-[5px] px-4 py-1 @[560px]:px-5">
        {[...order].reverse().map((a) => {
          const gone = off.includes(a.id);
          return (
            <li key={a.id} className="flex items-center gap-3 border-b border-border/70 py-2.5 last:border-0" onPointerEnter={(e) => e.pointerType === "mouse" && setLit(a.id)} onPointerLeave={() => setLit(null)}>
              {a.must ? <span aria-hidden className="grid w-8 shrink-0 place-items-center"><span className="size-2.5 rounded-[3px] bg-[color-mix(in_oklab,var(--moon-brand)_45%,var(--card))]" /></span> : <Switch size="sm" checked={!gone} aria-label={`${a.name} on`} onCheckedChange={(on) => toggle(on ? off.filter((i) => i !== a.id) : [...off, a.id])} />}
              <span className={cn("min-w-0 flex-1 transition-colors duration-300", gone && "text-muted-foreground")}>
                <span className="font-[540]">{a.name}</span>
                {a.note && <span className="block text-[13px]/[18px] text-muted-foreground">{a.note}</span>}
              </span>
              <span className="text-end tabular-nums">
                <span className={cn("block font-[540]", gone && "text-muted-foreground line-through")}>{whole.format(a.watts * year)} a year</span>
                <span className="block text-[13px]/[18px] text-muted-foreground">{watts.format(a.watts)} watts</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---- a sample house in January ---- */
export const SAMPLE_FLOOR: AlwaysOn[] = [
  { id: "fridge", name: "Fridge", watts: 34, must: true, note: "It has to be" },
  { id: "net", name: "Broadband", watts: 13, must: true, note: "Unless you sleep better without" },
  { id: "freezer", name: "Old freezer in the garage", watts: 71, note: "There are some peas in it" },
  { id: "tv", name: "The box under the television", watts: 22, note: "It is only ever asleep" },
  { id: "rail", name: "Heated towel rail", watts: 58, note: "Somebody pressed it in November" },
  { id: "office", name: "Printer and speakers", watts: 16, note: "Waiting to be asked" },
];
const WEEK: number[] = (() => {
  let seed = 53;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: number[] = [];
  for (let d = 0; d < 7; d++) {
    const end = d > 4;
    const day = Array.from({ length: HALVES }, () => 236 + chance() * 9);
    const add = (h: number, watts: number, halves = 1) => {
      for (let k = 0; k < halves; k++) day[Math.min(47, Math.round(h * 2) + k)] += watts * (0.8 + chance() * 0.4);
    };
    add(end ? 9 : 7, 720);
    add(end ? 9.5 : 7.5, 420);
    add(end ? 11 : 8, 260, end ? 9 : 3);
    if (end) add(13, 640, 2);
    if (d === 1 || d === 5) add(10, 560, 3);
    if (d === 3) add(19.5, 610, 3);
    add(17.5, 390, 11);
    add(18 + Math.round(chance() * 2) / 2, 880, 2);
    add(20.5, 240, 3);
    if (chance() > 0.5) add(22, 300);
    out.push(...day);
  }
  return out;
})();
