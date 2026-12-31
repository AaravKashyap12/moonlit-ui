"use client";

import NumberFlow from "@number-flow/react";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";
import { NumberStepper } from "./number-stepper";
import { Slider } from "./slider";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./pricing.css";

/*
 * Pricing, drawn.
 *
 * “From £8 a person” doesn’t tell anyone what they will pay, and it hides the only interesting thing: the size at
 * which another plan becomes the better one. So every plan is a line on one chart, and the thick line is the way
 * along the bottom of them all. Slide the ruler to your size. Each plan says what it would really come to, the
 * cheapest one steps forward, and you can see how far off the next change is.
 */

export type PricingPlan = {
  id: string;
  name: string;
  note: string;
  /** What it costs a month before anyone is counted, and for each one after `included`. */
  base?: number;
  each?: number;
  /** The same, a month, when it is paid by the year. */
  yearly?: { base?: number; each?: number };
  /** How many are in the base price. */
  included?: number;
  /** The most it can take. */
  upTo?: number;
  features: string[];
  action?: string;
  href?: string;
};
export type PricingProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  plans?: PricingPlan[];
  title?: React.ReactNode;
  sub?: React.ReactNode;
  /** What stands before the number: “We are”, “We send”. */
  ask?: string;
  /** What is counted, one and many. */
  unit?: [one: string, many: string];
  min?: number;
  max?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  currency?: string;
  locale?: string;
  /** What the yearly choice says beside its name. */
  yearlyNote?: string;
};

const ROLL = { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

/** Plans, what each would really cost at your size, and where one overtakes another. */
export function Pricing({
  plans = PLANS,
  title = "Pay for the people you have.",
  sub = "Say how many you are, and see what each plan would really come to.",
  ask = "We are",
  unit = ["person", "people"],
  min = 1,
  max = 60,
  value,
  defaultValue = 14,
  onValueChange,
  currency = "GBP",
  locale = "en-GB",
  yearlyNote = "a quarter off",
  className,
  ...props
}: PricingProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const plot = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [by, setBy] = useState("month");
  const [look, setLook] = useState<string | null>(null);
  const n = value ?? own;
  const pace = useRef({ when: 0, quick: false });
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, Math.round(v)));
    if (next === n) return;
    // under a moving hand the prices change at once, so they can be read on the way; a single step rolls
    const when = performance.now();
    pace.current = { when, quick: when - pace.current.when < 300 };
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };


  const yearly = by === "year";
  const { cost, best, top } = useMemo(() => {
    const cost = (p: PricingPlan, at: number) => {
      if (p.upTo !== undefined && at > p.upTo) return null;
      const rate = yearly && p.yearly ? p.yearly : p;
      return (rate.base ?? 0) + (rate.each ?? 0) * Math.max(0, at - (p.included ?? 0));
    };
    /** The cheapest plan at every size. */
    const best: PricingPlan[] = [];
    for (let at = min; at <= max; at++) best[at] = plans.reduce((a, b) => ((cost(b, at) ?? Infinity) < (cost(a, at) ?? Infinity) ? b : a));
    return { cost, best, top: (cost(best[max], max) || 1) * 1.42 };
  }, [plans, yearly, min, max]);

  /** Whole pounds are written whole; anything else to the penny, and never rounded. */
  const style = (v: number) => ({ style: "currency", currency, minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) as const;
  const money = (v: number) => new Intl.NumberFormat(locale, style(v)).format(v);
  const x = (at: number) => ((at - min) / (max - min)) * 100;
  const y = (c: number) => 100 - (c / top) * 100;
  const mine = best[n];
  const least = cost(mine, n) ?? 0;
  let turn = n + 1;
  while (turn <= max && best[turn] === mine) turn++;

  const way: string[] = [];
  for (let at = min; at <= max; at++) way.push(`${x(at)} ${y(cost(best[at], at) ?? 0)}`);
  const lines = plans.map((p) => {
    const end = Math.min(max, p.upTo ?? max);
    const points: [number, number][] = [];
    for (let at = min; at <= end; at++) points.push([x(at), y(cost(p, at) ?? 0)]);
    // a name is set into its line, short of where the line leaves the picture. A line too short for that has it above
    const out = points.findIndex(([, v]) => v < 13);
    const short = end - min < (max - min) * 0.3;
    const at = short ? points[0] : points[Math.round((out < 0 ? points.length : out) * (out < 0 ? 0.86 : 0.93)) - 1];
    return { p, d: `M${points.map((q) => q.join(" ")).join("L")}`, at, short };
  });

  const drag = (e: React.PointerEvent) => {
    const box = plot.current?.getBoundingClientRect();
    if (box) set(min + ((e.clientX - box.left) / box.width) * (max - min));
  };

  return (
    <section data-slot="moon-pricing" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="text-center">
        <h2 className="text-[clamp(30px,6cqw,50px)] leading-[1.06] font-[570] tracking-[-0.043em] text-balance">{title}</h2>
        <p className="mx-auto mt-3 max-w-[36em] text-[16px]/[25px] tracking-[-0.011em] text-balance text-muted-foreground">{sub}</p>
      </div>

      <div className="moon-tray mt-9">
        <div className="moon-panel px-3 pt-3.5 pb-3 @[560px]:px-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[14px] font-[540] whitespace-nowrap @max-[340px]:gap-x-1.5 @max-[340px]:text-[13px]">
              {ask}
              <NumberStepper aria-label={`How many ${unit[1]}`} value={n} min={min} max={max} onValueChange={(v) => v !== null && set(v)} sums={false} inputClassName="w-10 @max-[340px]:w-7" />
              {n === 1 ? unit[0] : unit[1]}
            </div>
            {plans.some((p) => p.yearly) && (
              <Tabs className="gap-0" value={by} onValueChange={(v) => ((pace.current.quick = false), setBy(String(v)))}>
                <TabsList aria-label="Paid by">
                  <TabsTab value="month" className="h-[26px] px-2.5 text-[13px]">
                    Monthly
                  </TabsTab>
                  <TabsTab value="year" className="h-[26px] gap-1.5 px-2.5 text-[13px]">
                    Yearly <span className="opacity-65">{yearlyNote}</span>
                  </TabsTab>
                </TabsList>
              </Tabs>
            )}
          </div>

          <div
            ref={plot}
            aria-hidden
            className="moon-pricing-plot mt-5"
            onPointerDown={(e) => {
              if (e.button) return;
              // a number still being typed is taken first
              if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
              if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
              drag(e);
            }}
            onPointerMove={(e) => e.buttons && drag(e)}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-hidden">
              {lines.map(({ p, d }) => (
                <path key={p.id} d={d} className="moon-pricing-line" data-look={look === p.id ? "" : undefined} />
              ))}
              <path d={`M${way.join("L")}`} className="moon-pricing-best" />
            </svg>
            {lines.map(({ p, at, short }) => (
              <span key={p.id} className="moon-pricing-name" data-best={p === mine ? "" : undefined} style={{ left: `${at[0]}%`, top: `${at[1]}%`, translate: short ? "0 calc(-100% - 14px)" : "-50% -50%" }}>
                {p.name}
              </span>
            ))}
            <span className="moon-pricing-hand" style={{ left: `${x(n)}%`, top: `${y(least)}%` }} />
            {plans.map((p, i) => {
              const c = cost(p, n);
              // two that cost about the same share a dot: one drawn across another reads as an 8
              const shared = c !== null && p !== mine && plans.some((q, k) => k < i && q !== mine && Math.abs(y(cost(q, n) ?? Infinity) - y(c)) < 4);
              return c === null || y(c) < 0 || shared ? null : <span key={p.id} className="moon-pricing-dot" data-best={p === mine ? "" : undefined} style={{ left: `${x(n)}%`, top: `${y(c)}%`, zIndex: p === mine ? 1 : 0 }} />;
            })}
          </div>
          {/* the ruler is the chart's own scale, so it is all one instrument */}
          <Slider aria-label={`How many ${unit[1]}`} min={min} max={max} value={n} onValueChange={set} ticks={{ minor: 1, major: 10 }} className="[&>div:first-child]:hidden" />
          <p role="status" className="px-3 pt-2 text-center text-[13px]/[19px] text-pretty text-muted-foreground tabular-nums">
            For {n} {n === 1 ? unit[0] : unit[1]}, <span className="font-[560] text-(--moon-brand-text)">{mine.name}</span> is the cheapest{turn <= max ? `. From ${turn} it’s ${best[turn].name}.` : ", and stays so."}
          </p>
        </div>

        {/* side by side they share their rows, so the prices and the buttons stand level whatever is written above them */}
        <ul className="isolate mt-[5px] grid @[720px]:auto-cols-fr @[720px]:grid-flow-col @[720px]:grid-rows-[repeat(5,auto)_1fr]">
          {plans.map((p) => {
            const c = cost(p, n);
            const on = p === mine;
            const price = c ?? cost(p, p.upTo ?? max) ?? 0;
            const rate = (yearly && p.yearly) || p;
            const sum = [rate.base ? money(rate.base) : "", rate.each ? `${money(rate.each)} a ${unit[0]}` : ""].filter(Boolean).join(" and ");
            return (
              <li key={p.id} className="relative px-5 pt-4 pb-5 @[720px]:row-span-6 @[720px]:grid @[720px]:grid-rows-subgrid" onPointerEnter={() => setLook(p.id)} onPointerLeave={() => setLook(null)}>
                {on && <motion.span aria-hidden layoutId={reduced ? undefined : `${id}-front`} className="moon-panel absolute inset-0 z-0" transition={{ duration: 0.56, ease: [0.2, 0.8, 0.12, 1] }} />}
                <div className="relative z-10 flex h-full flex-col @[720px]:row-span-6 @[720px]:grid @[720px]:grid-rows-subgrid">
                  <h3 className="text-[15px]/[22px] font-[580] tracking-[-0.014em]">{p.name}</h3>
                  <p className="min-h-[19px] text-muted-foreground">{p.note}</p>
                  <p className={cn("mt-3.5 flex items-baseline gap-1.5 transition-opacity duration-(--moon-tempo-swap)", c === null && "text-(--moon-subtle-foreground)")}>
                    <span className="text-[34px]/[38px] font-[580] tracking-[-0.04em] tabular-nums">
                      <NumberFlow value={price} locales={locale} format={style(price)} animated={!reduced && !pace.current.quick} transformTiming={ROLL} spinTiming={ROLL} />
                    </span>
                    <span className="text-muted-foreground">a month</span>
                  </p>
                  <p className="mt-1 text-[13px]/[18px] text-(--moon-subtle-foreground) tabular-nums">
                    {c === null ? (
                      `Only up to ${p.upTo} ${p.upTo === 1 ? unit[0] : unit[1]}`
                    ) : on ? (
                      <span className="font-[540] text-(--moon-brand-text)">{sum ? `The cheapest for you, at ${sum}` : "The cheapest for you"}</span>
                    ) : (
                      `${money(c - least)} more. ${sum || "Nothing to pay"}`
                    )}
                  </p>
                  <a href={p.href ?? "#"} aria-label={`${p.action ?? "Choose"}: ${p.name}`} className={buttonVariants({ variant: on ? "primary" : "secondary", className: "mt-4 w-full" })}>
                    {p.action ?? "Choose"}
                  </a>
                  <ul className="mt-5 space-y-2">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <Check className={cn("mt-[3px] size-3.5 shrink-0 transition-colors duration-(--moon-tempo-swap)", on ? "text-(--moon-brand-text)" : "text-(--moon-subtle-foreground)")} strokeWidth={2.2} aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const PLANS: PricingPlan[] = [
  { id: "small", name: "Small", note: "For trying it with a friend or two", upTo: 3, action: "Start for free", features: ["Three people", "Every feature there is", "One workspace", "Help by email"] },
  { id: "team", name: "Team", note: "For a team that is growing", each: 8, yearly: { each: 6 }, action: "Try Team", features: ["As many people as you like", "Quiet hours for everyone", "Workspaces without end", "An answer within a day"] },
  { id: "house", name: "House", note: "For several teams under one roof", base: 120, each: 4, yearly: { base: 90, each: 3 }, action: "Try House", features: ["Everything in Team", "Your own sign in", "A record of every change", "Someone to ring"] },
];
