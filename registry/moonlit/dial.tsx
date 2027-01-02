"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HandClock } from "./hand-clock";
import "./moonlit.css";
import "./dial.css";

/*
 * Dial: a knob you turn.
 *
 * It follows the hand from wherever it was taken hold of: nothing jumps to the
 * pointer. Let go while it is still moving and it runs on, slowing down, and
 * comes to rest on a step. The light on the cap stays where the light is; only
 * the mark goes round. From the keyboard it is an ordinary slider.
 *
 * The arc and the mark are set straight on the element while it turns, so a
 * page full of dials costs nothing to turn one of.
 */

const SWEEP = 270;
const START = -SWEEP / 2;
/** Turning this much slower each second once let go. */
const DRAG = 5.2;

export type DialProps = Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> & {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Called once it has come to rest, or on each key. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shift and an arrow, Page Up and Page Down. Ten steps unless you say. */
  largeStep?: number;
  /** Width in px. */
  size?: number;
  /** Visible label, under the dial. Without one, pass aria-label. */
  label?: React.ReactNode;
  /** What to print and to read out for a value, e.g. (v) => `${v}%`. */
  format?: (value: number) => string;
  disabled?: boolean;
  name?: string;
};

const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Dial({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  largeStep = step * 10,
  size = 88,
  label,
  format = String,
  disabled,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  ...props
}: DialProps) {
  const [inner, setInner] = useState(defaultValue ?? min);
  const value = valueProp ?? inner;
  const root = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  /** Where the mark is, which between steps is not quite the value. */
  const at = useRef(value);
  const latest = useRef(value);
  const frame = useRef(0);
  const held = useRef(false);
  const labelId = useId();
  latest.current = value;

  const snap = useCallback((v: number) => Number((min + Math.round((Math.min(max, Math.max(min, v)) - min) / step) * step).toFixed(6)), [min, max, step]);
  const paint = useCallback((v: number) => {
    at.current = v;
    const k = max > min ? (v - min) / (max - min) : 0;
    root.current?.style.setProperty("--moon-dial-turn", `${(START + k * SWEEP).toFixed(2)}deg`);
    root.current?.style.setProperty("--moon-dial-part", k.toFixed(4));
  }, [min, max]);
  const set = useCallback((v: number) => {
    const next = snap(v);
    if (next === latest.current) return;
    latest.current = next;
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  }, [onValueChange, snap, valueProp]);

  /** Eases the mark onto the value it stands for. */
  const settle = useCallback((to: number, done?: () => void) => {
    cancelAnimationFrame(frame.current);
    if (calm()) {
      paint(to);
      return done?.();
    }
    let v = 0, last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000);
      last = t;
      const off = to - at.current;
      v += (off * 260 - v * 27) * dt;
      paint(at.current + v * dt);
      if (Math.abs(off) < (max - min) * 0.0006 && Math.abs(v) < (max - min) * 0.01) {
        paint(to);
        done?.();
      } else frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [max, min, paint]);

  // a value set from outside, or by a key, turns the mark to it
  useEffect(() => {
    if (held.current) return;
    settle(value);
    return () => cancelAnimationFrame(frame.current);
  }, [value, settle]);

  const hold = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button) return;
    const k = e.currentTarget;
    k.setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame.current);
    held.current = true;
    root.current?.setAttribute("data-held", "");
    const r = k.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const angle = (x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    const span = max - min;
    let before = angle(e.clientX, e.clientY);
    const clock = new HandClock(e);
    /** Value per second, as it was turning just now. */
    let speed = 0;
    // how far it has been turned, which past either end is further than it can go
    let turned = at.current;
    const move = (m: PointerEvent) => {
      if (!m.buttons) return end(m);
      const now = angle(m.clientX, m.clientY);
      let by = now - before;
      if (by > 180) by -= 360;
      if (by < -180) by += 360;
      before = now;
      // over the very middle an inch is half a turn: ignore it
      if (Math.hypot(m.clientX - cx, m.clientY - cy) < 5) return;
      const took = clock.since(m);
      const step = (by / SWEEP) * span;
      speed += (step / Math.max(0.004, took / 1000) - speed) * clock.weight(0.4);
      turned = Math.min(max + span * 0.12, Math.max(min - span * 0.12, turned + step));
      paint(Math.min(max, Math.max(min, turned)));
      set(turned);
    };
    const end = (m: PointerEvent) => {
      k.removeEventListener("pointermove", move);
      k.removeEventListener("pointerup", end);
      k.removeEventListener("pointercancel", end);
      if (k.hasPointerCapture(e.pointerId)) k.releasePointerCapture(e.pointerId);
      root.current?.removeAttribute("data-held");
      const rest = () => {
        held.current = false;
        const to = latest.current;
        settle(to, () => onValueCommit?.(to));
      };
      // still turning as it was let go: it runs on, and slows
      if (m.type !== "pointerup" || calm() || clock.since(m) > 60 || Math.abs(speed) < span * 0.35) return rest();
      let v = Math.max(-span * 4, Math.min(span * 4, speed)), last = performance.now();
      const run = (t: number) => {
        const dt = Math.min(0.032, (t - last) / 1000);
        last = t;
        v *= Math.exp(-DRAG * dt);
        const next = Math.min(max, Math.max(min, at.current + v * dt));
        const stopped = next === min || next === max;
        paint(next);
        set(next);
        if (stopped || Math.abs(v) < span * 0.06) rest();
        else frame.current = requestAnimationFrame(run);
      };
      frame.current = requestAnimationFrame(run);
    };
    k.addEventListener("pointermove", move);
    k.addEventListener("pointerup", end);
    k.addEventListener("pointercancel", end);
  };

  const first = max > min ? (value - min) / (max - min) : 0;
  return (
    <div
      ref={root}
      data-slot="moon-dial"
      data-disabled={disabled ? "" : undefined}
      className={cn("moon-dial", className)}
      style={{ "--moon-dial-size": `${size}px`, "--moon-dial-turn": `${START + first * SWEEP}deg`, "--moon-dial-part": first } as React.CSSProperties}
      {...props}
    >
      <div
        ref={knob}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy ?? (label && !ariaLabel ? labelId : undefined)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        aria-disabled={disabled || undefined}
        data-slot="moon-dial-knob"
        className="moon-dial-knob"
        onPointerDown={hold}
        onKeyDown={(e) => {
          if (disabled) return;
          const big = e.shiftKey ? largeStep : step;
          const to = {
            ArrowRight: value + big, ArrowUp: value + big, ArrowLeft: value - big, ArrowDown: value - big,
            PageUp: value + largeStep, PageDown: value - largeStep, Home: min, End: max,
          }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          held.current = false;
          set(to);
          // also when nothing changed: a key at either end must not leave the mark halfway there
          settle(snap(to));
          onValueCommit?.(snap(to));
        }}
      >
        <svg aria-hidden viewBox="0 0 100 100" className="moon-dial-arc">
          <path className="moon-dial-groove" d="M17.47 82.53A46 46 0 1 1 82.53 82.53" pathLength={1} />
          <path className="moon-dial-fill" d="M17.47 82.53A46 46 0 1 1 82.53 82.53" pathLength={1} />
        </svg>
        <span aria-hidden className="moon-dial-cap" />
        <span aria-hidden className="moon-dial-hand"><i /></span>
        <output aria-hidden data-slot="moon-dial-value" className="moon-dial-value">{format(value)}</output>
      </div>
      {label && <span id={labelId} data-slot="moon-dial-label" className="moon-dial-label">{label}</span>}
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}
