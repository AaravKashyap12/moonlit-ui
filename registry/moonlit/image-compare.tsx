"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./image-compare.css";

/*
 * Image comparison, split by a hairline.
 *
 * Adapted from Arc UI image-compare (MIT, uiarc.dev; licence at the foot of this file): the committed position
 * plus a catch-up offset, rubber-banding past the edges, the touch intent
 * check, and captions that fade as the divider reaches them. Restyled for
 * Proof, horizontal only, and the reveal is transform-only: the before layer
 * sits in a window that slides left while its picture counter-slides right,
 * so nothing repaints a clip on every frame.
 *
 * While the pointer is down the line is the pointer: 1:1, no easing. A press
 * on the picture glides the line there and then tracks. Letting go settles
 * on a spring seeded with the drag's speed. Keys snap on a short spring; a
 * double-click on the handle springs it home to 50%.
 */

/** Pointer-driven settles: a press gliding to the finger, a release past an edge. ~450 ms, no overshoot. */
const MOVE = { type: "spring" as const, stiffness: 300, damping: 34.7, restDelta: 0.01, restSpeed: 0.05 };
/** Keys are frequent, so they barely move: ~150 ms, critically damped. */
const KEY = { type: "spring" as const, stiffness: 1500, damping: 78, restDelta: 0.01, restSpeed: 0.05 };
/** Home on double-click: nobody is holding it, so it drifts back at its own pace. */
const HOME = { type: "spring" as const, stiffness: 130, damping: 22.8, restDelta: 0.01, restSpeed: 0.05 };
/** Handle press and release: quick down, soft up. */
const PRESS = { duration: 0.12, ease: [0.23, 1, 0.32, 1] as const };
const RELEASE = { type: "spring" as const, visualDuration: 0.36, bounce: 0.12 };

/** Rubber-band travel past an edge (px), how close the handle may come to the frame's side, and how far it gives there. */
const STRETCH = 10, MARGIN = 30, GIVE = 10, BUMP_PX = 90, INSET = 12;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Resistance past a limit: gives less and less, never more than `limit` px. */
const rubber = (d: number, limit = STRETCH) => Math.sign(d) * (1 - 1 / ((Math.abs(d) * 0.55) / limit + 1)) * limit;
/** The handle keeps pace with the line in the middle and eases in near an edge, so it is never cut off. */
const give = (d: number) => GIVE * (1 - 1 / (d / GIVE + 1));
const soften = (at: number, size: number) => (at < MARGIN ? MARGIN - give(MARGIN - at) : at > size - MARGIN ? size - MARGIN + give(at - size + MARGIN) : at);
/** A caption fades over the last 28 px before the line reaches it. */
const fade = (room: number) => clamp(room / 28, 0, 1);
/** …and once its side shows less than 12% of the picture, gone by 4%. */
const SHARE_FADE = 12, SHARE_GONE = 4;
const fadeShare = (share: number) => clamp((share - SHARE_GONE) / (SHARE_FADE - SHARE_GONE), 0, 1);
/** As a caption fades it gives way toward its own edge, at most this far (px). */
const YIELD = 4;

type Drag = { pointer: number; grab: number; press: boolean; started: boolean; x: number; y: number; raw: number };
type Metrics = { w: number; bw: number; aw: number };

export type ImageCompareProps = {
  /** The original, on the left. Give an <img> its own alt text; it is sized to cover the frame. */
  before: ReactNode;
  /** The result, on the right. Must have the same geometry as `before`. */
  after: ReactNode;
  /** Divider position, in percent from the left. */
  position?: number;
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  /** Corner captions. They fade as the line passes them. `false` hides them. */
  labels?: [string, string] | false;
  /** Accessible name of the divider. */
  label?: string;
  /** Frame proportions, as a CSS aspect-ratio. Default 3 / 2. */
  aspectRatio?: string;
  className?: string;
};

/**
 * Before and after, split by a draggable hairline. Drag anywhere; the line
 * tracks 1:1 and rubber-bands at the edges. Arrow keys step 1% (Shift 10%),
 * Home and End go to either side, and a double-click on the handle springs
 * it back to the middle. On touch, a vertical swipe still scrolls the page.
 */
export function ImageCompare({
  before,
  after,
  position,
  defaultPosition = 50,
  onPositionChange,
  labels = ["Before", "After"],
  label = "Before and after divider",
  aspectRatio = "3 / 2",
  className,
}: ImageCompareProps) {
  const reduce = useReducedMotion();
  const [internal, setInternal] = useState(defaultPosition);
  const current = clamp(position ?? internal, 0, 100);
  const rootRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const beforeChip = useRef<HTMLSpanElement>(null);
  const afterChip = useRef<HTMLSpanElement>(null);
  const latest = useRef(current);
  const goal = useRef(current);
  const via = useRef<"key" | "home" | "move">("move");
  const drag = useRef<Drag | null>(null);
  const pressedHandle = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [quiet, setQuiet] = useState(false);

  // The divider is a committed position plus a catch-up offset: a press springs the offset to zero while
  // the pointer moves the position 1:1, so the line glides to the finger and never trails it.
  const pos = useMotionValue(current);
  const lag = useMotionValue(0);
  const metrics = useMotionValue<Metrics>({ w: 0, bw: 0, aw: 0 });
  const shown = useTransform(() => pos.get() + lag.get());
  const windowX = useTransform(() => `${clamp(shown.get(), 0, 100) - 100}%`);
  const pictureX = useTransform(() => `${100 - clamp(shown.get(), 0, 100)}%`);
  const lineX = useTransform(() => `${shown.get()}%`);
  const handleX = useTransform(() => {
    const m = metrics.get();
    if (!m.w) return 0;
    const x = (shown.get() / 100) * m.w;
    return soften(x, m.w) - x;
  });
  // Each caption belongs to the part of the picture it names: as that part closes, the caption fades
  // and gives way up to 4 px toward its own edge. Decorative only; the slider's value text says the same.
  const beforeOpacity = useTransform(() => {
    const m = metrics.get();
    const share = clamp(shown.get(), 0, 100);
    return Math.min(m.w ? fade((share / 100) * m.w - (INSET + m.bw + 8)) : 1, fadeShare(share));
  });
  const afterOpacity = useTransform(() => {
    const m = metrics.get();
    const share = clamp(shown.get(), 0, 100);
    return Math.min(m.w ? fade(m.w - INSET - m.aw - 8 - (share / 100) * m.w) : 1, fadeShare(100 - share));
  });
  const beforeYield = useTransform(() => (reduce ? 0 : -YIELD * (1 - beforeOpacity.get())));
  const afterYield = useTransform(() => (reduce ? 0 : YIELD * (1 - afterOpacity.get())));
  const grip = useMotionValue(1);
  const spread = useMotionValue(0);
  const spreadLeft = useTransform(spread, (s) => -s);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const measure = () => metrics.set({ w: root.clientWidth, bw: beforeChip.current?.offsetWidth ?? 0, aw: afterChip.current?.offsetWidth ?? 0 });
    const ro = new ResizeObserver(measure);
    [root, beforeChip.current, afterChip.current].forEach((n) => n && ro.observe(n));
    measure();
    return () => ro.disconnect();
  }, [metrics]);

  // Positions that arrive from outside a drag (props, keys, a double-click, a tap) spring the line there.
  useLayoutEffect(() => {
    latest.current = current;
    if (drag.current?.started || goal.current === current) return;
    goal.current = current;
    const from = pos.get() + lag.get();
    lag.jump(0);
    pos.jump(from);
    if (reduce) pos.jump(current);
    else animate(pos, current, via.current === "key" ? KEY : via.current === "home" ? HOME : MOVE);
    via.current = "move";
  });

  function commit(next: number, live = false) {
    if (live && Math.round(next) === Math.round(latest.current)) return;
    const value = Number(next.toFixed(2));
    if (value === latest.current) return;
    latest.current = value;
    if (position === undefined) setInternal(value);
    onPositionChange?.(value);
  }

  const width = () => rootRef.current?.getBoundingClientRect().width || 1;
  const percentAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = rootRef.current!.getBoundingClientRect();
    return ((e.clientX - r.left) / (r.width || 1)) * 100;
  };
  /** Focus that follows a pointer keeps the handle quiet: no ring until a key is pressed. */
  function focusQuietly() {
    const node = handleRef.current;
    if (!node || document.activeElement === node) return;
    setQuiet(true);
    node.focus({ preventScroll: true });
  }
  function pressGrip(down: boolean) {
    if (reduce) return;
    animate(grip, down ? 0.94 : 1, down ? PRESS : RELEASE);
    animate(spread, down ? 2 : 0, down ? PRESS : RELEASE);
  }

  function start(state: Drag, at: number) {
    const from = pos.get() + lag.get();
    state.started = true;
    state.grab = state.press ? 0 : at - from;
    lag.jump(0);
    pos.jump(from);
    setDragging(true);
    focusQuietly();
    follow(state, at, true);
  }
  /** Puts the line under the pointer, with resistance past the edges; commits once per whole percent. */
  function follow(state: Drag, at: number, first = false) {
    const raw = at - state.grab;
    const size = width();
    const edge = clamp(raw, 0, 100);
    const placed = reduce ? edge : edge + (rubber(((raw - edge) / 100) * size) / size) * 100;
    state.raw = raw;
    if (first && state.press && !reduce) {
      const from = pos.get();
      pos.jump(placed);
      lag.jump(from - placed);
      animate(lag, 0, MOVE);
    } else pos.set(placed);
    commit(edge, true);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || !rootRef.current) return;
    const onHandle = !!(e.target as HTMLElement).closest("[data-handle]");
    pressedHandle.current = onHandle;
    e.currentTarget.setPointerCapture(e.pointerId);
    const state: Drag = { pointer: e.pointerId, grab: 0, press: !onHandle, started: false, x: e.clientX, y: e.clientY, raw: 0 };
    drag.current = state;
    // Feedback starts on pointerdown: the grip gives at once, wherever the press began.
    // A pointer never shows the focus ring; the next key press does.
    pressGrip(true);
    setQuiet(true);
    // A finger on the picture might be scrolling the page, so it waits for a sideways drag; a mouse or the handle answers at once.
    if (e.pointerType !== "touch" || onHandle) start(state, percentAt(e));
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== e.pointerId) return;
    if (!state.started) {
      const along = Math.abs(e.clientX - state.x);
      const across = Math.abs(e.clientY - state.y);
      if (along < 6 && across < 6) return;
      if (across > along) {
        drag.current = null;
        pressGrip(false);
        return;
      }
      start(state, percentAt(e));
      return;
    }
    follow(state, percentAt(e));
  }
  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== e.pointerId) return;
    drag.current = null;
    pressGrip(false);
    // A tap on the picture moves the line there.
    if (!state.started) {
      if (e.type === "pointerup") {
        focusQuietly();
        commit(clamp(percentAt(e), 0, 100));
      }
      return;
    }
    // The line stays where it was let go. Past an edge, or still catching up to a press, it springs on with the speed it had.
    const from = pos.get() + lag.get();
    const velocity = lag.getVelocity() + (from > 100 || from < 0 ? pos.getVelocity() : 0);
    const target = clamp(lag.get() !== 0 ? state.raw : from, 0, 100);
    lag.jump(0);
    pos.jump(from);
    goal.current = Number(target.toFixed(2));
    if (from !== target) {
      if (reduce) pos.jump(target);
      else animate(pos, target, { ...MOVE, velocity });
    }
    commit(target);
    setDragging(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 1;
    const toward: Record<string, number> = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageDown: -10, PageUp: 10 };
    let next: number;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    else if (e.key in toward) next = Math.round(latest.current) + toward[e.key]!;
    else return;
    e.preventDefault();
    setQuiet(false);
    const clamped = clamp(next, 0, 100);
    if (clamped === latest.current) {
      // At a limit: a small knock against the edge says there is no further.
      if (!reduce && next !== clamped) animate(pos, goal.current, { ...KEY, velocity: ((Math.sign(next - clamped) * BUMP_PX) / width()) * 100 });
      return;
    }
    via.current = "key";
    commit(clamped);
  }

  const beforeShare = Math.round(current);
  return (
    <div
      ref={rootRef}
      data-slot="moon-image-compare"
      data-dragging={dragging || undefined}
      className={cn("moon-compare-root relative isolate block w-full overflow-clip rounded-[12px] bg-muted select-none", className)}
      style={{ aspectRatio }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onMouseDown={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      // Pointer capture sends the double-click to the frame, so it checks where the presses began.
      onDoubleClick={() => {
        if (pressedHandle.current && latest.current !== 50) {
          via.current = "home";
          commit(50);
        }
      }}
    >
      <div data-slot="moon-image-compare-after" className="moon-compare-layer absolute inset-0">
        {after}
      </div>
      <motion.div className="absolute inset-0 overflow-hidden" style={{ x: windowX }}>
        <motion.div data-slot="moon-image-compare-before" className="moon-compare-layer absolute inset-0" style={{ x: pictureX }}>
          {before}
        </motion.div>
      </motion.div>

      {/* witness marks: where 50% is, top and bottom, while the line is in hand */}
      <span aria-hidden className="moon-compare-witness top-0" />
      <span aria-hidden className="moon-compare-witness bottom-0" />

      {labels && (
        <>
          <motion.span ref={beforeChip} aria-hidden className="moon-compare-chip left-3" style={{ opacity: beforeOpacity, x: beforeYield }}>
            {labels[0]}
          </motion.span>
          <motion.span ref={afterChip} aria-hidden className="moon-compare-chip right-3" style={{ opacity: afterOpacity, x: afterYield }}>
            {labels[1]}
          </motion.span>
        </>
      )}

      {/* the divider: a frame-sized layer moved by a percentage of itself; its left edge is the line */}
      <motion.div className="pointer-events-none absolute inset-0 z-[2]" style={{ x: lineX }}>
        <span aria-hidden className="moon-compare-line" />
        <motion.span className="absolute top-1/2 left-0" style={{ x: handleX }}>
          <motion.div
            ref={handleRef}
            data-handle=""
            data-quiet={quiet || undefined}
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={beforeShare}
            aria-valuetext={`${beforeShare}% before, ${100 - beforeShare}% after`}
            onKeyDown={onKeyDown}
            onBlur={() => setQuiet(false)}
            className="moon-compare-handle"
            style={{ scale: grip }}
          >
            <motion.svg viewBox="0 0 6 10" className="h-2.5 w-1.5" style={{ x: spreadLeft }} aria-hidden>
              <path d="M4.5 1.5 1.5 5l3 3.5" />
            </motion.svg>
            <motion.svg viewBox="0 0 6 10" className="h-2.5 w-1.5" style={{ x: spread }} aria-hidden>
              <path d="M1.5 1.5 4.5 5l-3 3.5" />
            </motion.svg>
          </motion.div>
        </motion.span>
      </motion.div>
    </div>
  );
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
