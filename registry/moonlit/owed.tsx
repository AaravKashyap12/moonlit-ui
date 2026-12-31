"use client";

import { Check, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told, useUntilPressed } from "./count";
import { Slider } from "./slider";
import "./moonlit.css";
import "./block.css";
import "./owed.css";

/*
 * What your customers owe you, as what it is: a loan.
 *
 * Every bill is a slab, as thick as the money and as long as they kept it, lying on the one before. The pale part is
 * the time you gave them and the amber is what they took. Cut the pile anywhere and it is as deep as what you were
 * lending that day. Ask for it sooner, and see the whole pile draw in, for they will still be as late as they are.
 */

export type OwedBill = {
  id: string;
  who: string;
  what?: string;
  amount: number;
  sent: Date;
  /** Leave it out if it hasn’t been. */
  paid?: Date;
};
export type OwedProps = Omit<React.ComponentProps<"section">, "children"> & {
  bills?: OwedBill[];
  /** How many days you give them. */
  days?: number;
  /** What the button chooses. */
  sooner?: number;
  now?: Date;
  onAsk?: (bill: OwedBill) => unknown;
  onDaysChange?: (days: number) => void;
  currency?: string;
  locale?: string;
};

const DAY = 864e5;
const middle = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0;
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** Every bill of a year, as long as it was kept, and what is out today. */
export function Owed({ bills = SAMPLE_BILLS, days: given = 30, sooner = 14, now = new Date(2026, 11, 31), onAsk, onDaysChange, currency = "GBP", locale = "en-GB", className, ...props }: OwedProps) {
  const [days, setDays] = useState(given);
  const [held, setHeld] = useState(false);
  const [near, setNear] = useState<number | null>(null);
  useUntilPressed(near !== null, () => setNear(null));
  const [asked, setAsked] = useState<string[]>([]);

  const today = now.getTime();
  const list = useMemo(() => [...bills].sort((a, b) => a.sent.getTime() - b.sent.getTime()), [bills]);
  const start = list[0]?.sent.getTime() ?? today - 365 * DAY;
  /** How many days later than they said each of them usually pays. */
  const habit = useMemo(() => {
    const by = new Map<string, number[]>();
    for (const b of list) if (b.paid) by.set(b.who, [...(by.get(b.who) ?? []), (b.paid.getTime() - b.sent.getTime()) / DAY - given]);
    return new Map([...by].map(([who, l]) => [who, Math.round(middle(l))]));
  }, [list, given]);

  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const total = list.reduce((n, b) => n + b.amount, 0);
  let sum = 0;
  const slabs = list.map((b) => {
    const from = b.sent.getTime();
    const over = ((b.paid?.getTime() ?? today) - from) / DAY - given;
    // asked for sooner, they are as many days late as they were; the ones still out are expected by habit
    const late = b.paid ? over : Math.max(over, habit.get(b.who) ?? 0);
    const until = from + (days + (days === given && !b.paid ? over : late)) * DAY;
    const stop = Math.min(until, today);
    const out = days === given ? !b.paid : until > today;
    const y = sum / total;
    sum += b.amount;
    return { b, from, due: Math.min(from + days * DAY, stop), stop, out, y, h: b.amount / total, late: Math.max(0, Math.round((stop - from) / DAY - days)), over };
  });
  const changed = days !== given;
  const x = (t: number) => (t - start) / (today - start);
  const owed = slabs.reduce((n, s) => n + (s.out ? s.b.amount : 0), 0);
  /* on an ordinary day of the year */
  const usual = slabs.reduce((n, s) => n + s.b.amount * ((s.stop - s.from) / (today - start)), 0);
  const kept = Math.round(slabs.reduce((n, s) => n + (s.stop - s.from) / DAY, 0) / Math.max(1, slabs.length));
  const late = slabs.filter((s) => !s.b.paid);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const change = (n: number) => {
    setDays(n);
    onDaysChange?.(n);
  };

  const first = changed ? "would be with other people, on an ordinary day." : "of yours is with other people, on an ordinary day.";
  const second = changed ? `They would keep it for ${kept} days, if you gave them ${days}.` : `You give them ${given} days, and they keep it for ${kept}. Today it is ${whole.format(owed)}.`;
  const s = near === null ? null : slabs[near];
  const say = s && { title: `${s.b.who}, ${whole.format(s.b.amount)}`, text: `${s.b.what ? `${s.b.what}. ` : ""}${s.out ? `Sent on ${day.format(s.b.sent)}, and not paid yet` : `Kept for ${Math.round((s.stop - s.from) / DAY)} days`}${s.late > 0 ? `, ${s.late} of them late` : ""}` };
  const months = Array.from({ length: 13 }, (_, i) => new Date(new Date(start).getFullYear(), new Date(start).getMonth() + i, 1)).filter((d) => d.getTime() >= start && x(d.getTime()) < 0.93);
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height;
    const i = slabs.findIndex((q) => y >= q.y && y < q.y + q.h);
    setNear(i < 0 ? null : i);
  };

  return (
    <section data-slot="moon-owed" aria-label="What you are owed" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={usual}
          ms={held ? 0 : 1100}
          format={(n) => whole.format(n)}
          said={`${whole.format(usual)} ${first} ${second}`}
          action={
            <Button size="sm" variant={changed ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => change(changed ? given : sooner)}>
              {changed ? "Put it back" : `Ask for it in ${sooner} days`}
            </Button>
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div
          role="group"
          tabIndex={0}
          aria-label="Every bill of the year, in the order they were sent. The up and down arrows go from one to the next."
          className="moon-owed mt-6 h-[230px] @[560px]:h-[262px]"
          data-held={held ? "" : undefined}
          data-looking={near !== null ? "" : undefined}
          onPointerDown={point}
          onPointerMove={point}
          onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
          onBlur={() => setNear(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") return setNear(null);
            const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (!by) return;
            e.preventDefault();
            setNear((n) => Math.min(slabs.length - 1, Math.max(0, n === null ? (by > 0 ? 0 : slabs.length - 1) : n + by)));
          }}
        >
          {months.map((m) => (
            <span key={m.getTime()} aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-border" style={{ left: `${x(m.getTime()) * 100}%` }} />
          ))}
          {slabs.map((q, i) => (
            <span key={q.b.id} aria-hidden className="moon-owed-slab" data-out={q.out ? "" : undefined} data-lit={near === i ? "" : undefined} style={{ "--y": q.y.toFixed(5), "--h": q.h.toFixed(5), "--late": held ? "0ms" : `${i * 11}ms` } as React.CSSProperties}>
              <i data-kind="late" style={{ "--a": x(q.due).toFixed(5), "--b": x(Math.max(q.due, q.stop)).toFixed(5) } as React.CSSProperties} />
              <i data-kind="agreed" style={{ "--a": x(q.from).toFixed(5), "--b": x(q.due).toFixed(5) } as React.CSSProperties} />
            </span>
          ))}
          <span aria-hidden className="moon-owed-today" style={{ left: "100%" }} />
          {say && s && (
            <span aria-hidden className="moon-say moon-owed-say" style={{ [x(s.from) > 0.5 ? "right" : "left"]: `clamp(0px, calc(${(x(s.from) > 0.5 ? 1 - x(s.from) : x(s.stop)) * 100}% + 10px), calc(100% - 206px))`, top: `clamp(0px, calc(${(x(s.stop) > 0.42 && x(s.from) <= 0.5 ? s.y + s.h : s.y) * 100}% + ${x(s.stop) > 0.42 && x(s.from) <= 0.5 ? 8 : -14}px), calc(100% - 72px))` }}>
              <span className="block font-[560] text-foreground tabular-nums">{say.title}</span>
              <span className="block text-muted-foreground tabular-nums">{say.text}</span>
            </span>
          )}
        </div>
        <div aria-hidden className="relative mt-2 h-4 text-[12px]/[16px] whitespace-nowrap text-(--moon-subtle-foreground)">
          {months.map((m, i) => i % 3 === 0 && (
            <span key={i} className={cn("absolute", x(m.getTime()) > 0.8 && "@max-[480px]:hidden")} style={{ left: `${x(m.getTime()) * 100}%` }}>
              {m.toLocaleDateString(locale, { month: "short" })}
            </span>
          ))}
          <span className="absolute end-0 font-[560] text-foreground">Today</span>
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}.` : ""}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground">
          {[
            ["bg-[color-mix(in_oklab,var(--moon-brand)_34%,var(--card))]", "The time you gave them"],
            ["bg-(--moon-amber)", "The time they took"],
            ["bg-(--moon-brand)", "Still out"],
          ].map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("h-2 w-3.5 rounded-[2px]", c)} /> {t}
            </span>
          ))}
        </div>
        <Slider label="Days you give them" min={0} max={60} value={days} ticks={{ minor: 5, major: 10 }} onValueChange={(v) => (setHeld(true), change(v))} onValueCommitted={() => setHeld(false)} className="mt-6" />
      </div>

      {late.length > 0 && (
        <div className="moon-panel mt-[5px] px-4 pt-3 pb-1.5 @[560px]:px-5">
          <h3 className="font-[560]">
            {NUMBERS[late.length] ?? late.length} {late.length === 1 ? "bill hasn’t" : "bills haven’t"} been paid
          </h3>
          <ul className="mt-1">
            {[...late].reverse().map(({ b, over }) => {
              const usually = habit.get(b.who);
              const when = new Date(b.sent.getTime() + (given + (usually ?? 0)) * DAY);
              const did = asked.includes(b.id);
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/70 py-2.5 last:border-0">
                  <span className="min-w-0 flex-1 basis-[190px]">
                    <span className="font-[540]">{b.who}</span>
                    {b.what && <span className="text-muted-foreground">, {b.what.toLowerCase()}</span>}
                    <span className={cn("block text-[13px]/[18px]", over > 0 ? "text-(--moon-warning)" : "text-muted-foreground")}>
                      {over > 0 ? `${Math.round(over)} ${Math.round(over) === 1 ? "day" : "days"} late. ` : ""}
                      {usually === undefined ? "Their first bill" : usually > 0 ? `They are usually ${usually} days late${when.getTime() > today ? `, so expect it on ${day.format(when)}` : ""}` : "They usually pay on time"}
                    </span>
                  </span>
                  <span className="font-[540] tabular-nums">{whole.format(b.amount)}</span>
                  <Button variant="secondary" size="sm" register={false} disabled={did} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => (setAsked((a) => [...a, b.id]), void onAsk?.(b))}>
                    {did ? <Check /> : <Send />} {did ? "Asked" : "Ask again"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ---- a sample year of somebody who works for themselves ---- */
export const SAMPLE_BILLS: OwedBill[] = (() => {
  let seed = 19;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // who they are, how late they are, and how much it usually is
  const who: [string, number, number, string[]][] = [
    ["Halden Bakery", -9, 480, ["Labels", "Window lettering", "Paper bags"]],
    ["Port of Aske", 34, 2600, ["Signs for the east quay", "The tide tables", "A map"]],
    ["Merrow & Daughters", 6, 1150, ["Drawings", "The spring catalogue", "More drawings"]],
    ["Bruun", 21, 1900, ["A report", "Another report", "The same report, shorter"]],
    ["Little Quay", 2, 640, ["Boat names", "A price list"]],
  ];
  const out: OwedBill[] = [];
  const now = new Date(2026, 11, 31).getTime();
  for (let d = 0; d < 358; d += 7 + Math.floor(chance() * 9)) {
    const [name, late, much, what] = who[Math.floor(chance() * who.length)];
    const sent = new Date(2026, 0, 6 + d);
    const paid = new Date(sent.getTime() + Math.max(3, 30 + late + Math.round((chance() - 0.5) * 16)) * DAY);
    out.push({ id: String(out.length), who: name, what: what[out.length % what.length], amount: Math.round((much * (0.6 + chance() * 0.9)) / 10) * 10, sent, paid: paid.getTime() < now ? paid : undefined });
  }
  return out;
})();
