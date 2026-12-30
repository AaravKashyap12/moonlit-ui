"use client";

import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told, useGlide } from "./count";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./subscriptions.css";

/*
 * Everything you pay for by the month, as a river.
 *
 * It begins as one thin stream. Another joins it, one of them goes up by two pounds, and it is never narrower again,
 * because nothing about it ever asks you. So the whole of it is drawn, as wide as what it takes each month, blue where
 * you use it and grey where you don’t. End what you don’t open, and see it narrow from today on.
 */

export type Subscription = {
  id: string;
  name: string;
  /** What it cost, from when. The first is the day it began. */
  prices: { from: string; amount: number }[];
  /** How often you opened it in the last three months. */
  opened: number;
  /** The day it was opened last. */
  last?: string;
  /** Already ended. */
  ended?: string;
};
export type SubscriptionsProps = Omit<React.ComponentProps<"section">, "children"> & {
  subscriptions?: Subscription[];
  now?: Date;
  /** How many months ahead are drawn. */
  ahead?: number;
  onChange?: (ended: string[]) => void;
  currency?: string;
  locale?: string;
};

const MONTH = 365.25 / 12;
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const at = (s: string) => new Date(`${s}T12:00:00`).getTime();

/** What you pay for by the month, since the first of it. */
export function Subscriptions({ subscriptions = SAMPLE_SUBSCRIPTIONS, now = new Date(2027, 0, 5), ahead = 12, onChange, currency = "GBP", locale = "en-GB", className, ...props }: SubscriptionsProps) {
  const [ended, setEnded] = useState<string[]>([]);
  const [lit, setLit] = useState<string | null>(null);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const names = useRef<(HTMLElement | null)[]>([]);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  /* the longest-kept is at the bottom, as it was the first to be poured */
  const list = useMemo(() => [...subscriptions].sort((a, b) => at(a.prices[0].from) - at(b.prices[0].from)), [subscriptions]);
  const start = Math.min(...list.map((s) => at(s.prices[0].from)));
  const stop = now.getTime() + ahead * MONTH * 864e5;
  const x = (t: number) => (t - start) / (stop - start);
  const today = x(now.getTime());
  const price = (s: Subscription, t: number) => (t < at(s.prices[0].from) || (s.ended && t > at(s.ended)) ? 0 : (s.prices.findLast((p) => at(p.from) <= t)?.amount ?? 0));
  const live = list.filter((s) => price(s, now.getTime()) > 0);
  const idle = live.filter((s) => s.opened === 0);
  const sum = (l: Subscription[]) => l.reduce((n, s) => n + price(s, now.getTime()), 0);
  const all = sum(live);
  const off = sum(live.filter((s) => ended.includes(s.id)));
  const began = sum([]) + list.reduce((n, s) => n + price(s, start), 0);

  /* the river is measured at so many places, and every stream is as thick there as its price */
  const N = 160;
  const cuts = useMemo(() => Array.from({ length: N + 1 }, (_, i) => start + ((stop - start) * i) / N), [start, stop]);
  const widths = useMemo(() => {
    // a price that changes takes a few cuts to do it, so that the banks are smooth
    const raw = list.map((s) => cuts.map((t) => price(s, t)));
    return raw.map((r) => r.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((n, k) => n + (r[Math.min(N, Math.max(0, i + k))] ?? 0) * [1, 3, 5, 6, 5, 3, 1][k + 3], 0) / 24));
  }, [list, cuts]); // eslint-disable-line react-hooks/exhaustive-deps
  const most = useMemo(() => Math.max(...cuts.map((_, i) => widths.reduce((n, w) => n + w[i], 0))), [cuts, widths]);

  const drawn = useRef<{ top: number[]; low: number[] }[]>([]);
  useGlide(
    list.map((s) => (ended.includes(s.id) ? 0 : 1)),
    (keep) => {
      const total = cuts.map((t, i) => list.reduce((n, _, k) => n + widths[k][i] * (t > now.getTime() ? narrow(keep[k], x(t), today) : 1), 0));
      // it runs down the middle, and widens to both sides
      const low = total.map((v) => 50 + (v / most) * 48);
      drawn.current = list.map((_, k) => {
        const bottom = [...low];
        const top = bottom.map((b, i) => b - ((widths[k][i] * (cuts[i] > now.getTime() ? narrow(keep[k], x(cuts[i]), today) : 1)) / most) * 96);
        top.forEach((v, i) => (low[i] = v));
        const px = (i: number) => ((i / N) * 100).toFixed(2);
        paths.current[k]?.setAttribute("d", `M${top.map((v, i) => `${px(i)} ${v.toFixed(2)}`).join("L")}L${bottom.map((_, i) => `${px(N - i)} ${bottom[N - i].toFixed(2)}`).join("L")}Z`);
        const i = Math.round(today * N) - 3;
        const el = names.current[k];
        if (el) {
          el.style.setProperty("--y", ((top[i] + bottom[i]) / 200).toFixed(4));
          el.style.visibility = bottom[i] - top[i] < 6.6 ? "hidden" : "visible";
        }
        return { top, low: bottom };
      });
    },
    1100,
    160,
  );

  const toggle = (next: string[]) => {
    setEnded(next);
    onChange?.(next);
  };
  const find = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [px, py] = [(e.clientX - r.left) / r.width, ((e.clientY - r.top) / r.height) * 100];
    const i = Math.min(N, Math.max(0, Math.round(px * N)));
    const k = drawn.current.findIndex((d) => d.low[i] - d.top[i] > 0.2 && py >= d.top[i] && py <= d.low[i]);
    setSpot(k < 0 ? null : { x: px, y: Math.min(0.72, py / 100) });
    setLit(k < 0 ? null : list[k].id);
    return k < 0 ? null : { s: list[k], t: cuts[i] };
  };
  const when = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const shown = list.find((s) => s.id === lit);
  const about = (s: Subscription) => {
    const p = price(s, now.getTime());
    const each = s.opened ? (p * 3) / s.opened : 0;
    return s.opened ? `${s.opened === 1 ? "Opened once" : `Opened ${s.opened} times`} since October, ${money.format(each)} a time` : s.last ? `Not opened since ${new Date(at(s.last)).getFullYear() === now.getFullYear() ? short.format(at(s.last)) : when.format(at(s.last))}` : "Never opened";
  };
  const rise = (s: Subscription) => (s.prices.length > 1 ? `It was ${money.format(s.prices[0].amount)} when you began.` : `Since ${when.format(at(s.prices[0].from))}.`);
  const ink = (s: Subscription) => (s.opened > 40 ? 92 : s.opened > 12 ? 66 : s.opened ? 42 : 34);

  const some = ended.length > 0;
  const first = some ? "a month from now on." : `a month, for ${NUMBERS[live.length] ?? live.length} thing${live.length === 1 ? "" : "s"}.`;
  const second = some ? `${whole.format(off * 12)} less in a year.` : idle.length ? `${money.format(sum(idle))} of it is for what you haven’t opened since October.` : "You have opened every one of them since October.";
  return (
    <section data-slot="moon-subscriptions" aria-label="Subscriptions" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={all - off}
          ms={1200}
          format={(n) => money.format(n)}
          said={`${money.format(all - off)} ${first} ${second}`}
          action={
            (some || idle.length > 0) && (
              <Button size="sm" variant={some ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => toggle(some ? [] : idle.map((s) => s.id))}>
                {some ? "Put it back" : "End what I don’t open"}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{some ? <span className="font-[560] text-(--moon-success) tabular-nums">{second}</span> : second}</span>
        </Told>

        <div
          role="group"
          tabIndex={0}
          aria-label={`What you have paid a month, since ${when.format(start)}. The arrow keys go from one to the next, and Enter ends one.`}
          className="moon-river mt-6"
          data-looking={lit ? "" : undefined}
          onPointerMove={(e) => find(e)}
          onPointerLeave={() => (setLit(null), setSpot(null))}
          onClick={(e) => {
            const hit = find(e);
            if (hit && live.includes(hit.s)) toggle(ended.includes(hit.s.id) ? ended.filter((i) => i !== hit.s.id) : [...ended, hit.s.id]);
          }}
          onBlur={() => (setLit(null), setSpot(null))}
          onKeyDown={(e) => {
            const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (e.key === "Escape") setLit(null);
            if (e.key === "Enter" && lit && live.some((s) => s.id === lit)) toggle(ended.includes(lit) ? ended.filter((i) => i !== lit) : [...ended, lit]);
            if (!by) return;
            e.preventDefault();
            const k = live.findIndex((s) => s.id === lit);
            const next = live[Math.min(live.length - 1, Math.max(0, k < 0 ? 0 : k + by))];
            setLit(next.id);
            const d = drawn.current[list.indexOf(next)];
            const i = Math.round(today * N) - 8;
            setSpot({ x: i / N, y: Math.min(0.72, (d.top[i] + d.low[i]) / 200) });
          }}
        >
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
            {list.map((s, k) => (
              <path key={s.id} ref={(el) => void (paths.current[k] = el)} className="moon-river-stream" data-used={s.opened > 0 && !s.ended ? "" : undefined} data-lit={lit === s.id ? "" : undefined} style={{ "--ink": s.ended ? 22 : ink(s) } as React.CSSProperties} />
            ))}
          </svg>
          <span aria-hidden className="moon-river-next" style={{ left: `${today * 100}%` }} />
          <span aria-hidden className="moon-river-today" style={{ left: `${today * 100}%` }} />
          {list.map((s, k) => (
            <span key={s.id} ref={(el) => void (names.current[k] = el)} aria-hidden className={cn("moon-river-name", !s.ended && ink(s) > 80 ? "text-white dark:text-[#0c0d10]" : "text-foreground")} style={{ right: `calc(${(1 - today) * 100}% + 8px)`, opacity: lit && lit !== s.id ? 0.25 : 1 }}>
              {s.name}
            </span>
          ))}
          {shown && spot && (
            <span aria-hidden className="moon-say moon-river-say" style={{ "--x": spot.x, "--y": spot.y } as React.CSSProperties}>
              <span className="block font-[560] text-foreground tabular-nums">
                {shown.name}
                {shown.ended ? "" : `, ${money.format(price(shown, now.getTime()))}`}
              </span>
              <span className="block text-muted-foreground tabular-nums">{shown.ended ? `Ended in ${when.format(at(shown.ended))}` : rise(shown)}</span>
            </span>
          )}
        </div>
        <div aria-hidden className="relative mt-2.5 h-4 text-[11.5px]/[16px] text-(--moon-subtle-foreground) tabular-nums">
          {Array.from({ length: new Date(stop).getFullYear() - new Date(start).getFullYear() + 1 }, (_, i) => new Date(start).getFullYear() + i).map((yr, i) => {
            const p = i ? x(new Date(yr, 0, 1).getTime()) : 0;
            return p < 0.97 && Math.abs(p - today) > 0.06 && (i === 0 || p > 0.09) ? (
              <span key={yr} className={cn("absolute whitespace-nowrap", Math.abs(p - today) < 0.17 && "@max-[480px]:hidden", i % 2 && "@max-[340px]:hidden")} style={{ left: `${p * 100}%` }}>
                {yr}
              </span>
            ) : null;
          })}
          <span className="absolute -translate-x-1/2 font-[560] text-foreground" style={{ left: `${today * 100}%` }}>
            Today
          </span>
          <span className="absolute end-0 whitespace-nowrap @max-[480px]:hidden">In a year</span>
        </div>
        <p className="mt-2 text-[12px]/[16px] text-muted-foreground">
          <span aria-hidden className="me-1.5 inline-block size-2.5 translate-y-px rounded-[3px] bg-(--moon-brand)" />
          The more you open it, the deeper the blue. It was {money.format(began)} in {when.format(start)}.
        </p>
        <p className="sr-only" aria-live="polite">
          {shown ? `${shown.name}, ${money.format(price(shown, now.getTime()))}. ${rise(shown)} ${about(shown)}.${ended.includes(shown.id) ? " Ended." : ""}` : ""}
        </p>
      </div>

      <ul className="moon-panel mt-[5px] px-4 py-1 @[560px]:px-5">
        {[...live]
          .sort((a, b) => a.opened / price(a, now.getTime()) - b.opened / price(b, now.getTime()))
          .map((s) => {
            const over = ended.includes(s.id);
            return (
              <li key={s.id} className="flex items-center gap-3 border-b border-border/70 py-2.5 last:border-0" onPointerEnter={(e) => e.pointerType === "mouse" && setLit(s.id)} onPointerLeave={() => setLit(null)}>
                <label className="flex min-w-0 flex-1 items-center gap-3">
                  <Switch size="sm" checked={!over} aria-label={`Keep ${s.name}`} onCheckedChange={(on) => toggle(on ? ended.filter((i) => i !== s.id) : [...ended, s.id])} />
                  <span className={cn("min-w-0 flex-1 transition-colors duration-300", over && "text-muted-foreground")}>
                    <span className="font-[540]">{s.name}</span>
                    <span className="block text-[12.5px]/[17px] text-muted-foreground tabular-nums">{over ? "Ends today" : about(s)}</span>
                  </span>
                </label>
                <span className="text-end tabular-nums">
                  <span className={cn(over && "text-muted-foreground line-through")}>{money.format(price(s, now.getTime()))}</span>
                  {s.prices.length > 1 && <span className="block text-[12.5px]/[17px] text-(--moon-warning)">was {money.format(s.prices[0].amount)}</span>}
                </span>
              </li>
            );
          })}
      </ul>
    </section>
  );
}

/** One that is ended runs dry over the next weeks, and not at a stroke. */
const narrow = (keep: number, x: number, today: number) => keep + (1 - keep) * Math.max(0, 1 - (x - today) / 0.035) ** 2;

/* ---- a sample: nine things, and nobody remembers the fourth ---- */
export const SAMPLE_SUBSCRIPTIONS: Subscription[] = [
  { id: "music", name: "Music", prices: [{ from: "2021-03-01", amount: 7.99 }, { from: "2023-07-01", amount: 9.99 }, { from: "2025-09-01", amount: 11.99 }], opened: 81 },
  { id: "store", name: "Photograph storage", prices: [{ from: "2021-08-01", amount: 1.99 }, { from: "2024-02-01", amount: 6.99 }], opened: 26 },
  { id: "films", name: "Films", prices: [{ from: "2022-01-10", amount: 5.99 }, { from: "2023-10-01", amount: 8.99 }, { from: "2025-04-01", amount: 12.99 }], opened: 17 },
  { id: "words", name: "Spanish lessons", prices: [{ from: "2022-06-01", amount: 9.99 }], opened: 0, last: "2024-08-19" },
  { id: "paper", name: "Newspaper", prices: [{ from: "2022-11-01", amount: 4 }, { from: "2023-11-01", amount: 14 }], opened: 58 },
  { id: "gym", name: "Gym", prices: [{ from: "2023-01-04", amount: 24 }, { from: "2025-01-04", amount: 29 }], opened: 3 },
  { id: "films2", name: "More films", prices: [{ from: "2023-12-20", amount: 7.99 }, { from: "2025-06-01", amount: 9.99 }], opened: 0, last: "2026-07-02" },
  { id: "food", name: "Recipes", prices: [{ from: "2024-04-01", amount: 5 }], opened: 9 },
  { id: "draw", name: "Drawing program", prices: [{ from: "2024-10-01", amount: 11.99 }, { from: "2026-02-01", amount: 14.99 }], opened: 0, last: "2026-05-11" },
];
