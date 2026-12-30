"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Switch } from "./switch";
import { paceWith, runsOut, toLast, usageStops, type UsageChange } from "./usage-rules";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./usage-line.css";

/*
 * Usage: when what you have will run out, and what would make it last.
 *
 * "82% used" leaves you to work out whether that's bad. This carries the line
 * on at the pace it's going, so where it meets the limit is a day and an hour.
 * Take that end and pull it to when it has to last, and it finds the fewest
 * changes that would do it. Or switch one on, and see the end move.
 */

export { paceWith, runsOut, toLast, usageStops, type UsageChange } from "./usage-rules";
type Words = {
  used: (part: number) => string;
  ends: (when: string, without: string) => string;
  lasts: (when: string, spare: number) => string;
  fresh: (when: string) => string;
  gone: (when: string) => string;
  without: (long: string) => string;
  now: string;
  limit: string;
  /** The name of the end you can pull. */
  end: string;
  changes: string;
  more: (long: string) => string;
  enough: string;
  far: string;
  when: (at: Date) => string;
  day: (at: Date) => string;
  long: (ms: number) => string;
};
const HOUR = 3_600_000;
const clock = (d: Date) => (d.getHours() === 0 ? "midnight" : d.getHours() === 12 ? "noon" : `${d.getHours() % 12}\u00a0${d.getHours() < 12 ? "am" : "pm"}`);
/** It's a guess, so it's said to the hour. */
const near = (t: number) => new Date(Math.round(t / HOUR) * HOUR);
const WORDS: Words = {
  used: (part) => `${Math.round(part * 100)}% used`,
  ends: (when, without) => `Runs out on ${when}, ${without} too soon.`,
  lasts: (when, spare) => `Lasts until ${when}${spare >= 0.01 ? `, with ${Math.round(spare * 100)}% to spare` : ""}.`,
  fresh: (when) => `Nothing used yet. It starts again on ${when}.`,
  gone: (when) => `All used. It starts again on ${when}.`,
  without: (long) => `${long} without`,
  now: "Now",
  limit: "Limit",
  end: "Make it last until",
  changes: "What would make it last",
  more: (long) => `${long} more`,
  enough: "lasts",
  far: "Even all of these won’t reach that far.",
  when: (at) => `${at.toLocaleDateString("en-GB", { weekday: "long" })} at ${clock(at)}`,
  day: (at) => at.toLocaleDateString("en-GB", { weekday: "short" }),
  long: (ms) => {
    const hours = Math.round(ms / HOUR);
    if (hours < 1) return `${Math.max(1, Math.round(ms / 60_000))} minutes`;
    if (hours < 36) return hours === 1 ? "1 hour" : `${hours} hours`;
    const days = Math.round(hours / 24);
    return `${days} days`;
  },
};

export type UsageLineProps = Omit<React.ComponentProps<"section">, "children" | "title" | "onChange"> & {
  title: string;
  /** When this week, month or day began, and when it starts again. */
  from: Date;
  until: Date;
  now: Date;
  used: number;
  limit: number;
  /** What had been used by when, for the line so far. A straight one without it. */
  so?: { at: Date; used: number }[];
  /** What goes in a day, as things are now. The average so far without it. */
  daily?: number;
  /** What could be done about it. */
  changes?: UsageChange[];
  on?: string[];
  defaultOn?: string[];
  onChange?: (on: string[]) => void;
  words?: Partial<Words>;
};

const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A number that goes to where it's told and slows as it gets there. Told `held`, it's there at once. */
function useGlide(target: number, held: boolean) {
  const [at, setAt] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    if (held || still()) {
      now.current = target;
      setAt(target);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const step = (t: number) => {
      const gap = target - now.current;
      now.current = Math.abs(gap) < 0.0004 ? target : now.current + gap * (1 - Math.exp(-(t - last) / 110));
      last = t;
      setAt(now.current);
      if (now.current !== target) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, held]);
  return held ? target : at;
}

/** What's been used, when it runs out at this pace, and what would make it last. */
export function UsageLine({ title, from, until, now, used, limit, so, daily, changes = [], on: onProp, defaultOn = [], onChange, words: wordsProp, className, ...props }: UsageLineProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [own, setOwn] = useState(defaultOn);
  const on = onProp ?? own;
  const [held, setHeld] = useState<number | null>(null);
  const [far, setFar] = useState(false);
  const plot = useRef<HTMLDivElement>(null);

  const [a, b, n] = [from.getTime(), until.getTime(), now.getTime()];
  const rate = daily !== undefined ? daily / (24 * HOUR) : n > a ? used / (n - a) : 0;
  const usage = { used, limit, rate, now: n };
  const stops = useMemo(() => usageStops({ used, limit, rate, now: n }, changes), [used, limit, rate, n, changes]);
  const end = runsOut(usage, paceWith(changes, on));
  const gone = used >= limit;
  const x = (t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  // past the day it starts again the end goes down the side: what's left over. One number holds both.
  const place = (t: number) => (t <= b ? x(t) : 1 + (1 - (used + (limit - used) * ((b - n) / (t - n))) / limit));
  const at = useGlide(held ?? place(end), held !== null);
  const ex = Math.min(1, at);
  const ey = at <= 1 ? 1 : 1 - (at - 1);
  const short = b - end;

  const change = (next: string[]) => {
    if (next.length === on.length && next.every((id) => on.includes(id))) return;
    setOwn(next);
    onChange?.(next);
  };
  const pull = (clientX: number) => {
    const box = plot.current!.getBoundingClientRect();
    const rtl = getComputedStyle(plot.current!).direction === "rtl";
    const part = (rtl ? box.right - clientX : clientX - box.left) / box.width;
    const to = Math.min(1, Math.max(x(n) + 0.02, part));
    setHeld(to);
    const stop = toLast(stops, a + to * (b - a));
    // where it stands with nothing changed is near enough to where it was
    setFar(stop.end < a + to * (b - a) - HOUR);
    change(stop.on);
  };
  const step = (by: 1 | -1) => {
    const next = by > 0 ? stops.find((s) => s.end > end + 1) : stops.findLast((s) => s.end < end - 1);
    if (next && !(by > 0 && end >= b)) change(next.on);
  };

  const days = useMemo(() => {
    const out: Date[] = [];
    const every = Math.max(1, Math.ceil((b - a) / (24 * HOUR) / 7));
    for (const d = new Date(a); d.getTime() < b - HOUR; d.setDate(d.getDate() + every)) out.push(new Date(d));
    return out;
  }, [a, b]);
  const line = (so?.length ? [...so.map((p) => [x(p.at.getTime()), p.used / limit]), [x(n), used / limit]] : [[0, 0], [x(n), used / limit]]) as [number, number][];
  const path = line.map(([px, py], i) => `${i ? "L" : "M"}${px * 100} ${100 - py * 100}`).join("");
  const [hx, hy] = [x(n) * 100, 100 - (Math.min(1, used / limit) * 100)];
  const gap = 1 - (gone ? x(n) : ex);
  const style = (left: number, up: number) => ({ insetInlineStart: `${left * 100}%`, bottom: `${up * 100}%` });

  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-usage" data-short={end < b || undefined} data-held={held !== null || undefined} className={cn("moon-usage", className)} {...props}>
      <header>
        <h3 id={`${uid}-title`}>{title}</h3>
        <span>{words.used(Math.min(1, used / limit))}</span>
      </header>
      <p className="moon-usage-say" role="status">
        {gone ? words.gone(words.when(until)) : end < b ? words.ends(words.when(near(end)), words.long(short)) : !rate ? words.fresh(words.when(until)) : words.lasts(words.when(until), 1 - (used + rate * paceWith(changes, on) * (b - n)) / limit)}
      </p>

      <div className="moon-usage-chart">
        <div ref={plot} className="moon-usage-plot">
          <span className="moon-usage-limit">{words.limit}</span>
          {gap > 0.004 && (
            <div className="moon-usage-gap" style={{ width: `${gap * 100}%` }}>
              {gap > 0.2 && <span>{words.without(words.long(gone ? b - n : Math.max(HOUR, short)))}</span>}
            </div>
          )}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path className="moon-usage-under" d={`${path}L${hx} 100L${line[0]![0] * 100} 100Z`} />
            {!gone && <path className="moon-usage-ahead" d={`M${hx} ${hy}L${ex * 100} ${100 - ey * 100}`} />}
            <path d={path} />
          </svg>
          <i className="moon-usage-now" style={style(x(n), Math.min(1, used / limit))} aria-hidden />
          {!gone && Number.isFinite(end) && (
            <button
              type="button"
              role="slider"
              className="moon-usage-end"
              aria-label={words.end}
              aria-valuemin={Math.round(x(n) * 100)}
              aria-valuemax={100}
              aria-valuenow={Math.round(x(end) * 100)}
              aria-valuetext={words.when(near(Math.min(end, b)))}
              aria-disabled={!changes.length || undefined}
              style={style(ex, ey)}
              onPointerDown={(e) => {
                if (e.button || !changes.length) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld(ex);
              }}
              onPointerMove={(e) => held !== null && pull(e.clientX)}
              onPointerUp={() => (setHeld(null), setFar(false))}
              onPointerCancel={() => (setHeld(null), setFar(false))}
              onKeyDown={(e) => {
                const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
                if (!by) return;
                e.preventDefault();
                step(by as 1 | -1);
              }}
            >
              <i />
            </button>
          )}
        </div>
        <div className="moon-usage-days" aria-hidden>
          {days.map((d) => (
            <span key={d.getTime()} style={{ insetInlineStart: `${x(d.getTime()) * 100}%` }}>
              {words.day(d)}
            </span>
          ))}
        </div>
      </div>

      {changes.length > 0 && !gone && (
        <fieldset className="moon-usage-changes">
          <legend>{far ? words.far : words.changes}</legend>
          {changes.map((c) => {
            const is = on.includes(c.id);
            const without = runsOut(usage, paceWith(changes, on.filter((id) => id !== c.id)));
            const having = runsOut(usage, paceWith(changes, [...on.filter((id) => id !== c.id), c.id]));
            return (
              <label key={c.id} data-on={is || undefined}>
                <span>{c.label}</span>
                <small>{without >= b ? "" : having >= b ? words.enough : words.more(words.long(having - without))}</small>
                <Switch size="sm" checked={is} onCheckedChange={(v) => change(v ? [...on, c.id] : on.filter((id) => id !== c.id))} />
              </label>
            );
          })}
        </fieldset>
      )}
    </section>
  );
}
