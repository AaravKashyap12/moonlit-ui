"use client";

import { useRef, useState } from "react";
import { partsOf, sayDay, weekdayName, type Day } from "./day-sums";
import "./week-sheet.css";

/*
 * A sheet of weeks that runs on without stopping for months, as time does. Months are told by their ground. A run of
 * days is never broken in two by the end of a page.
 */

export type WeekSheetProps = {
  /** A Monday. */
  from: Day;
  weeks: number;
  label: string;
  locale: string;
  /** What to say of a day in data attributes, and to somebody who can't see them. */
  mark?: (d: Day) => { data?: Record<string, string | undefined>; says?: string; off?: boolean; pressed?: boolean };
  /** Weekday names that can be pressed. */
  heads?: { on: boolean[]; onPress: (i: number) => void };
  onDown?: (d: Day) => void;
  /** The hand has gone on to this day while held. */
  onOver?: (d: Day) => void;
  onUp?: (d: Day) => void;
  /** Enter or Space. */
  onKey?: (d: Day) => void;
  onHover?: (d: Day | null) => void;
};

export function WeekSheet({ from, weeks, label, locale, mark, heads, onDown, onOver, onUp, onKey, onHover }: WeekSheetProps) {
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const last = useRef<Day | null>(null);
  const [at, setAt] = useState<Day | null>(null);
  const days = Array.from({ length: weeks * 7 }, (_, i) => from + i);
  const tab = at !== null && at >= from && at < from + weeks * 7 ? at : (days.find((d) => mark?.(d).pressed) ?? days.find((d) => !mark?.(d).off) ?? from);

  /** The day under the hand, or the nearest one if it has left the sheet. */
  const under = (e: React.PointerEvent): Day => {
    const r = box.current!.getBoundingClientRect();
    const k = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width));
    const col = Math.floor((getComputedStyle(box.current!).direction === "rtl" ? 1 - k : k) * 7);
    const row = Math.floor(Math.min(0.999, Math.max(0, (e.clientY - r.top) / r.height)) * weeks);
    return from + row * 7 + col;
  };

  return (
    <div className="moon-weeks" data-slot="moon-weeks">
      <div className="moon-weeks-heads">
        {Array.from({ length: 7 }, (_, i) =>
          heads ? (
            <button key={i} type="button" className="moon-target" aria-pressed={heads.on[i]} onClick={() => heads.onPress(i)}>
              <span aria-hidden>{weekdayName(i, locale, "short")}</span>
              <span className="sr-only">{weekdayName(i, locale)}</span>
            </button>
          ) : (
            <span key={i} aria-hidden>
              {weekdayName(i, locale, "short")}
            </span>
          ),
        )}
      </div>
      <div
        ref={box}
        role="group"
        aria-label={label}
        className="moon-weeks-days"
        // where nothing is drawn by hand, a swipe is for the page
        style={{ touchAction: onDown ? "none" : "pan-y" }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const d = under(e);
          if (mark?.(d).off) return;
          held.current = true;
          last.current = d;
          e.currentTarget.setPointerCapture(e.pointerId);
          onDown?.(d);
        }}
        onPointerMove={(e) => {
          const d = under(e);
          if (!held.current) return onHover?.(d);
          if (d === last.current) return;
          last.current = d;
          onOver?.(d);
        }}
        onPointerUp={(e) => {
          if (!held.current) return;
          held.current = false;
          onUp?.(under(e));
        }}
        onPointerCancel={() => (held.current = false)}
        onPointerLeave={() => onHover?.(null)}
        onKeyDown={(e) => {
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
          const by = { ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7 }[e.key];
          if (by) {
            e.preventDefault();
            const to = Math.min(from + weeks * 7 - 1, Math.max(from, tab + by));
            setAt(to);
            box.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
          }
        }}
      >
        {days.map((d) => {
          const { d: n, m } = partsOf(d);
          const say = mark?.(d);
          return (
            <button
              key={d}
              type="button"
              data-day={d}
              data-odd={m % 2 ? "" : undefined}
              {...Object.fromEntries(Object.entries(say?.data ?? {}).map(([k, v]) => [`data-${k}`, v]))}
              tabIndex={d === tab ? 0 : -1}
              disabled={say?.off}
              aria-pressed={say?.pressed}
              onFocus={() => setAt(d)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onKey?.(d);
              }}
            >
              {n === 1 && <i aria-hidden>{sayDay(d, locale, { month: "short" })}</i>}
              <span aria-hidden>{n}</span>
              <span className="sr-only">
                {sayDay(d, locale, { weekday: "long", day: "numeric", month: "long" })}
                {say?.says ? `, ${say.says}` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
