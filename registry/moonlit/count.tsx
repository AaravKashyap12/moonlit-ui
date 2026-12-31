"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./block.css";

/*
 * What the blocks about your own records share: one number that counts to where it is going, so that it can be
 * watched, and the plain sentence beside it. Under a hand the number is simply there.
 */

export type CountProps = { to: number; /** How long it takes. 0 is at once. */ ms?: number; delay?: number; format?: (n: number) => string };

/** A number on its way to another. It can be sent somewhere else before it arrives. */
export function Count({ to, ms = 620, delay = 0, format = (n) => String(Math.round(n)) }: CountProps) {
  const reduced = useReducedMotion();
  const el = useRef<HTMLSpanElement>(null);
  const at = useRef(to);
  const say = useRef(format);
  say.current = format;
  const time = reduced ? 0 : ms;
  useLayoutEffect(() => {
    const from = at.current;
    const show = (n: number) => {
      at.current = n;
      if (el.current) el.current.textContent = say.current(n);
    };
    if (!time || from === to) return show(to);
    let frame = 0;
    const began = performance.now() + delay;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / time));
      show(t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, time, delay]);
  return <span ref={el}>{format(to)}</span>;
}

export type ToldProps = CountProps & {
  /** All of it in words, for anybody listening. */
  said: string;
  /** The sentence beside the number. */
  children: React.ReactNode;
  /** The one button. */
  action?: React.ReactNode;
  className?: string;
};

/** One honest number, what it is, and one thing to press. */
export function Told({ said, children, action, className, ...count }: ToldProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2.5", className)}>
      <div className="flex min-w-0 flex-1 basis-[210px] flex-wrap items-center gap-x-3 gap-y-0.5" role="status" aria-label={said}>
        <span aria-hidden className="max-w-full shrink-0 text-[38px]/[42px] font-[580] tracking-[-0.045em] tabular-nums">
          <Count {...count} />
        </span>
        <span aria-hidden className="min-w-0 flex-1 basis-[132px] text-[12.5px]/[17px] text-pretty text-muted-foreground">
          {children}
        </span>
      </div>
      {action}
    </div>
  );
}

/**
 * A finger can’t hover. What it touched stays said when it is lifted, to be read, and goes at the next press
 * anywhere, or when the finger was only on its way down the page.
 */
export function useUntilPressed(said: boolean, gone: () => void) {
  const then = useRef(gone);
  then.current = gone;
  useEffect(() => {
    if (!said) return;
    const go = (e: PointerEvent) => e.pointerType !== "mouse" && then.current();
    document.addEventListener("pointerdown", go, true);
    document.addEventListener("pointercancel", go, true);
    return () => {
      document.removeEventListener("pointerdown", go, true);
      document.removeEventListener("pointercancel", go, true);
    };
  }, [said]);
}

/** Numbers that go from where they are to where they are wanted, and tell you each time they have moved. */
export function useGlide(to: number[], draw: (now: number[]) => void, ms = 900, stagger = 0) {
  const reduced = useReducedMotion();
  const now = useRef(to);
  const paint = useRef(draw);
  paint.current = draw;
  const key = to.join();
  const time = reduced ? 0 : ms;
  useLayoutEffect(() => {
    const from = to.map((v, i) => now.current[i] ?? v);
    const go = (values: number[]) => {
      now.current = values;
      paint.current(values);
    };
    if (!time || from.every((v, i) => v === to[i])) return go(to);
    let frame = 0;
    const began = performance.now();
    const all = time + stagger;
    const step = (t: number) => {
      const past = t - began;
      go(
        to.map((v, i) => {
          const p = Math.min(1, Math.max(0, (past - (stagger * i) / Math.max(1, to.length - 1)) / time));
          return from[i] + (v - from[i]) * (1 - (1 - p) ** 4);
        }),
      );
      if (past < all) frame = requestAnimationFrame(step);
      else go(to);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // the numbers themselves say when there is somewhere new to go
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, time, stagger]);
  return now;
}
