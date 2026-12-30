"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told, useGlide } from "./count";
import "./moonlit.css";
import "./block.css";
import "./spending.css";

/*
 * Every pound of a month.
 *
 * Banks sort a month into a pie, and nobody has ever spent a pie. So here is the money itself: a square for each pound
 * there was on payday, in the order they went, like words on a page. The rent is ten lines of it. The dark ones were
 * spoken for before the month began, the blue ones were chosen, and the green ones at the end are what was left. Take a
 * kind of thing out and the rest close up, all the way back along the page, and the green grows.
 */

export type Purchase = {
  id: string;
  what: string;
  at: Date;
  amount: number;
  /** What kind of thing it was. */
  kind: string;
  /** Spoken for: rent, power, the telephone. */
  fixed?: boolean;
};
export type SpendingProps = Omit<React.ComponentProps<"section">, "children"> & {
  purchases?: Purchase[];
  /** What there was to begin with, on payday. */
  start?: number;
  from?: Date;
  /** Anything less than this is small. */
  small?: number;
  onWithoutChange?: (kinds: string[]) => void;
  currency?: string;
  locale?: string;
};

const SMALL = "\0small";

/** One month of money, a square for each pound, and the same month without some of it. */
export function Spending({ purchases = MONTH, start = 2640, from = new Date(2026, 10, 27), small = 10, onWithoutChange, currency = "GBP", locale = "en-GB", className, ...props }: SpendingProps) {
  const [out, setOut] = useState<string[]>([]);
  const [near, setNear] = useState<number | null>(null);
  /** A kind of thing that is being pointed at below. */
  const [kind, setKind] = useState<string | null>(null);
  const [cols, setCols] = useState(88);
  const field = useRef<HTMLDivElement>(null);
  const paths = useRef<Record<string, SVGPathElement | null>>({});
  const starts = useRef<number[]>([]);

  const list = useMemo(() => [...purchases].sort((a, b) => a.at.getTime() - b.at.getTime()), [purchases]);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const gone = (p: Purchase) => !p.fixed && (out.includes(p.kind) || (out.includes(SMALL) && p.amount < small));
  const spent = list.reduce((n, p) => n + p.amount, 0);
  const saved = list.reduce((n, p) => n + (gone(p) ? p.amount : 0), 0);
  const left = start - spent;
  const fixed = list.filter((p) => p.fixed).reduce((n, p) => n + p.amount, 0);
  const chosen = list.filter((p) => !p.fixed);
  const tiny = chosen.filter((p) => p.amount < small);
  const kinds = [...new Set(chosen.map((p) => p.kind))]
    .map((k) => ({ k, n: chosen.filter((p) => p.kind === k).length, sum: chosen.filter((p) => p.kind === k).reduce((n, p) => n + p.amount, 0) }))
    .sort((a, b) => b.sum - a.sum);

  /* a square is a pound, unless there are too many of them to be seen */
  const all = Math.max(start, spent);
  const unit = [1, 2, 5, 10, 20, 50, 100, 500].find((u) => all / u <= 3400) ?? 1000;
  const total = Math.ceil(all / unit);
  const rows = Math.ceil(total / cols);
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    const fit = () => setCols(Math.max(30, Math.round(el.clientWidth / Math.max(5.6, Math.min(8, el.clientWidth / 88)))));
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    fit();
    return () => watch.disconnect();
  }, []);

  /** A stretch of so many squares, which goes on at the start of the next line as writing does. */
  const run = (a: number, b: number) => {
    let d = "";
    for (let r = Math.floor(a / cols); r * cols < b - 1e-6; r++) {
      const [x, z] = [Math.max(a, r * cols) - r * cols, Math.min(b, (r + 1) * cols) - r * cols];
      if (z - x > 0.001) d += `M${x.toFixed(3)} ${r}H${z.toFixed(3)}V${r + 1}H${x.toFixed(3)}Z`;
    }
    return d;
  };
  const weights = list.map((p) => (gone(p) ? 0 : 1));
  const lit = near !== null ? [near] : kind ? list.flatMap((p, i) => (!p.fixed && !gone(p) && (kind === SMALL ? p.amount < small : p.kind === kind) ? [i] : [])) : [];
  const now = useGlide(weights, (w) => draw(w), 1000, 160);
  function draw(w: number[]) {
    const d = { fixed: "", ff: "", chosen: "", first: "", lit: "" };
    let at = 0;
    starts.current = list.map((p, i) => {
      const size = (p.amount / unit) * w[i];
      const s = at;
      at += size;
      if (size > 0.02) {
        d[p.fixed ? "fixed" : "chosen"] += run(s, at);
        // its first square is paler, or half of it if there is only the one
        if (size > 1.2) d[p.fixed ? "ff" : "first"] += run(s, s + Math.min(1, size * 0.5));
        if (lit.includes(i)) d.lit += run(s, at);
      }
      return s;
    });
    const end = start / unit;
    const put = (k: string, v: string) => paths.current[k]?.setAttribute("d", v);
    put("fixed", d.fixed);
    put("ff", d.ff);
    put("chosen", d.chosen);
    put("first", d.first);
    put("lit", d.lit);
    put("left", at < end ? run(at, end) : "");
    put("short", at > end ? run(end, at) : "");
  }
  useEffect(() => draw(now.current));

  const change = (next: string[]) => {
    setNear(null);
    setOut(next);
    onWithoutChange?.(next.map((k) => (k === SMALL ? "small" : k)));
  };
  const dated = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" });
  const p = near === null ? null : list[near];
  const say = p && { title: `${p.what}, ${money.format(p.amount)}`, text: `${dated.format(p.at).replace(",", "")}. ${gone(p) ? "Left out" : p.amount >= start / 12 ? `One pound in every ${Math.round(start / p.amount)}` : `${whole.format(start - list.slice(0, near! + 1).reduce((n, q) => n + (gone(q) ? 0 : q.amount), 0))} left after it`}` };
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientY - r.top) / r.height) * rows) * cols + Math.floor(((e.clientX - r.left) / r.width) * cols);
    const k = list.findIndex((q, j) => !gone(q) && i >= Math.floor(starts.current[j]) && i < starts.current[j] + q.amount / unit);
    setNear(k < 0 ? null : k);
  };
  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const without = names.format(out.map((k) => (k === SMALL ? `anything under ${whole.format(small)}` : k.toLowerCase())));
  const short = left + saved < 0;
  let sum = 0;
  const dry = short ? list.find((q) => (sum += gone(q) ? 0 : q.amount) > start)?.at : undefined;
  const first = short ? "on the last day." : out.length ? `would have been left, of ${whole.format(start)}.` : `was left, of ${whole.format(start)}.`;
  const second = out.length ? `${whole.format(saved)} more, without ${without}.` : dry ? `It ran out on ${dry.toLocaleDateString(locale, { day: "numeric", month: "long" })}.` : `${whole.format(fixed)} was gone before you chose anything.`;
  const buttons = [{ k: SMALL, label: `Anything under ${whole.format(small)}`, n: tiny.length, sum: tiny.reduce((n, q) => n + q.amount, 0) }, ...kinds.map((k) => ({ ...k, label: k.k }))].filter((k) => k.n);

  /* each week begins somewhere down the page */
  const weeks = [0, 7, 14, 21, 28].flatMap((d) => {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d);
    let n = 0;
    for (const q of list) {
      if (q.at >= day) return [{ day, row: Math.floor(n / unit / cols) }];
      n += gone(q) ? 0 : q.amount;
    }
    return [];
  });
  const mid = near === null ? 0 : (starts.current[near] ?? 0);

  return (
    <section data-slot="moon-spending" aria-label="A month of spending" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3.5 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={left + saved}
          ms={1100}
          format={(n) => whole.format(Math.round(n) || 0).replace("-", "−")}
          said={`${whole.format(left + saved)} ${first} ${second}`}
          action={
            <Button size="sm" variant={out.length ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => change(out.length ? [] : [SMALL])}>
              {out.length ? "Put it back" : "Leave out the small things"}
            </Button>
          }
        >
          {first}
          <span className="block">
            {out.length ? (
              <>
                <span className="font-[560] text-(--moon-success) tabular-nums">{whole.format(saved)} more</span>, without {without}.
              </>
            ) : (
              second
            )}
          </span>
        </Told>

        <div className="mt-5 grid grid-cols-[44px_minmax(0,1fr)]">
          <div aria-hidden className="relative text-[11px] whitespace-nowrap text-(--moon-subtle-foreground) tabular-nums">
            {weeks.map((w, i) => (i === 0 || (w.row - weeks[i - 1].row) / rows > 0.055) && (
              <span key={i} className="absolute start-0 leading-none transition-[top] duration-700 ease-(--moon-ease-quiet) motion-reduce:transition-none" style={{ top: `${(w.row / rows) * 100}%` }}>
                {w.day.toLocaleDateString(locale, { day: "numeric", month: "short" })}
              </span>
            ))}
          </div>
          <div
            ref={field}
            role="group"
            tabIndex={0}
            aria-label="Everything you bought, in order. The left and right arrows go from one to the next."
            className="moon-pounds"
            data-looking={lit.length ? "" : undefined}
            style={{ aspectRatio: `${cols} / ${rows}`, "--cell": `calc(100% / ${cols})`, "--line": `calc(100% / ${rows})` } as React.CSSProperties}
            onKeyDown={(e) => {
              if (e.key === "Escape") return setNear(null);
              const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
              if (!by) return;
              e.preventDefault();
              setNear((n) => Math.min(list.length - 1, Math.max(0, n === null ? (by > 0 ? 0 : list.length - 1) : n + by)));
            }}
            onBlur={() => setNear(null)}
            onPointerDown={point}
            onPointerMove={point}
            onPointerLeave={(e) => e.pointerType === "mouse" && setNear(null)}
          >
            <svg aria-hidden viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" shapeRendering="crispEdges">
              {(["left", "fixed", "ff", "chosen", "first", "short"] as const).map((k) => (
                <path key={k} ref={(el) => void (paths.current[k] = el)} className={{ left: "moon-pounds-left", fixed: "moon-pounds-fixed", ff: "moon-pounds-fixed-first", chosen: "moon-pounds-chosen", first: "moon-pounds-first", short: "moon-pounds-short" }[k]} />
              ))}
              <path ref={(el) => void (paths.current.lit = el)} className="moon-pounds-lit" data-fixed={p?.fixed ? "" : undefined} />
            </svg>
            {say && p && (
              <span aria-hidden className="moon-say moon-pounds-say" style={{ left: `clamp(0px, calc(${((mid % cols) / cols) * 100}% - 40px), calc(100% - 200px))`, top: `min(calc(${((Math.floor((mid + p.amount / unit) / cols) + 1) / rows) * 100}% + 7px), calc(100% - 12px))` }}>
                <span className="block font-[560] text-foreground">{say.title}</span>
                <span className="block text-muted-foreground tabular-nums">{say.text}</span>
              </span>
            )}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {say ? `${say.title}. ${say.text}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]/[16px] text-muted-foreground @[560px]:ps-[44px]">
          {[
            ["bg-[color-mix(in_oklab,var(--foreground)_80%,var(--card))]", "Spoken for"],
            ["bg-(--moon-brand)", "Chosen"],
            ["bg-[color-mix(in_oklab,var(--moon-success)_34%,var(--card))]", "Left"],
          ].map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2", c)} /> {t}
            </span>
          ))}
          <span className="@[560px]:ms-auto">Each square is {whole.format(unit)}. A pale one begins the next thing</span>
        </div>
      </div>

      <div className="moon-panel mt-[5px] px-4 pt-3 pb-4 @[560px]:px-5">
        <h3 className="font-[560]">What if you hadn’t?</h3>
        <div role="group" aria-label="What to count" className="mt-2.5 flex flex-wrap gap-2">
          {buttons.map((b) => {
            const off = out.includes(b.k);
            return (
              <button key={b.k} type="button" aria-pressed={!off} className="moon-take" onPointerEnter={(e) => e.pointerType === "mouse" && setKind(b.k)} onPointerLeave={() => setKind(null)} onClick={() => (setKind(null), change(off ? out.filter((k) => k !== b.k) : [...out, b.k]))}>
                <span className={cn("text-[13.5px]/[19px] font-[560] tracking-[-0.01em]", off && "text-(--moon-subtle-foreground)")}>{b.label}</span>
                <span className="text-[12px]/[16px] text-muted-foreground tabular-nums">
                  {b.n === 1 ? "Once" : `${b.n} times`}, {whole.format(b.sum)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---- a sample month: paid on a Friday, and Christmas at the end of it ---- */
const MONTH: Purchase[] = (() => {
  let seed = 31;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: Purchase[] = [];
  const day = (d: number, h: number, m = 0) => new Date(2026, 10, 27 + d, h, m);
  const add = (what: string, d: number, h: number, amount: number, kind: string, fixed?: boolean) => out.push({ id: String(out.length), what, at: day(d, Math.floor(h), Math.round((h % 1) * 60)), amount: Math.round(amount * 20) / 20, kind, fixed });
  add("Rent", 1, 6, 890, "Home", true);
  add("Power and gas", 3, 6, 118, "Home", true);
  add("Council tax", 4, 6, 142, "Home", true);
  add("Telephone", 6, 6, 18, "Home", true);
  add("Broadband", 9, 6, 32, "Home", true);
  add("Bus pass", 3, 8.1, 72, "Getting about", true);
  for (let d = 0; d < 30; d++) {
    const end = (d + 5) % 7 > 4;
    if (!end && chance() < 0.72) add(chance() < 0.6 ? "Coffee by the station" : "Coffee and a bun", d, 8.3 + chance() * 0.5, 3.2 + chance() * 2.8, "Coffee");
    if (!end && chance() < 0.4) add("Lunch on the quay", d, 12.6 + chance(), 7.5 + chance() * 6, "Eating out");
    if (d % 7 === 1 || d % 7 === 5) add("The big shop", d, 17.8, 34 + chance() * 26, "Food for home");
    else if (chance() < 0.24) add("Milk and bread", d, 18.6, 3 + chance() * 7, "Food for home");
    if (end && chance() < 0.75) add("Supper with friends", d, 19.8, 22 + chance() * 24, "Eating out");
  }
  add("A coat", 8, 15.4, 96, "Things");
  add("A film, and popcorn", 15, 19.3, 21, "Going out");
  add("Presents", 19, 13.2, 84, "Presents");
  add("Presents, again", 23, 16.7, 61, "Presents");
  add("Train home", 26, 9.4, 47, "Getting about");
  add("A lamp", 12, 14.1, 42, "Things");
  add("Tickets for March", 5, 21.2, 38, "Going out");
  return out;
})();
