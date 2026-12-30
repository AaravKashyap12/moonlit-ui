"use client";

import { ArrowRight, Check, Loader2, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./swipe-confirm.css";

/*
 * Swipe to confirm: a door with the small print behind it.
 *
 * Every slider of this kind asks for the gesture and says nothing about what it does. Here the track is a door.
 * Slide it and what you are agreeing to is uncovered, a fact at a time: who it goes to, what it leaves you, whether
 * it can be taken back. You can't reach the end without passing them.
 *
 * The door has weight: it follows the hand, but it won't be flicked. Nothing happens on arrival. It happens when
 * you let go there, and it says so; slide back and it hasn't.
 */

/** The least time the whole way can take, in ms: long enough for the facts to be seen. */
const LEAST = 620;

export type SwipeFact = { label: string; value: React.ReactNode; warn?: boolean };
export type SwipeConfirmProps = {
  /** On the door: "Slide to pay £1,250". */
  children: React.ReactNode;
  /** What is behind it, in the order it is uncovered. Three at most. */
  facts: SwipeFact[];
  /** Runs once it is let go at the end. Return a promise and it waits; if that fails, the door closes again. */
  onConfirm: () => void | Promise<unknown>;
  /** At the end, before letting go. */
  letGo?: string;
  /** Once done. */
  done?: string;
  /** If it fails. */
  failed?: string;
  /** For what can't be got back. */
  tone?: "normal" | "danger";
  /** Offer to start again once done. */
  onReset?: () => void;
  disabled?: boolean;
  className?: string;
};

type State = "closed" | "open" | "working" | "done" | "failed";

export function SwipeConfirm({ children, facts, onConfirm, letGo = "Let go to do it", done = "Done", failed = "That didn’t work. Nothing was changed", tone = "normal", onReset, disabled, className }: SwipeConfirmProps) {
  const [state, setState] = useState<State>("closed");
  /** How many facts have been uncovered: read out, and the steps for a keyboard. */
  const [seen, setSeen] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const at = useRef(0);
  const want = useRef(0);
  const frame = useRef(0);
  const hand = useRef<{ id: number; x: number; from: number; far: number } | null>(null);
  const about = useId();
  const list = facts.slice(0, 3);
  const n = list.length;

  const put = useCallback(
    (v: number) => {
      at.current = v;
      root.current?.style.setProperty("--at", v.toFixed(4));
      // a fact counts as seen once most of it is out
      setSeen(Math.min(n, Math.floor(v * n + 0.22)));
      setState((s) => (s === "closed" && v > 0.995 ? "open" : s === "open" && v < 0.985 ? "closed" : s));
    },
    [n],
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Moves the door toward where it is wanted: never faster than it can be read, and slower when it closes itself. */
  const run = (how: "hand" | "close" | "step") => {
    cancelAnimationFrame(frame.current);
    if (how !== "hand" && matchMedia("(prefers-reduced-motion: reduce)").matches) return put(want.current);
    let was = performance.now();
    const tick = (now: number) => {
      // a hand can't rush it, even if frames were dropped; left to itself it keeps to the clock, however slow the machine
      const dt = Math.min(how === "hand" ? 120 : 400, now - was);
      was = now;
      const gap = want.current - at.current;
      const ease = gap * (1 - Math.exp(-dt / (how === "hand" ? 38 : 120)));
      const cap = dt / (how === "close" ? 420 : LEAST);
      put(Math.abs(gap) < 0.0015 ? want.current : at.current + Math.max(-cap * 1.6, Math.min(cap, ease)));
      // all the way: a hair short of shut is not shut
      if (hand.current || want.current !== at.current) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  const close = () => {
    want.current = 0;
    run("close");
  };
  const go = async () => {
    want.current = 1;
    put(1);
    cancelAnimationFrame(frame.current);
    setState("working");
    try {
      await onConfirm();
      setState("done");
    } catch {
      setState("failed");
      close();
    }
  };

  const busy = state === "working" || state === "done";
  const rtl = () => (root.current ? getComputedStyle(root.current).direction === "rtl" : false);
  const room = () => (root.current?.clientWidth ?? 1) - (knob.current?.offsetWidth ?? 0) - 10;

  return (
    <div className={cn("moon-swipe", className)} data-slot="moon-swipe" data-state={state} data-tone={tone} data-disabled={disabled ? "" : undefined}>
      <div ref={root} className="moon-swipe-track">
        <dl className="moon-swipe-facts" style={{ "--n": n } as React.CSSProperties}>
          {list.map((f, i) => (
            <div key={f.label} data-seen={seen > i || busy ? "" : undefined} data-warn={f.warn ? "" : undefined}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="moon-swipe-door">
          <div
            ref={knob}
            role="slider"
            tabIndex={disabled || busy ? -1 : 0}
            aria-label={typeof children === "string" ? children : undefined}
            aria-labelledby={typeof children === "string" ? undefined : `${about}-door`}
            aria-describedby={about}
            aria-disabled={disabled || busy || undefined}
            aria-valuemin={0}
            aria-valuemax={n}
            aria-valuenow={seen}
            aria-valuetext={state === "open" ? letGo : seen ? `${list[seen - 1].label}: ${typeof list[seen - 1].value === "string" ? list[seen - 1].value : ""}` : "Closed"}
            className="moon-swipe-knob"
            onPointerDown={(e) => {
              if (e.button !== 0 || disabled || busy) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              hand.current = { id: e.pointerId, x: e.clientX, from: at.current, far: 0 };
              want.current = at.current;
              if (state === "failed") setState("closed");
              root.current?.toggleAttribute("data-held", true);
              run("hand");
            }}
            onPointerMove={(e) => {
              const h = hand.current;
              if (!h || h.id !== e.pointerId) return;
              const by = (e.clientX - h.x) * (rtl() ? -1 : 1);
              h.far = Math.max(h.far, Math.abs(by));
              want.current = Math.min(1, Math.max(0, h.from + by / room()));
            }}
            onPointerUp={(e) => {
              const h = hand.current;
              if (!h || h.id !== e.pointerId) return;
              hand.current = null;
              root.current?.toggleAttribute("data-held", false);
              if (at.current > 0.985 && want.current > 0.985) return void go();
              if (h.far < 4) {
                // only pressed: it gives a little, to show which way it goes
                want.current = 0.11;
                run("step");
                return void window.setTimeout(() => !hand.current && at.current < 0.3 && close(), 260);
              }
              close();
            }}
            onPointerCancel={() => {
              hand.current = null;
              root.current?.toggleAttribute("data-held", false);
              close();
            }}
            onKeyDown={(e) => {
              if (disabled || busy) return;
              const on = rtl() ? "ArrowLeft" : "ArrowRight";
              const off = rtl() ? "ArrowRight" : "ArrowLeft";
              const enter = e.key === "Enter" || e.key === " ";
              if (enter && state === "open") return e.preventDefault(), void (e.repeat || go());
              const steps = Math.round(want.current * n);
              const next = e.key === on || e.key === "ArrowUp" || enter ? steps + 1 : e.key === off || e.key === "ArrowDown" ? steps - 1 : e.key === "Escape" || e.key === "Home" ? 0 : null;
              if (next === null || e.repeat) return;
              e.preventDefault();
              if (state === "failed") setState("closed");
              want.current = Math.min(n, Math.max(0, next)) / n;
              run(next ? "step" : "close");
            }}
            onBlur={() => !hand.current && !busy && want.current > 0 && close()}
          >
            {state === "working" ? <Loader2 aria-hidden className="moon-swipe-turn" /> : state === "done" ? <Check aria-hidden strokeWidth={2.6} /> : <ArrowRight aria-hidden />}
          </div>
          <span id={`${about}-door`} className="moon-swipe-words">
            {children}
          </span>
        </div>
      </div>
      <p className="moon-swipe-note">
        <span id={about} aria-live="polite">
          {state === "open" ? letGo : state === "working" ? "One moment" : state === "done" ? done : state === "failed" ? failed : seen ? `${seen} of ${n}` : "Slide to see what it does"}
        </span>
        {state === "done" && onReset && (
          <button
            type="button"
            onClick={() => {
              setState("closed");
              close();
              onReset();
            }}
          >
            <RotateCcw aria-hidden /> Again
          </button>
        )}
      </p>
    </div>
  );
}
