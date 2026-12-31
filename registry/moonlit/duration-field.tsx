"use client";

import { Check } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./duration-field.css";

/*
 * Duration field that remembers.
 *
 * Asked how long a thing will take, people think of the time it all went well. The other times are on record and
 * nobody shows them. So the last few stand here as dots along the same line: the ones that would have been done in
 * the time you typed are filled, and the rest are out beyond it.
 */

export type DurationFieldProps = {
  /** In minutes. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (minutes: number) => void;
  /** How long it took the last few times, in minutes, latest last. */
  past?: number[];
  /** When it begins: "09:30". Then it says when it would be done. */
  startAt?: string;
  /** What it is: "Proofreading". */
  label: string;
  disabled?: boolean;
  className?: string;
};

const WORD: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, fifty: 50, ninety: 90 };

/** "1h 30", "90", "1:30", "an hour and a half", "half an hour", in minutes. */
export function readDuration(text: string): number | null {
  let t = ` ${text.toLowerCase().replace(/½/g, ".5").replace(/¼/g, ".25").replace(/¾/g, ".75").replace(/,/g, ".").trim()} `;
  if (!t.trim()) return null;
  const clock = /^ (\d{1,2}):([0-5]\d) $/.exec(t);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  t = t.replace(/three quarters of an hour/g, "45 min").replace(/(?:a )?quarter of an hour/g, "15 min").replace(/half an hour|half hour/g, "30 min").replace(/(\w+) hours? and a half/g, "$1.5 hours").replace(/(\w+) and a half hours?/g, "$1.5 hours");
  t = t.replace(/\b([a-z-]+)(\.5)?(?= (?:h|m|d|\.5))/g, (all, w, half) => (w in WORD ? `${WORD[w]}${half ?? ""}` : all)).replace(/\band\b/g, " ");
  let sum = 0;
  let last = "";
  let rest = t;
  for (const [all, n, unit] of t.matchAll(/(\d*\.?\d+)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m)?(?=[\s\d]|$)/g)) {
    const u = unit?.[0] ?? (last === "h" ? "m" : last ? "" : "m");
    if (!u) return null;
    sum += Number(n) * (u === "d" ? 1440 : u === "h" ? 60 : 1);
    last = u;
    rest = rest.replace(all, " ");
  }
  return rest.trim() || !last ? null : Math.round(sum);
}
export const sayDuration = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function DurationField({ value: valueProp, defaultValue = 45, onValueChange, past = [], startAt, label, disabled, className }: DurationFieldProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [text, setText] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const lane = useRef<HTMLDivElement>(null);
  const id = useId();
  const read = text === null ? null : readDuration(text);
  const lost = text !== null && !!text.trim() && read === null;

  // the line is long enough for the longest of them, and stays put while the hand is on it
  const long = Math.max(value, ...past, 30) * 1.12;
  const frozen = useRef(long);
  if (!held) frozen.current = long;
  const step = [15, 30, 60, 120, 240, 480, 1440, 2880, 10080].find((s) => frozen.current / s <= 6) ?? 20160;
  const at = (m: number) => `${(clamp(m / frozen.current, 0, 1) * 100).toFixed(2)}%`;

  /** Where each stands: those that took nearly as long are on top of one another. */
  const dots = useMemo(() => {
    const wide = frozen.current / 19;
    const piles = new Map<number, number>();
    return past.map((m, i) => {
      const slot = Math.round(m / wide);
      const up = piles.get(slot) ?? 0;
      piles.set(slot, up + 1);
      return { m, i, x: slot * wide, up };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [past, held, long]);
  const done = past.filter((m) => m <= value).length;
  // enough for three times in four, up to the next five minutes
  const sorted = [...past].sort((a, b) => a - b);
  const wise = sorted.length > 2 ? Math.ceil(sorted[Math.ceil(sorted.length * 0.75) - 1] / 5) * 5 : 0;

  const set = (m: number) => {
    const v = clamp(Math.round(m), 1, 60 * 24 * 60);
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const end = (m: number) => {
    const [h, min] = startAt!.split(":").map(Number);
    const t = h * 60 + min + m;
    return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}${t >= 1440 ? " next day" : ""}`;
  };
  const drag = (e: React.PointerEvent) => {
    const r = lane.current!.getBoundingClientRect();
    const k = (e.clientX - r.left) / r.width;
    set(Math.max(5, Math.round((clamp(k, 0, 1) * frozen.current) / 5) * 5));
  };

  // an offer that is taken is no longer there
  const keep = useKeepFocus<HTMLDivElement>((el) => el.querySelector("input"));
  return (
    <div ref={keep} role="group" aria-label={label} data-slot="moon-duration" data-disabled={disabled ? "" : undefined} className={cn("moon-duration", className)}>
      <div className="moon-duration-panel">
        <div className="moon-duration-top">
          <input
            type="text"
            aria-label={`${label}, how long`}
            aria-describedby={`${id}-says`}
            aria-invalid={lost || undefined}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            value={text ?? sayDuration(value)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              setText(e.target.value);
              const m = readDuration(e.target.value);
              if (m) set(m);
            }}
            onBlur={() => setText(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !lost) setText(null);
              if (e.key === "Escape" && text !== null) (e.stopPropagation(), setText(null));
              const by = { ArrowUp: 5, ArrowDown: -5 }[e.key];
              if (by) (e.preventDefault(), setText(null), set(Math.max(5, value + by)));
            }}
          />
          <p>
            <b>{label}</b>
            {startAt && <span>Done at {end(value)}</span>}
          </p>
        </div>
        <div className="moon-duration-lane" dir="ltr" data-held={held ? "" : undefined}>
          <div
            ref={lane}
            className="moon-duration-field"
            onPointerDown={(e) => {
              if (disabled || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setHeld(true);
              setText(null);
              drag(e);
            }}
            onPointerMove={(e) => held && drag(e)}
            onPointerUp={() => setHeld(false)}
            onPointerCancel={() => setHeld(false)}
          >
            <span className="moon-duration-in" style={{ width: at(value) }} aria-hidden />
            {dots.map((d) => (
              <i key={d.i} aria-hidden title={sayDuration(d.m)} data-done={d.m <= value ? "" : undefined} style={{ left: at(d.x), bottom: 4 + d.up * 14 }} />
            ))}
            <span className="moon-duration-line" style={{ left: at(value) }}>
              <input type="range" aria-label={`${label}, along the line`} aria-valuetext={sayDuration(value)} min={5} max={Math.round(frozen.current)} step={5} value={value} disabled={disabled} onChange={(e) => set(Number(e.target.value))} />
            </span>
          </div>
          <div className="moon-duration-marks" aria-hidden>
            {Array.from({ length: Math.floor(frozen.current / step) + 1 }, (_, i) => (
              <span key={i} style={{ left: at(i * step) }}>
                {i ? sayDuration(i * step).replace(" min", "′") : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="moon-duration-foot">
        <p id={`${id}-says`} role="status">
          {lost ? (
            "Try 45 min, 1h 30 or half an hour"
          ) : !past.length ? (
            "No other times to go by yet"
          ) : done === past.length ? (
            <>
              <Check aria-hidden /> <b>All {past.length}</b> of the last ones were done in that time
            </>
          ) : (
            <>
              <b>{done ? `${done} of the last ${past.length}` : `None of the last ${past.length}`}</b> {done > 1 ? "were" : "was"} done in that time
            </>
          )}
        </p>
        {!lost && wise > value && (
          <button type="button" className="moon-target" disabled={disabled} onClick={() => (setText(null), set(wise))}>
            Make it {sayDuration(wise)}
          </button>
        )}
      </div>
    </div>
  );
}
