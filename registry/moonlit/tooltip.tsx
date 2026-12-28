"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { Toolbar } from "@base-ui/react/toolbar";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { AnimationPlaybackControls } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tooltip.css";

/*
 * Tooltip: a slip that unfolds from the edge nearest its trigger.
 *
 * Adapted from Arc UI Tooltip (MIT, uiarc.dev; licence at the foot of this file), rebuilt on Base UI Tooltip.
 *
 * It grows out of the side that faces the trigger (Base UI's --transform-origin),
 * folding open a few pixels rather than popping. Inside a TooltipToolbar there is
 * one tooltip for every button: after the first has opened, moving to a
 * neighbour opens nothing new. The same slip glides to it on a soft spring,
 * its surface stretches to the new width, and the label crossfades, so the eye
 * never has to find it again. Driven from the keyboard it moves at once.
 */

export type TooltipSide = "top" | "bottom" | "left" | "right";

/** First tooltip waits about half a second for intent; for 400 ms after one closes, the next opens at once. */
export function TooltipProvider({ delay = 500, closeDelay = 0, timeout = 400, ...props }: ComponentProps<typeof BaseTooltip.Provider>) {
  return <BaseTooltip.Provider delay={delay} closeDelay={closeDelay} timeout={timeout} {...props} />;
}

/** Keyboard shortcut keycaps, printed into the slip. */
export function TooltipKeys({ keys, className }: { keys: string[]; className?: string }) {
  return (
    <span data-slot="moon-tooltip-keys" className={cn("moon-tooltip-keys", className)}>
      {keys.map((k, i) => (
        <kbd key={`${k}-${i}`} className="moon-tooltip-keycap">
          {k}
        </kbd>
      ))}
    </span>
  );
}

function Line({ label, keys }: { label: ReactNode; keys?: string[] }) {
  return (
    <span className="moon-tooltip-line">
      <span>{label}</span>
      {keys && keys.length > 0 && <TooltipKeys keys={keys} />}
    </span>
  );
}

/** Last input, so a keyboard move snaps while a pointer move glides. */
let lastInput: "keyboard" | "pointer" = "pointer";
if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => (lastInput = "keyboard"), true);
  window.addEventListener("pointerdown", () => (lastInput = "pointer"), true);
  window.addEventListener("pointermove", (e) => e.pointerType === "mouse" && (lastInput = "pointer"), true);
}

/** The glide between triggers: on-screen movement, no bounce, the length of --moon-tempo-open. The label arrives with the slip. */
const GLIDE = { type: "spring", visualDuration: 0.34, bounce: 0 } as const;
/** The surface reaches its new width ahead of the glide, so an arriving label is never cut by the slip's edge. */
const STRETCH = { type: "spring", visualDuration: 0.2, bounce: 0 } as const;
/** --moon-tempo-close on --moon-ease-quiet. */
const SWAP_OUT = { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } as const;

/** The label's exit follows the input of the move that removed it: AnimatePresence's custom reaches leaving children. */
const SWAP_EXIT = {
  exit: (snap: boolean) =>
    snap
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: SWAP_OUT },
};

type SlipProps = {
  side: TooltipSide;
  sideOffset?: number;
  className?: string;
  /** A key for the content: when it changes while open, the slip glides and the label crossfades. */
  contentKey?: string;
  /** -1, 0 or 1: which way the new content arrives from. */
  direction?: number;
  children: ReactNode;
};

/** Portal, positioner and the slip itself. Glides between anchors when the content key changes while open. */
function Slip({ side, sideOffset = 8, className, contentKey = "only", direction = 0, children }: SlipProps) {
  const reduced = useReducedMotion() ?? false;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const [positioner, setPositioner] = useState<HTMLDivElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const surface = useRef<HTMLSpanElement | null>(null);
  const flights = useRef<AnimationPlaybackControls[]>([]);
  const last = useRef<DOMRect | null>(null);
  const lastSize = useRef<{ w: number; h: number } | null>(null);
  // Only a move to a new trigger glides; Base UI placing the slip for the first time does not.
  const armed = useRef(0);
  const prevKey = useRef(contentKey);
  useLayoutEffect(() => {
    if (prevKey.current === contentKey) return;
    prevKey.current = contentKey;
    armed.current = performance.now();
  }, [contentKey]);

  // Transforms are written straight to the elements: no render per frame.
  useEffect(() => {
    const write = () => {
      if (popup.current) popup.current.style.transform = `translate3d(${x.get()}px, ${y.get()}px, 0)`;
    };
    const writeSurface = () => {
      if (surface.current) surface.current.style.transform = `scale(${sx.get()}, ${sy.get()})`;
    };
    const subs = [x.on("change", write), y.on("change", write), sx.on("change", writeSurface), sy.on("change", writeSurface)];
    return () => subs.forEach((u) => u());
  }, [x, y, sx, sy]);

  const run = useCallback((fn: () => AnimationPlaybackControls[]) => {
    flights.current.forEach((f) => f.stop());
    flights.current = fn();
  }, []);

  // FLIP: when Base UI moves the positioner to a new trigger, keep the slip where it was and spring it home.
  useEffect(() => {
    if (!positioner) {
      last.current = null;
      lastSize.current = null;
      run(() => []);
      x.jump(0);
      y.jump(0);
      sx.jump(1);
      sy.jump(1);
      return;
    }
    last.current = positioner.getBoundingClientRect();
    const mo = new MutationObserver(() => {
      const next = positioner.getBoundingClientRect();
      const prev = last.current;
      last.current = next;
      if (!prev || (prev.left === next.left && prev.top === next.top)) return;
      const gliding = performance.now() - armed.current < 300;
      armed.current = 0;
      if (!gliding) return;
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (reduced || lastInput === "keyboard") {
        run(() => []);
        x.jump(0);
        y.jump(0);
        return;
      }
      x.jump(x.get() + dx);
      y.jump(y.get() + dy);
      run(() => [animate(x, 0, { ...GLIDE, velocity: x.getVelocity() }), animate(y, 0, { ...GLIDE, velocity: y.getVelocity() })]);
    });
    mo.observe(positioner, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, [positioner, reduced, run, x, y, sx, sy]);

  // The surface stretches from its old size to the new one, so the label change never reads as a pop.
  useEffect(() => {
    const el = popup.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const prev = lastSize.current;
      lastSize.current = { w, h };
      if (!prev || !w || !h || (prev.w === w && prev.h === h)) return;
      if (reduced || lastInput === "keyboard") return;
      sx.jump((prev.w / w) * sx.get());
      sy.jump((prev.h / h) * sy.get());
      animate(sx, 1, STRETCH);
      animate(sy, 1, STRETCH);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [positioner, reduced, sx, sy]);

  // read at render time: the capture-phase listeners have already recorded this change's input
  const snap = reduced || lastInput === "keyboard";

  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner ref={setPositioner} side={side} sideOffset={sideOffset} collisionPadding={8} className="moon-tooltip-positioner">
        <BaseTooltip.Popup ref={popup} data-slot="moon-tooltip" className={cn("moon-tooltip-popup", className)}>
          <span ref={surface} aria-hidden className="moon-tooltip-surface" />
          <span className="moon-tooltip-content">
            <AnimatePresence mode="popLayout" initial={false} custom={snap}>
              <motion.span
                key={contentKey}
                className="moon-tooltip-swap"
                custom={snap}
                variants={SWAP_EXIT}
                initial={snap ? false : { opacity: 0, x: direction * 6, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: GLIDE }}
                exit="exit"
              >
                {children}
              </motion.span>
            </AnimatePresence>
          </span>
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export type TooltipProps = {
  /** What the trigger does, in a few words. Give the trigger the same `aria-label`. */
  label: ReactNode;
  /** Shortcut keys, shown as keycaps, e.g. ["⌘", "B"]. */
  keys?: string[];
  side?: TooltipSide;
  /** The trigger: one element that accepts a ref. */
  children: ReactElement;
  className?: string;
  /** Hover delay before opening, ms. Defaults to the provider's. */
  delay?: number;
  disabled?: boolean;
};

/**
 * A short label for an icon-only control. It opens on hover after a short
 * delay and at once on keyboard focus; Escape dismisses it. The trigger
 * still needs its own `aria-label`: the tooltip is for sighted users.
 */
export function Tooltip({ label, keys, side = "top", children, className, delay, disabled }: TooltipProps) {
  return (
    <BaseTooltip.Root disabled={disabled}>
      <BaseTooltip.Trigger delay={delay} render={children} />
      <Slip side={side} className={className}>
        <Line label={label} keys={keys} />
      </Slip>
    </BaseTooltip.Root>
  );
}

type Payload = { id: string; label: ReactNode; keys?: string[]; el: () => HTMLElement | null };
type ToolbarCtx = { handle: ReturnType<typeof BaseTooltip.createHandle<Payload>> };
const ToolbarContext = createContext<ToolbarCtx | null>(null);

export type TooltipToolbarProps = ComponentProps<typeof Toolbar.Root> & {
  /** Where the shared tooltip sits. Defaults to above a horizontal toolbar and right of a vertical one. */
  side?: TooltipSide;
};

/**
 * A toolbar whose buttons share one tooltip. After the first opens, moving to
 * a neighbour opens nothing new: the tooltip glides there and its label
 * crossfades. Arrow keys move between buttons, and the tooltip follows at once.
 */
export function TooltipToolbar({ side, orientation = "horizontal", className, children, ...props }: TooltipToolbarProps) {
  const [handle] = useState(() => BaseTooltip.createHandle<Payload>());
  const ctx = useMemo(() => ({ handle }), [handle]);
  const prev = useRef<{ id: string; x: number; y: number } | null>(null);
  const where = side ?? (orientation === "vertical" ? "right" : "top");
  return (
    <ToolbarContext.Provider value={ctx}>
      <Toolbar.Root data-slot="moon-tooltip-toolbar" orientation={orientation} className={cn("moon-tooltip-toolbar", className)} {...props}>
        {children}
      </Toolbar.Root>
      <BaseTooltip.Root handle={handle}>
        {({ payload }) => {
          if (!payload) return null;
          // Which way the new label should arrive from: the side the slip is coming from.
          const r = payload.el()?.getBoundingClientRect();
          let direction = 0;
          if (r && prev.current && prev.current.id !== payload.id) {
            const d = orientation === "vertical" ? r.y - prev.current.y : r.x - prev.current.x;
            direction = Math.sign(d);
          }
          if (r) prev.current = { id: payload.id, x: r.x, y: r.y };
          return (
            <Slip side={where} contentKey={payload.id} direction={direction}>
              <Line label={payload.label} keys={payload.keys} />
            </Slip>
          );
        }}
      </BaseTooltip.Root>
    </ToolbarContext.Provider>
  );
}

export type TooltipToolbarButtonProps = Omit<ComponentProps<typeof Toolbar.Button>, "children"> & {
  /** The tooltip text, also used as the button's accessible name. */
  label: string;
  keys?: string[];
  /** For toggles such as Bold: sets aria-pressed. */
  pressed?: boolean;
  children: ReactNode;
};

/** An icon button in a TooltipToolbar. Its label is its accessible name and its tooltip. */
export function TooltipToolbarButton({ label, keys, pressed, className, children, ...props }: TooltipToolbarButtonProps) {
  const ctx = useContext(ToolbarContext);
  if (!ctx) throw new Error("<TooltipToolbarButton> must be inside <TooltipToolbar>.");
  const ref = useRef<HTMLButtonElement | null>(null);
  const id = label;
  const keysKey = keys?.join("+");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const payload = useMemo<Payload>(() => ({ id, label, keys, el: () => ref.current }), [id, label, keysKey]);
  return (
    <BaseTooltip.Trigger
      handle={ctx.handle}
      payload={payload}
      render={
        <Toolbar.Button
          ref={ref}
          data-slot="moon-tooltip-toolbar-button"
          aria-label={label}
          aria-pressed={pressed}
          data-pressed={pressed ? "" : undefined}
          className={cn("moon-tooltip-toolbar-button moon-target", className)}
          {...props}
        >
          {children}
        </Toolbar.Button>
      }
    />
  );
}

/** A hairline between groups in a TooltipToolbar. */
export function TooltipToolbarSeparator({ className, ...props }: ComponentProps<typeof Toolbar.Separator>) {
  return <Toolbar.Separator data-slot="moon-tooltip-toolbar-separator" className={cn("moon-tooltip-toolbar-separator", className)} {...props} />;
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
