"use client";

import { Check, CreditCard } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { NumberStepper } from "./number-stepper";
import { RadioCard, RadioGroup } from "./radio-group";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./billing.css";

/*
 * Billing that tells you when you are on the wrong plan.
 *
 * A company knows what you used last year and what it charges for each plan, so it knows whether you would have been
 * better off on another one. It does not say. This does: your own twelve months, drawn again as any plan would have
 * charged for them. If you are on the right one, it says that, and by how much. The most you are willing to pay is a
 * line you can set, and it is drawn across the same months, so you can see when it would have stopped you.
 */

export type BillingMeasure = { id: string; name: string; /** “£12 a person”: the word after “a”. */ each: string; unit?: string };
export type BillingPlan = {
  id: string;
  name: string;
  note?: string;
  /** A month, before anything is counted. */
  base: number;
  /** What comes with it, and what each one more costs, by measure. */
  includes?: Record<string, number>;
  more?: Record<string, number>;
};
/** What was used in one month. The month is an ISO one, such as 2026-10. */
export type BillingMonth = { month: string; used: Record<string, number> };
export type BillingProps = Omit<React.ComponentProps<"section">, "children"> & {
  months?: BillingMonth[];
  plans?: BillingPlan[];
  measures?: BillingMeasure[];
  /** The plan they are on. */
  plan?: string;
  onPlanChange?: (plan: string) => unknown;
  /** When a new plan would begin. */
  from?: Date;
  /** The most they will pay in a month. Null is no limit. */
  defaultCap?: number | null;
  onCapChange?: (cap: number | null) => void;
  card?: string;
  onCardChange?: () => void;
  currency?: string;
  locale?: string;
};

const NUMBERS = ["never", "once", "twice", "three times", "four times", "five times", "six times"];

/** What you paid, what you would have paid, and the most you will pay. */
export function Billing({ months = YEAR, plans = PLANS, measures = MEASURES, plan = "studio", onPlanChange, from = new Date(2027, 0, 1), defaultCap = null, onCapChange, card = "Card ending 4242", onCardChange, currency = "GBP", locale = "en-GB", className, ...props }: BillingProps) {
  const [mine, setMine] = useState(plan);
  const [was, setWas] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [cap, setCap] = useState(defaultCap);
  const [kept, setKept] = useState(defaultCap ?? 0);
  const [pointed, setPointed] = useState<number | null>(null);
  const [month, setMonth] = useState(months.length - 1);
  const chart = useRef<HTMLDivElement>(null);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  /** Whole pounds, once a year of them comes to thousands. */
  const amount = (n: number) => (Math.max(...plans.map(year)) >= 1000 ? whole : money).format(n);
  const dateOf = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1);
  const named = (i: number, month: "long" | "short" | "narrow" = "long") => dateOf(months[i].month).toLocaleDateString(locale, { month });

  const parts = (p: BillingPlan, used: Record<string, number>) =>
    measures.map((m) => {
      const [n, free] = [used[m.id] ?? 0, p.includes?.[m.id] ?? 0];
      const over = Math.max(0, n - free);
      return { m, n, free, over, rate: p.more?.[m.id] ?? 0, cost: Math.round(over * (p.more?.[m.id] ?? 0) * 100) / 100 };
    });
  const price = (p: BillingPlan, used: Record<string, number>) => Math.round((p.base + parts(p, used).reduce((n, x) => n + x.cost, 0)) * 100) / 100;
  const year = (p: BillingPlan) => Math.round(months.reduce((n, m) => n + price(p, m.used), 0) * 100) / 100;

  // what was paid is what was paid: moving to another plan doesn’t change the year behind
  const paidOn = plans.find((p) => p.id === (was ?? mine)) ?? plans[0];
  const best = plans.reduce((a, b) => (year(b) < year(a) ? b : a));
  const enough = months.length >= 3;
  const wrong = enough && best !== paidOn && year(paidOn) - year(best) > year(paidOn) * 0.02;
  const [look, setLook] = useState(() => (wrong ? best.id : paidOn.id));
  const shown = plans.find((p) => p.id === look) ?? paidOn;
  const same = shown === paidOn;

  const top = Math.max(...plans.flatMap((p) => months.map((m) => price(p, m.used))), cap ?? 0) * 1.08;
  const step = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000].find((s) => top / s <= 4.2) ?? 10000;
  const rules = Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step);
  const at = Math.min(pointed ?? month, months.length - 1);
  const now = months[at];
  const gap = (p: BillingPlan) => Math.round((year(p) - year(paidOn)) * 100) / 100;
  const over = cap === null ? [] : months.map((m, i) => (price(shown, m.used) > cap ? i : -1)).filter((i) => i >= 0);
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const next = [...plans].filter((p) => p !== paidOn).sort((a, b) => year(a) - year(b))[0];
  const span = months.length === 12 ? "this year" : `in ${months.length} months`;

  const move = async (to: BillingPlan) => {
    setMoving(true);
    try {
      await (onPlanChange ? onPlanChange(to.id) : new Promise((r) => setTimeout(r, 700)));
      setWas(to === paidOn ? null : paidOn.id);
      setMine(to.id);
      setLook(to.id);
    } finally {
      setMoving(false);
    }
  };
  const limit = (n: number | null) => {
    setCap(n);
    if (n !== null) setKept(n);
    onCapChange?.(n);
  };
  const walk = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: month + 1, ArrowLeft: month - 1, Home: 0, End: months.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(months.length - 1, to));
    setMonth(i);
    setPointed(null);
    chart.current?.querySelectorAll<HTMLElement>("button")[i]?.focus();
  };

  return (
    <section data-slot="moon-billing" aria-label="Billing" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-6">
        <div role="status">
          <h2 className="text-[clamp(23px,3.6cqw,34px)] leading-[1.14] font-[580] tracking-[-0.034em] text-balance">
            {!enough ? `${amount(year(paidOn))} so far` : wrong ? `${best.name} would have cost you ${amount(year(paidOn) - year(best))} less` : "You’re on the right plan"}
          </h2>
          <p className="mt-1.5 max-w-[46em] text-[14px]/[22px] text-pretty text-muted-foreground">
            {!enough
              ? "Once there are three months to go on, this will say if another plan would have cost you less."
              : wrong
                ? `You’ve paid ${amount(year(paidOn))} ${span} on ${paidOn.name}. For exactly what you used, ${best.name} comes to ${amount(year(best))}.`
                : `${paidOn.name} has come to ${amount(year(paidOn))} ${span}. ${next ? `The nearest is ${next.name}, and it would have been ${amount(gap(next))} more.` : ""}`}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 @[820px]:grid-cols-[minmax(0,1fr)_268px]">
          <div className="min-w-0">
            <div className="flex">
              <div aria-hidden className="relative h-[216px] w-10 shrink-0 text-[11.5px]/[14px] text-(--moon-subtle-foreground) tabular-nums">
                {rules.map((r) => (
                  <span key={r} className="absolute start-0 translate-y-1/2" style={{ bottom: `${(r / top) * 100}%` }}>
                    {whole.format(r)}
                  </span>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div ref={chart} role="group" aria-label={same ? "What you paid each month" : `What you paid each month, and what it would have been on ${shown.name}`} className="moon-bill-chart" style={{ "--n": months.length } as React.CSSProperties} onPointerLeave={() => setPointed(null)} onKeyDown={walk}>
                  {rules.map((r) => (
                    <span key={r} aria-hidden className="moon-bill-rule" style={{ "--y": r / top } as React.CSSProperties} />
                  ))}
                  {months.map((m, i) => {
                    const [a, b] = [price(paidOn, m.used) / top, price(shown, m.used) / top];
                    return (
                      <button
                        key={m.month}
                        type="button"
                        tabIndex={i === month ? 0 : -1}
                        aria-pressed={i === month}
                        aria-label={`${named(i)}: ${money.format(price(paidOn, m.used))}${same ? "" : `, or ${money.format(price(shown, m.used))} on ${shown.name}`}`}
                        data-on={i === at ? "" : undefined}
                        className="moon-bill-month"
                        onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(i)}
                        onClick={() => (setMonth(i), setPointed(null))}
                      >
                        <span className="moon-bill-bar" data-kind={same ? "paid" : "would"} style={{ "--v": Math.min(a, b), "--i": i } as React.CSSProperties} />
                        <span className="moon-bill-bar" data-kind="gap" data-more={b > a ? "" : undefined} style={{ "--from": Math.min(a, b), "--v": Math.abs(a - b), "--i": i, opacity: same ? 0 : 1 } as React.CSSProperties} />
                      </button>
                    );
                  })}
                  <span aria-hidden className="moon-bill-cap" style={{ "--y": (cap ?? kept) / top, opacity: cap === null ? 0 : 1 } as React.CSSProperties}>
                    <span className="absolute start-1 bottom-0.5 rounded-[4px] bg-card/85 px-1 text-[11.5px]/[16px] font-[560] text-(--moon-destructive-text) tabular-nums">{whole.format(cap ?? kept)} at most</span>
                  </span>
                </div>
                <div aria-hidden className="pointer-events-none relative mt-1.5 grid text-center text-[12px]/[16px] text-(--moon-subtle-foreground)" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
                  {months.map((m, i) => (
                    <span key={m.month} className={cn(i === at && "font-[560] text-foreground")}>
                      <span className="@[560px]:hidden">{named(i, "narrow")}</span>
                      <span className="hidden @[560px]:inline">{named(i, "short")}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <ul className="mt-3 flex min-h-[18px] flex-wrap gap-x-4 gap-y-1 text-[12.5px]/[18px] text-muted-foreground @[560px]:ps-10">
              {(same
                ? [["var(--foreground)", `What you paid on ${paidOn.name}`]]
                : [
                    ["var(--moon-brand)", `On ${shown.name}`],
                    ["gap", "What you would have kept"],
                    ...(months.some((m) => price(shown, m.used) > price(paidOn, m.used)) ? [["var(--moon-amber)", "What more it would have been"]] : []),
                  ]
              ).map(([c, t]) => (
                <li key={t} className="flex items-center gap-1.5">
                  <span aria-hidden className="relative size-2.5 overflow-clip rounded-[3px]" style={c === "gap" ? undefined : { background: c }}>
                    {c === "gap" && <span className="moon-bill-bar !inset-0 !h-auto !rounded-[3px]" data-kind="gap" />}
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex min-w-0 flex-col">
            <RadioGroup aria-label="See the year on another plan" value={shown.id} onValueChange={(v) => setLook(v as string)} className="grid-cols-[minmax(0,1fr)] gap-2">
              {plans.map((p) => {
                const d = gap(p);
                return (
                  <RadioCard key={p.id} value={p.id} className="gap-2.5 px-3 py-2.5">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-[13.5px]/[20px] font-[560]">
                      {p.name}
                      <span className="tabular-nums">{amount(year(p))}</span>
                    </span>
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12.5px]/[18px] text-muted-foreground">
                      {p.note}
                      {p === paidOn ? <span>What you paid</span> : <span className={cn("font-[540] tabular-nums", d < 0 ? "text-(--moon-success)" : "text-(--moon-warning)")}>{`${amount(Math.abs(d))} ${d < 0 ? "less" : "more"}`}</span>}
                    </span>
                  </RadioCard>
                );
              })}
            </RadioGroup>
            <div className="mt-3">
              {was ? (
                <div className="moon-arrive flex flex-wrap items-center justify-between gap-2">
                  <p className="flex min-w-0 items-center gap-1.5 font-[540] text-(--moon-success)">
                    <Check className="size-4 shrink-0" strokeWidth={2.4} aria-hidden />
                    {plans.find((p) => p.id === mine)?.name} from {from.toLocaleDateString(locale, { day: "numeric", month: "long" })}
                  </p>
                  <Button variant="secondary" size="sm" register={false} loading={moving} onClick={() => void move(paidOn)}>
                    Stay on {paidOn.name}
                  </Button>
                </div>
              ) : (
                <Button className="h-auto min-h-10 w-full max-w-full shrink [&>span]:py-1" disabled={same} loading={moving} onClick={() => void move(shown)}>
                  {same ? `You’re on ${paidOn.name}` : `Move to ${shown.name} on ${from.toLocaleDateString(locale, { day: "numeric", month: "long" })}`}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-[5px] grid grid-cols-[minmax(0,1fr)] gap-[5px] @[720px]:grid-cols-2">
        <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-[14px]/[20px] font-[570]">
              {named(at)} {same ? "" : <span className="font-[450] text-muted-foreground">on {shown.name}</span>}
            </h3>
            <span className="text-[14px]/[20px] font-[580] tabular-nums">{money.format(price(shown, now.used))}</span>
          </div>
          <ul className="mt-3 grid gap-3">
            {parts(shown, now.used).map(({ m, n, free, over: o, rate, cost }) => {
              const max = Math.max(n, free) * 1.04 || 1;
              return (
                <li key={m.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 tabular-nums">
                    <span>
                      <span className="font-[540]">
                        {n.toLocaleString(locale)}
                        {m.unit}
                      </span>{" "}
                      {m.name}
                    </span>
                    <span className="text-muted-foreground">
                      {o ? (
                        <>
                          {o.toLocaleString(locale)}
                          {m.unit} more at {money.format(rate).replace(/\.00$/, "")}, <span className="text-foreground">{money.format(cost)}</span>
                        </>
                      ) : (
                        `${free.toLocaleString(locale)}${m.unit ?? ""} included`
                      )}
                    </span>
                  </div>
                  <div aria-hidden className="moon-bill-use mt-1.5">
                    <span style={{ "--a": 0, "--b": Math.min(n, free || n) / max } as React.CSSProperties} />
                    <span data-over="" style={{ "--a": Math.min(n, free) / max, "--b": n / max, opacity: o ? 1 : 0 } as React.CSSProperties} />
                    {free > 0 && <span data-mark="" style={{ "--a": free / max, "--b": 0 } as React.CSSProperties} />}
                  </div>
                </li>
              );
            })}
            <li className="flex justify-between gap-3 border-t border-border/70 pt-2.5 text-muted-foreground tabular-nums">
              <span>{shown.name}, whatever you use</span>
              <span className="text-foreground">{money.format(shown.base)}</span>
            </li>
          </ul>
        </div>

        <div className="moon-panel flex flex-col px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5">
          <label className="flex items-center justify-between gap-3">
            <span className="text-[14px]/[20px] font-[570]">Never charge me more than</span>
            <Switch checked={cap !== null} onCheckedChange={(on) => limit(on ? kept || Math.ceil(price(shown, months[months.length - 1].used) / 10) * 10 : null)} />
          </label>
          <div>
            <NumberStepper aria-label="The most in one month" className="mt-3" inputClassName="w-24" disabled={cap === null} min={0} step={10} value={cap ?? (kept || Math.ceil(price(shown, months[months.length - 1].used) / 10) * 10)} format={{ style: "currency", currency, maximumFractionDigits: 0 }} onValueChange={(n) => n !== null && limit(n)} />
          </div>
          <p className="mt-3 min-h-[38px] text-pretty text-muted-foreground" role="status">
            {cap === null
              ? "There’s no limit now. With one, everything over what’s included waits until the next month."
              : over.length
                ? `On ${shown.name} it would have stopped you ${NUMBERS[over.length] ?? `${over.length} times`}, in ${list.format(over.map((i) => named(i)))}.`
                : `On ${shown.name} you would never have reached it.`}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-border/70 pt-3 [p+&]:mt-4">
            <CreditCard className="size-4 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1">{card}</span>
            <Button variant="secondary" size="sm" register={false} onClick={onCardChange}>
              Change
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---- a sample year, at a small studio that took people on in the autumn ---- */
const MEASURES: BillingMeasure[] = [
  { id: "people", name: "people", each: "person" },
  { id: "storage", name: "kept", each: "gigabyte", unit: " GB" },
];
const PLANS: BillingPlan[] = [
  { id: "loose", name: "As you go", note: "Nothing to begin with", base: 0, more: { people: 15, storage: 0.15 } },
  { id: "team", name: "Team", note: "For ten or so", base: 120, includes: { people: 10, storage: 200 }, more: { people: 12, storage: 0.12 } },
  { id: "studio", name: "Studio", note: "For twenty", base: 240, includes: { people: 20, storage: 500 }, more: { people: 8, storage: 0.08 } },
];
const PEOPLE = [4, 4, 5, 6, 6, 8, 7, 6, 14, 19, 16, 15];
const KEPT = [40, 60, 80, 90, 110, 140, 150, 150, 260, 420, 440, 460];
const YEAR: BillingMonth[] = PEOPLE.map((people, i) => ({ month: `2026-${String(i + 1).padStart(2, "0")}`, used: { people, storage: KEPT[i] } }));
