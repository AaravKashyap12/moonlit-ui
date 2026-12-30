"use client";

import { Slider } from "@base-ui/react/slider";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import "./moonlit.css";
import "./block.css";
import "./numbers.css";

/*
 * Numbers with a beginning.
 *
 * “10,000+ customers” is a number without a before, and nobody can tell whether it was won or bought. Here all of them
 * lie on one length of time, each from nothing to its most, with one hand through the four of them. Pull it back, and
 * they go back together, to the night it fell over and to the morning there was one customer. One of the four should be
 * a number you are not proud of. It is what makes the other three true.
 */

export type NumbersFigure = {
  id: string;
  label: string;
  /** What it was, from when. The first is where it began, and the last is today. */
  was: { at: Date; value: number }[];
  /** How it is counted, in a few words. */
  counted?: string;
  /** Less of it is better. */
  bad?: boolean;
  format?: Intl.NumberFormatOptions;
};
export type NumbersProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  title?: string;
  figures?: NumbersFigure[];
  /** What happened, and when. The first one is the first day. */
  events?: { at: Date; text: string }[];
  now?: Date;
  locale?: string;
};

/** Four figures, and the years they took. */
export function Numbers({ title = "In numbers, including the bad one", figures = SAMPLE_FIGURES, events = EVENTS, now = new Date(2026, 11, 31), locale = "en-GB", className, ...props }: NumbersProps) {
  const reduced = useReducedMotion();
  const start = Math.min(...figures.flatMap((f) => f.was.map((w) => w.at.getTime())), ...events.map((e) => e.at.getTime()));
  const end = now.getTime();
  const [at, setAt] = useState(end);
  const moving = useRef(0);
  useEffect(() => () => cancelAnimationFrame(moving.current), []);

  const days = Math.round((end - start) / 864e5);
  const x = (t: number) => (t - start) / (end - start);
  const today = at >= end - 432e5;
  /** Between two days it was counted, it is somewhere between the two. */
  const value = (f: NumbersFigure, t: number) => {
    const k = f.was.findIndex((w) => w.at.getTime() > t);
    if (k === 0) return 0;
    if (k < 0) return f.was[f.was.length - 1].value;
    const [a, b] = [f.was[k - 1], f.was[k]];
    return a.value + ((b.value - a.value) * (t - a.at.getTime())) / (b.at.getTime() - a.at.getTime());
  };
  const sparks = useMemo(
    () =>
      figures.map((f) => {
        const most = Math.max(...f.was.map((w) => w.value)) || 1;
        const pts = f.was.map((w) => `${(x(w.at.getTime()) * 100).toFixed(2)} ${(100 - (w.value / most) * 100).toFixed(2)}`);
        return { most, peak: x(f.was.find((w) => w.value === most)?.at.getTime() ?? end), d: `M${pts.join("L")}${x(f.was[f.was.length - 1].at.getTime()) < 1 ? "H100" : ""}` };
      }),
    [figures, start, end], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* it is played back through the years, and not jumped to, so that they are seen going by */
  const go = (to: number) => {
    cancelAnimationFrame(moving.current);
    if (reduced) return setAt(to);
    const from = at;
    const began = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - began) / 1700);
      setAt(from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2));
      if (p < 1) moving.current = requestAnimationFrame(step);
    };
    moving.current = requestAnimationFrame(step);
  };
  const past = events.filter((e) => e.at.getTime() <= at + 1);
  const last = past[past.length - 1];
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  const short = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" });
  const told = (f: NumbersFigure) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0, ...f.format }).format(value(f, at));

  return (
    <section data-slot="moon-numbers" aria-label={title} className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <h2 className="text-[17px]/[24px] font-[580] tracking-[-0.018em]">{title}</h2>
        <Button size="sm" variant="secondary" register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1" onClick={() => go(today ? start : end)}>
          {today ? "Go back to the first day" : "Back to today"}
        </Button>
      </div>

      {/* all of them lie on the same length of time, each from nothing to its most, and one hand goes through the lot */}
      <div className="moon-years mt-6">
        <ul>
          {figures.map((f, i) => (
            <li key={f.id} className="moon-years-lane">
              <div className="moon-years-told">
                <p className="shrink-0 whitespace-nowrap text-[40px]/[42px] font-[590] tracking-[-0.05em] tabular-nums @[680px]:text-[46px]/[48px]">{told(f)}</p>
                <p className="min-w-0 text-[14px]/[19px] font-[550] tracking-[-0.01em]">
                  {f.label}
                  {f.counted && <span className="block text-[12.5px]/[17px] font-[450] text-pretty text-muted-foreground">{f.counted}</span>}
                </p>
              </div>
              <div aria-hidden className="moon-years-plot" style={{ "--ink": f.bad ? "var(--moon-amber)" : "var(--moon-brand)" } as React.CSSProperties}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path d={sparks[i].d} className="moon-years-later" />
                  <g style={{ clipPath: `inset(-8px ${(100 - x(at) * 100).toFixed(3)}% -8px -8px)` }}>
                    <path d={`${sparks[i].d}V100H0Z`} className="moon-years-under" />
                    <path d={sparks[i].d} className="moon-years-then" />
                  </g>
                </svg>
                {/* the most it ever was, where that isn't today */}
                {sparks[i].peak < 0.94 && (
                  <span className="moon-years-most" style={{ left: `calc(${sparks[i].peak * 100}% + 9px)`, opacity: Math.abs(sparks[i].peak - x(at)) < 0.09 ? 0 : 1 }}>
                    {new Intl.NumberFormat(locale, { maximumFractionDigits: 0, ...f.format }).format(sparks[i].most)} at its most
                  </span>
                )}
                <i className="moon-years-dot" style={{ left: `${(x(at) * 100).toFixed(3)}%`, top: `${(100 - (value(f, at) / sparks[i].most) * 100).toFixed(3)}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <Slider.Root
          value={Math.round((at - start) / 864e5)}
          min={0}
          max={days}
          step={1}
          largeStep={91}
          onValueChange={(v) => {
            cancelAnimationFrame(moving.current);
            setAt((v as number) >= days ? end : start + (v as number) * 864e5);
          }}
          className="moon-years-field"
        >
          <Slider.Control className="size-full touch-pan-y cursor-ew-resize">
            <Slider.Track className="relative size-full">
              <Slider.Thumb className="moon-years-hand" aria-label="The day the numbers are for" getAriaValueText={() => `${day.format(at)}. ${figures.map((f) => `${told(f)} ${f.label}`).join(", ")}`}>
                {/* at either end it leans in, so as not to hang off the page */}
                <span aria-hidden style={{ "--nudge": ((0.5 - x(at)) * 2) ** 5 } as React.CSSProperties}>
                  {today ? "Today" : short.format(at)}
                </span>
              </Slider.Thumb>
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <div aria-hidden className="moon-years-axis">
          {events.map((e) => (
            <i key={e.at.getTime()} data-past={e.at.getTime() <= at + 1 ? "" : undefined} style={{ left: `${x(e.at.getTime()) * 100}%` }} />
          ))}
          {Array.from({ length: now.getFullYear() - new Date(start).getFullYear() }, (_, i) => new Date(start).getFullYear() + 1 + i).map((y) => (
            <span key={y} className={cn("transition-opacity duration-200", Math.abs(x(new Date(y, 0, 1).getTime()) - x(at)) < 0.1 && "opacity-0")} style={{ left: `${x(new Date(y, 0, 1).getTime()) * 100}%` }}>
              {y}
            </span>
          ))}
        </div>
      </div>
      <p role="status" className="mt-4 min-h-[44px] text-[14.5px]/[22px] text-pretty @[560px]:min-h-[22px]">
        {last && (
          <span key={last.at.getTime()} className="moon-arrive block">
            <span className="font-[560]">{day.format(last.at)}.</span> <span className="text-muted-foreground">{last.text}</span>
          </span>
        )}
      </p>
    </section>
  );
}

/* ---- a sample of four years, from a small company that isn't there ---- */
const on = (y: number, m: number, d = 1) => new Date(y, m - 1, d);
const EVENTS = [
  { at: on(2023, 3, 6), text: "One customer, who was somebody’s sister." },
  { at: on(2023, 9, 18), text: "The first person we didn’t know." },
  { at: on(2024, 6, 14), text: "The night it all fell over. We lost nine hours, and forty people." },
  { at: on(2025, 2, 3), text: "It speaks Spanish. Nothing else had been asked for as often." },
  { at: on(2025, 11, 20), text: "Somebody answers at night as well." },
  { at: on(2026, 8, 30), text: "A year without losing anybody’s work." },
];
export const SAMPLE_FIGURES: NumbersFigure[] = [
  { id: "people", label: "teams use it", counted: "They opened it last week, and paid", was: [[2023, 3, 6, 1], [2023, 9, 18, 34], [2024, 6, 13, 612], [2024, 7, 1, 571], [2025, 2, 3, 980], [2025, 11, 20, 2210], [2026, 8, 30, 3604], [2026, 12, 31, 4128]].map(([y, m, d, value]) => ({ at: on(y, m, d), value })) },
  { id: "answer", label: "minutes to an answer", counted: "The middle one, nights and Sundays too", was: [[2023, 3, 6, 4], [2023, 9, 18, 22], [2024, 6, 14, 190], [2024, 9, 1, 95], [2025, 2, 3, 71], [2025, 11, 20, 18], [2026, 12, 31, 11]].map(([y, m, d, value]) => ({ at: on(y, m, d), value })) },
  { id: "asked", label: "things you asked for, made", counted: "We said no to a good many more", was: [[2023, 3, 6, 0], [2023, 9, 18, 19], [2024, 6, 14, 71], [2025, 2, 3, 118], [2025, 11, 20, 176], [2026, 12, 31, 241]].map(([y, m, d, value]) => ({ at: on(y, m, d), value })) },
  { id: "down", label: "hours it was down", counted: "All of them, since we began", bad: true, was: [[2023, 3, 6, 0], [2023, 9, 18, 6], [2024, 6, 13, 11], [2024, 6, 15, 20], [2025, 2, 3, 24], [2025, 11, 20, 27], [2026, 12, 31, 28]].map(([y, m, d, value]) => ({ at: on(y, m, d), value })) },
];
