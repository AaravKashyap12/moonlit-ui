"use client";

import { Slider } from "@base-ui/react/slider";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count, Told, useUntilPressed } from "./count";
import "./moonlit.css";
import "./block.css";
import "./shop-week.css";

/*
 * A shop's week, by the hour.
 *
 * A till says what a day took. It doesn't say that the last hour of Tuesday took eleven pounds and cost thirty to be
 * there for. So every hour stands against what it cost to be open: the pale part paid for the lights and whoever was
 * behind the counter, the blue is what was made, and the amber is what it fell short by. The hours you were shut are
 * shutters, and they can be pulled across.
 */

export type ShopHour = {
  /** What it took, once the goods were paid for. */
  took: number;
  /** What it cost to be open: wages, and the lights. */
  cost: number;
};
export type ShopDay = {
  name: string;
  /** The hour you opened, such as 8. */
  from: number;
  /** One for each hour you were open. */
  hours: ShopHour[];
};
export type ShopWeekProps = Omit<React.ComponentProps<"section">, "children"> & {
  days?: ShopDay[];
  /** Nobody comes in for less than this many hours. */
  least?: number;
  /** The hours you would keep, by day. */
  onHoursChange?: (hours: Record<string, [from: number, to: number]>) => void;
  currency?: string;
  locale?: string;
};

const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** The stretch of the day that makes the most, with the slow ends left off, and long enough to be worth coming in for. */
function best(day: ShopDay, least: number): [number, number] {
  let most = -Infinity;
  let out: [number, number] = [0, day.hours.length];
  for (let a = 0; a < day.hours.length; a++) {
    let sum = 0;
    for (let b = a; b < day.hours.length; b++) {
      sum += day.hours[b].took - day.hours[b].cost;
      if (sum > most && b - a + 1 >= Math.min(least, day.hours.length)) [most, out] = [sum, [a, b + 1]];
    }
  }
  return [day.from + out[0], day.from + out[1]];
}

/** Every hour of a week against what it cost, and shutters for the ones that don't pay. */
export function ShopWeek({ days = SAMPLE_WEEK, least = 6, onHoursChange, currency = "GBP", locale = "en-GB", className, ...props }: ShopWeekProps) {
  const was = days.map((d): [number, number] => [d.from, d.from + d.hours.length]);
  const [open, setOpen] = useState(was);
  const [held, setHeld] = useState(false);
  const [near, setNear] = useState<{ day: number; hour: number } | null>(null);
  useUntilPressed(near !== null, () => setNear(null));

  const lo = Math.min(...was.map((w) => w[0])) - 1;
  const hi = Math.max(...was.map((w) => w[1])) + 1;
  /* a pound is as tall on every day, so a day is as tall as its best hour, and Saturday stands above the rest */
  const most = days.map((d) => Math.max(...d.hours.flatMap((h) => [h.took, h.cost])));
  const quiet = [...most].sort((a, b) => a - b)[Math.floor(most.length / 2)];
  const x = (h: number) => (h - lo) / (hi - lo);
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const pounds = (n: number) => whole.format(Math.round(n) || 0).replace("-", "−");

  const inside = (d: number, range = open[d]) => days[d].hours.filter((_, i) => days[d].from + i >= range[0] && days[d].from + i < range[1]);
  const made = (d: number, range = open[d]) => inside(d, range).reduce((n, h) => n + h.took - h.cost, 0);
  const total = days.reduce((n, _, d) => n + made(d), 0);
  const before = days.reduce((n, _, d) => n + made(d, was[d]), 0);
  const slow = days.reduce((n, _, d) => n + inside(d).filter((h) => h.took < h.cost).length, 0);
  const hours = open.reduce((n, [a, b]) => n + b - a, 0);
  const shut = was.reduce((n, [a, b]) => n + b - a, 0) - hours;
  const some = shut > 0;
  const trims = days.map((d) => best(d, least));
  const worth = trims.some((t, d) => t[0] !== was[d][0] || t[1] !== was[d][1]);

  const change = (next: [number, number][]) => {
    setNear(null);
    setOpen(next);
    onHoursChange?.(Object.fromEntries(days.map((d, i) => [d.name, next[i]])));
  };
  const first = some ? `it would have made, open ${hours} hours instead of ${hours + shut}.` : `was made last week, in ${hours} hours.`;
  const second = some ? `${pounds(total - before)} ${total >= before ? "more" : "less"}, even if nobody you missed comes at another time.` : slow ? `${NUMBERS[slow] ?? slow} of them cost more than they took.` : "Every one of them paid for itself.";

  return (
    <section data-slot="moon-shop-week" aria-label="A week in the shop" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={total}
          ms={held ? 260 : 1100}
          format={pounds}
          said={`${pounds(total)} ${first} ${second}`}
          action={
            (some || worth) && (
              <Button size="sm" variant={some ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => change(some ? was : trims)}>
                {some ? "Open them again" : "Close the slow ends"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div className="moon-shop-week mt-5" data-held={held ? "" : undefined}>
          {days.map((d, k) => {
            const [a, b] = open[k];
            const lit = near?.day === k ? near.hour : null;
            const h = lit === null ? null : d.hours[lit - d.from];
            const top = most[k] * 1.04;
            const poor = inside(k).filter((q) => q.took < q.cost).length;
            const point = (e: React.PointerEvent) => {
              const r = e.currentTarget.getBoundingClientRect();
              const hour = lo + Math.floor(((e.clientX - r.left) / r.width) * (hi - lo));
              setNear(!held && !(e.target as Element).closest(".moon-shop-pull") && hour >= a && hour < b ? { day: k, hour } : null);
            };
            return (
              <div key={d.name} className="grid grid-cols-[minmax(0,1fr)_58px] items-end gap-x-3 pt-3 @[560px]:grid-cols-[92px_minmax(0,1fr)_62px]">
                <p className="col-span-2 mb-1 flex items-baseline gap-2 @[560px]:col-span-1 @[560px]:mb-0 @[560px]:block @[560px]:pb-1">
                  <span className="font-[550]">{d.name}</span>
                  <span className="block text-[12px]/[16px] text-muted-foreground tabular-nums">
                    {clock(a)} to {clock(b)}
                  </span>
                  <span className="sr-only">. {poor ? `${poor} of these hours cost more than they took.` : "Every hour paid for itself."}</span>
                </p>
                <div
                  className="moon-shop-day"
                  style={{ height: Math.round(Math.min(104, Math.max(34, (top / quiet) * 46))) }}
                  onPointerDown={point}
                  onPointerMove={point}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
                >
                  {d.hours.map((q, i) => (
                    <span key={i} aria-hidden className="moon-shop-hour" data-lit={lit === d.from + i ? "" : undefined} style={{ "--x": x(d.from + i).toFixed(4), "--w": (1 / (hi - lo)).toFixed(4) } as React.CSSProperties}>
                      <i data-kind="cost" style={{ "--a": 0, "--b": (Math.min(q.took, q.cost) / top).toFixed(4) } as React.CSSProperties} />
                      <i data-kind={q.took < q.cost ? "short" : "made"} style={{ "--a": (Math.min(q.took, q.cost) / top).toFixed(4), "--b": (Math.max(q.took, q.cost) / top).toFixed(4) } as React.CSSProperties} />
                    </span>
                  ))}
                  <span aria-hidden className="moon-shop-shutter" data-side="start" style={{ "--to": x(a).toFixed(4), "--late": `${k * 45}ms` } as React.CSSProperties} />
                  <span aria-hidden className="moon-shop-shutter" data-side="end" style={{ "--to": (1 - x(b)).toFixed(4), "--late": `${k * 45}ms` } as React.CSSProperties} />
                  <Slider.Root
                    value={open[k]}
                    min={lo}
                    max={hi}
                    step={1}
                    minStepsBetweenValues={1}
                    onValueChange={(v) => {
                      const [p, q] = v as unknown as [number, number];
                      setHeld(true);
                      // nobody knows what an hour would take that you weren't open for
                      change(open.map((o, i) => (i === k ? [Math.max(was[k][0], p), Math.min(was[k][1], q)] : o)));
                    }}
                    onValueCommitted={() => setHeld(false)}
                    className="pointer-events-none absolute inset-0 [direction:ltr]"
                  >
                    <Slider.Control className="size-full">
                      <Slider.Track className="relative size-full">
                        <Slider.Thumb index={0} className="moon-shop-pull pointer-events-auto" aria-label={`${d.name}, open from`} getAriaValueText={(_, v) => clock(v)} />
                        <Slider.Thumb index={1} className="moon-shop-pull pointer-events-auto" aria-label={`${d.name}, open until`} getAriaValueText={(_, v) => clock(v)} />
                      </Slider.Track>
                    </Slider.Control>
                  </Slider.Root>
                  {h && lit !== null && (
                    <span aria-hidden className="moon-say moon-shop-say" style={{ "--x": x(lit + 0.5) } as React.CSSProperties}>
                      <span className="block font-[560] text-foreground tabular-nums">
                        {clock(lit)} to {clock(lit + 1)}
                      </span>
                      <span className="block text-muted-foreground tabular-nums">
                        Took {pounds(h.took)}, and cost {pounds(h.cost)}
                      </span>
                    </span>
                  )}
                </div>
                <span className={cn("pb-1 text-end font-[550] tabular-nums", made(k) < 0 && "text-(--moon-warning)")}>
                  <Count to={made(k)} ms={held ? 260 : 900} format={pounds} />
                </span>
              </div>
            );
          })}
          <div aria-hidden className="grid grid-cols-[minmax(0,1fr)_58px] gap-x-3 @[560px]:grid-cols-[92px_minmax(0,1fr)_62px]">
            <div className="relative mt-2 h-4 text-[12px]/[16px] text-(--moon-subtle-foreground) tabular-nums @[560px]:col-start-2">
              {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
                .filter((h) => h % 3 === 0 && h < hi)
                .map((h) => (
                  <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(h) * 100}%` }}>
                    {clock(h)}
                  </span>
                ))}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          {[
            ["bg-(--moon-brand)", "Made"],
            ["bg-[color-mix(in_oklab,var(--moon-brand)_32%,var(--card))]", "Went on being open"],
            ["bg-[repeating-linear-gradient(in_srgb_-52deg,var(--moon-amber)_0_2px,transparent_2px_4px)]", "Fell short"],
          ].map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 rounded-[2px]", c)} /> {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample week in a small shop by the water ---- */
export const SAMPLE_WEEK: ShopDay[] = (() => {
  let seed = 29;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // when they come: a little before work, a lot at lunch, and some on the way home
  const crowd = (h: number, end: boolean) => (end ? Math.exp(-((h - 12.4) ** 2) / 7) * 1.35 : Math.exp(-((h - 8.4) ** 2) / 1.1) * 0.6 + Math.exp(-((h - 12.6) ** 2) / 1.8) + Math.exp(-((h - 16.9) ** 2) / 1.5) * 0.62);
  const day = (name: string, from: number, to: number, much: number, end = false): ShopDay => ({
    name,
    from,
    // two of you in the middle of the day, and one at either end
    hours: Array.from({ length: to - from }, (_, i) => {
      const h = from + i;
      return { took: Math.round((6 + crowd(h + 0.5, end) * much) * (0.85 + chance() * 0.3)), cost: h >= 11 && h < 15 ? 38 : 23 };
    }),
  });
  return [day("Monday", 8, 18, 58), day("Tuesday", 8, 18, 64), day("Wednesday", 8, 18, 74), day("Thursday", 8, 20, 82), day("Friday", 8, 20, 104), day("Saturday", 9, 18, 118, true), day("Sunday", 10, 17, 62, true)];
})();
