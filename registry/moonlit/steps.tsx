"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./steps.css";

/*
 * Steps: one ink line through a short process.
 *
 * Adapted from Arc UI Stepper (MIT, uiarc.dev; licence at the foot of this file).
 *
 * A single hairline rule runs from the first step to the last, broken around
 * each marker. One ink line lies over it and fills to the current step on a
 * spring, from wherever it is, so going back drains it the same way. A step
 * the line has passed is inked in, and its tick is drawn. Every state is also
 * written out: "Completed", "Current", "Not started", and aria-current marks
 * the step in progress.
 */

export type Step = {
  /** Stable key. */
  id: string;
  label: ReactNode;
  /** A short line under the label. */
  description?: ReactNode;
};

export type StepsProps = Omit<ComponentProps<"div">, "children"> & {
  steps: Step[];
  /** Index of the step in progress. `steps.length` means every step is complete. */
  current: number;
  orientation?: "horizontal" | "vertical";
  /** Called with the index of a completed step when it is chosen. Without it, Steps is a read-only indicator. */
  onStepSelect?: (index: number) => void;
  /** Accessible name. */
  label?: string;
  /** Announced once every step is complete. */
  completeLabel?: string;
};

/** The line fills on a soft, unhurried spring; a hair of give is hidden inside the next marker's gap. */
const FILL = { type: "spring", visualDuration: 0.64, bounce: 0.08 } as const;
/** Gap around each marker where the rule breaks, beyond the marker's radius. */
const GAP = 5;

type Status = "complete" | "current" | "upcoming";
const STATUS_TEXT: Record<Status, string> = { complete: "Completed", current: "Current", upcoming: "Not started" };

type Geometry = { start: number; cross: number; length: number; centres: number[]; radius: number };

/**
 * Where someone is in a short process. One ink line fills to the current step
 * on a spring and completed steps get a drawn tick. Long labels wrap.
 */
export function Steps({
  steps,
  current,
  orientation = "horizontal",
  onStepSelect,
  label = "Progress",
  completeLabel = "All steps complete",
  className,
  ...props
}: StepsProps) {
  const reduced = useReducedMotion() ?? false;
  const count = steps.length;
  const active = Math.min(Math.max(Math.round(current), 0), count);
  const vertical = orientation === "vertical";
  const root = useRef<HTMLDivElement>(null);
  const markers = useRef<(HTMLSpanElement | null)[]>([]);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const fill = useMotionValue(0);
  const placed = useRef(false);

  const measure = useCallback(() => {
    const ms = markers.current.slice(0, count).filter(Boolean) as HTMLSpanElement[];
    if (ms.length < 2) return setGeo(null);
    // offsetLeft/Top are relative to the root (the only positioned ancestor) and ignore transforms on the page.
    const centre = (m: HTMLSpanElement) => (vertical ? m.offsetTop + m.offsetHeight / 2 : m.offsetLeft + m.offsetWidth / 2);
    const across = (m: HTMLSpanElement) => (vertical ? m.offsetLeft + m.offsetWidth / 2 : m.offsetTop + m.offsetHeight / 2);
    const first = centre(ms[0]!);
    const centres = ms.map((m) => Math.round(centre(m) - first));
    setGeo({ start: Math.round(first), cross: Math.round(across(ms[0]!)), length: centres[centres.length - 1]!, centres, radius: ms[0]!.offsetWidth / 2 });
  }, [count, vertical]);

  useLayoutEffect(() => {
    measure();
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  // The ink runs to the current marker. Nothing plays on first paint.
  const target = geo ? (active >= count ? 1 : (geo.centres[active] ?? 0) / geo.length) : 0;
  useEffect(() => {
    if (!geo) return;
    if (!placed.current || reduced) {
      placed.current = true;
      fill.jump(target);
      return;
    }
    const c = animate(fill, target, { ...FILL, velocity: fill.getVelocity() });
    return () => c.stop();
  }, [fill, geo, reduced, target]);

  // Polite announcement of the new position, never on first render.
  const [said, setSaid] = useState("");
  const announced = useRef(active);
  useEffect(() => {
    if (announced.current === active) return;
    announced.current = active;
    const step = steps[active];
    setSaid(step ? `Step ${active + 1} of ${count}: ${textOf(step.label)}` : completeLabel);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  // The rule breaks around each marker, so neither line ever runs under one.
  const hole = geo ? geo.radius + GAP : 0;
  const mask = geo
    ? `linear-gradient(${vertical ? "to bottom" : "to right"}, ${geo.centres
        .map((c, i) => {
          const a = Math.max(0, c - hole);
          const b = Math.min(geo.length, c + hole);
          const open = i === 0 ? "" : `black ${a}px, `;
          return `${open}transparent ${a}px, transparent ${b}px${i < geo.centres.length - 1 ? `, black ${b}px` : ""}`;
        })
        .join(", ")})`
    : undefined;

  const interactive = Boolean(onStepSelect);
  const Root = interactive ? "nav" : "div";

  return (
    <Root
      ref={root}
      aria-label={label}
      role={interactive ? undefined : "group"}
      data-slot="moon-steps"
      data-orientation={orientation}
      className={cn("moon-steps", className)}
      {...props}
    >
      {geo && (
        <span
          aria-hidden
          className="moon-steps-track"
          style={
            vertical
              ? { top: geo.start, left: geo.cross - 1, height: geo.length, maskImage: mask, WebkitMaskImage: mask }
              : { left: geo.start, top: geo.cross - 1, width: geo.length, maskImage: mask, WebkitMaskImage: mask }
          }
        >
          <span className="moon-steps-rule" />
          <motion.span className="moon-steps-ink" style={vertical ? { scaleY: fill } : { scaleX: fill }} />
        </span>
      )}
      <ol className="moon-steps-list" style={vertical ? undefined : { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {steps.map((step, i) => {
          const status: Status = i < active ? "complete" : i === active ? "current" : "upcoming";
          const clickable = interactive && status === "complete";
          const body = (
            <>
              <span ref={(n) => void (markers.current[i] = n)} className="moon-steps-marker" aria-hidden>
                <span className="moon-steps-halo" />
                <span className="moon-steps-disc" />
                <span className="moon-steps-number">{i + 1}</span>
                <svg className="moon-steps-tick" viewBox="0 0 16 16" fill="none">
                  <path d="M4.25 8.4 6.9 11l4.85-5.6" pathLength={1} />
                </svg>
              </span>
              <span className="moon-steps-text">
                <span className="moon-steps-label">{step.label}</span>
                <span className="sr-only">, {STATUS_TEXT[status]}</span>
                <span className="moon-steps-status" aria-hidden>
                  {(Object.keys(STATUS_TEXT) as Status[]).map((s) => (
                    <span key={s} data-on={s === status ? "" : undefined}>
                      {STATUS_TEXT[s]}
                    </span>
                  ))}
                </span>
                {step.description && <span className="moon-steps-description">{step.description}</span>}
              </span>
            </>
          );
          return (
            <li key={step.id} className="moon-steps-item" data-status={status}>
              {interactive ? (
                // Every step stays the same button, so focus survives when a chosen step becomes current.
                <button
                  type="button"
                  className="moon-steps-head"
                  data-clickable={clickable ? "" : undefined}
                  aria-current={status === "current" ? "step" : undefined}
                  aria-disabled={clickable ? undefined : true}
                  tabIndex={clickable || status === "current" ? undefined : -1}
                  onClick={clickable ? () => onStepSelect?.(i) : undefined}
                >
                  {body}
                </button>
              ) : (
                <div className="moon-steps-head" aria-current={status === "current" ? "step" : undefined}>
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </Root>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return "";
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
