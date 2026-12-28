"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { AnimationPlaybackControls, MotionValue } from "motion/react";
import { X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentProps, FocusEvent, KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode, WheelEvent } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./drawer.css";

/*
 * Drawer: a physical sheet.
 *
 * Adapted from Arc UI Drawer and Bottom Sheet (MIT, uiarc.dev; licence at the foot of this file), rebuilt on Base UI Dialog.
 *
 * One motion value holds the sheet's distance from its resting place. Opening,
 * dragging, flicking and closing all move that one value from wherever it is,
 * so a grab mid-flight catches the sheet and a release hands the finger's speed
 * to the spring that settles it. The page behind (DrawerStage) and the dim are
 * functions of that same value, so they step back and return with the sheet,
 * frame for frame, even under a finger.
 *
 * Wide screens get a side sheet. Phones get a bottom sheet that rests half-open
 * first (the peek) and opens fully with a drag, a scroll, the grabber, or by
 * tabbing into content below the fold. Scrolling never dismisses it: a pull
 * down from the top of the content only moves the sheet once the scroll has
 * rested for 100 ms.
 */

type Side = "right" | "left" | "bottom";
type Stop = number | "closed";

/** Opened by a button: no force was applied, so no bounce. An edge-attached bottom sheet takes a little longer (--moon-tempo-sheet) than a floating side sheet. */
const ENTER_SIDE = { type: "spring", visualDuration: 0.46, bounce: 0 } as const;
const ENTER_BOTTOM = { type: "spring", visualDuration: 0.52, bounce: 0 } as const;
/** Moving between rests by grabber, keys or scroll: on-screen movement, no bounce. */
const MOVE = { type: "spring", visualDuration: 0.42, bounce: 0 } as const;
/** The end of a drag: the finger applied force, so the spring carries its velocity and lands with a little give. */
const RELEASE = { type: "spring", duration: 0.5, bounce: 0.2 } as const;
/** A flick out keeps its velocity, with no overshoot. */
const FLING = { type: "spring", visualDuration: 0.28, bounce: 0 } as const;
/** Button, Escape and outside-press exits: shorter than the entrance, no bounce, and from whatever speed the sheet already has.
 *  It counts as gone once it is past the edge (CLOSED_GAP), so the page is never held for the spring's tail. */
const LEAVE = { type: "spring", visualDuration: 0.32, bounce: 0, restDelta: 12, restSpeed: 300 } as const;
/** A release faster than this (px per ms, distance over the whole gesture) dismisses or steps down a rest. */
const DISMISS_SPEED = 0.11;

/** Extra surface below the bottom edge, so an upward stretch never shows a gap. */
const EXTENSION = 120;
/** Travel past the edge so the shadow leaves with the sheet. */
const CLOSED_GAP = 32;
/** How far a release coasts, in seconds of its velocity, before the nearest rest is chosen. */
const PROJECTION = 0.2;
/** The limit an over-pull approaches. */
const STRETCH = 64;
/** After the content scrolls, a pull from its top waits this long before it may move the sheet (Vaul's guard). */
const SCROLL_GRACE = 100;

const rubber = (d: number) => (1 - 1 / ((d * 0.55) / STRETCH + 1)) * STRETCH;
const unrubber = (s: number) => ((1 / (1 - Math.min(s, STRETCH - 1) / STRETCH) - 1) * STRETCH) / 0.55;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const INTERACTIVE = "button, a, input, select, textarea, label, [contenteditable], [role='button'], [role='slider'], [data-drawer-no-drag]";

type Sample = { t: number; p: number };
/** Speed over the last 80 ms. A pause before letting go drops the momentum, so a deliberate release settles where it is. */
function velocityOf(samples: Sample[], now: number) {
  const recent = samples.filter((s) => now - s.t <= 80);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last || first === last || now - last.t > 60) return 0;
  return (last.p - first.p) / ((last.t - first.t) / 1000);
}

function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia("(max-width: 639px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getNarrow = () => window.matchMedia("(max-width: 639px)").matches;

type DrawerContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** 0 when closed, 1 when the sheet is at rest. Drives the stage and the dim. */
  progress: MotionValue<number>;
  side: Side;
  setSide: (side: Side) => void;
  /** Release velocity (px/s) of a flick that dismissed the sheet, read once by the exit. */
  flung: React.RefObject<number | null>;
};

const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawer(part: string) {
  const ctx = useContext(DrawerContext);
  if (!ctx) throw new Error(`<${part}> must be inside <Drawer>.`);
  return ctx;
}

export type DrawerProps = Omit<ComponentProps<typeof BaseDialog.Root>, "open" | "defaultOpen" | "onOpenChange"> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * A sheet for inspecting or editing a record without leaving the page.
 * Put the page in `DrawerStage` so it steps back while the sheet is open,
 * a `DrawerTrigger` anywhere inside, and the sheet in `DrawerContent`.
 * Focus moves into the sheet and returns to the trigger; Escape and an outside press close it.
 */
export function Drawer({ open: openProp, defaultOpen = false, onOpenChange, children, ...props }: DrawerProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const [side, setSide] = useState<Side>("right");
  const progress = useMotionValue(0);
  const flung = useRef<number | null>(null);
  const setOpen = useCallback(
    (next: boolean) => {
      if (next) flung.current = null;
      if (openProp === undefined) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const value = useMemo(() => ({ open, setOpen, progress, side, setSide, flung }), [open, setOpen, progress, side]);
  return (
    <DrawerContext.Provider value={value}>
      <BaseDialog.Root {...props} open={open} onOpenChange={(next) => setOpen(next)}>
        {children}
      </BaseDialog.Root>
    </DrawerContext.Provider>
  );
}

/** Opens the drawer. Focus returns here when it closes. */
export function DrawerTrigger({ className, ...props }: ComponentProps<typeof BaseDialog.Trigger>) {
  return <BaseDialog.Trigger data-slot="moon-drawer-trigger" className={className} {...props} />;
}

/** Closes the drawer. */
export function DrawerClose(props: ComponentProps<typeof BaseDialog.Close>) {
  return <BaseDialog.Close data-slot="moon-drawer-close" {...props} />;
}

/**
 * The page behind the drawer. It steps back a little as the sheet comes in,
 * following the sheet exactly, including under a drag.
 */
export function DrawerStage({ className, style, children, ...props }: ComponentProps<typeof motion.div>) {
  const { progress, side } = useDrawer("DrawerStage");
  const reduced = useReducedMotion() ?? false;
  const bottom = side === "bottom";
  const scale = useTransform(progress, (p) => (reduced ? 1 : 1 - (bottom ? 0.055 : 0.03) * p));
  const y = useTransform(progress, (p) => (reduced || !bottom ? 0 : Math.round(10 * p)));
  return (
    <motion.div
      data-slot="moon-drawer-stage"
      className={cn("moon-drawer-stage", className)}
      style={{ scale, y, transformOrigin: bottom ? "50% 0%" : "50% 50%", ...style }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export type DrawerContentProps = Omit<ComponentProps<typeof BaseDialog.Popup>, "title" | "children"> & {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Pinned under the scrolling body, e.g. Save and Cancel. */
  footer?: ReactNode;
  /** `auto` (default): a side sheet on wide screens, a bottom sheet under 640 px (or in a narrow container). */
  side?: Side | "auto";
  /** Bottom sheet rests, as fractions of the available height. It opens at the first (the peek). */
  detents?: number[];
  /** Render inside this element instead of the page. It needs `position: relative` and `overflow: clip` (hidden would let focus scroll it). */
  container?: HTMLElement | null;
  closeLabel?: string;
};

/**
 * The sheet. It follows a drag with its real velocity, settles on a spring,
 * and on phones rests half-open first. Escape, an outside press and the
 * labelled Close button dismiss it.
 */
export function DrawerContent({
  title,
  description,
  children,
  footer,
  side: sideProp = "auto",
  detents = [0.5, 0.94],
  container,
  closeLabel = "Close",
  className,
  ...props
}: DrawerContentProps) {
  const drawer = useDrawer("DrawerContent");
  const reduced = useReducedMotion() ?? false;
  const narrowViewport = useSyncExternalStore(subscribeNarrow, getNarrow, () => false);
  const [narrowBox, setNarrowBox] = useState(false);
  const narrow = container ? narrowBox : narrowViewport;
  const side: Side = sideProp === "auto" ? (narrow ? "bottom" : "right") : sideProp;
  const bottom = side === "bottom";
  const { setSide, progress } = drawer;
  useLayoutEffect(() => {
    if (container) setNarrowBox(container.clientWidth < 560);
  }, [container]);
  useLayoutEffect(() => setSide(side), [side, setSide]);

  const stopsKey = detents.join(",");
  const stops = useMemo(
    () =>
      stopsKey
        .split(",")
        .map(Number)
        .filter((d) => d > 0 && d <= 1)
        .sort((a, b) => a - b),
    [stopsKey],
  );
  const rests = useMemo(() => (bottom ? stops : [1]), [bottom, stops]);
  const top = rests.length - 1;

  const panel = useRef<HTMLDivElement | null>(null);
  const [panelEl, setPanelEl] = useState<HTMLDivElement | null>(null);
  const panelRef = useCallback((node: HTMLDivElement | null) => {
    panel.current = node;
    setPanelEl(node);
  }, []);
  const backdropEl = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  /** Distance from the fully open rest, in px, positive toward the edge. Starts far off so the first frame never flashes. */
  const offset = useMotionValue(10000);
  const backdrop = useMotionValue(0);
  const size = useRef(0);
  const [rest, setRest] = useState(0);
  const restRef = useRef(0);
  const aim = useRef<Stop>(0);
  const flight = useRef<AnimationPlaybackControls | null>(null);
  const keepAlive = useRef<Animation | null>(null);
  const lastScroll = useRef(0);
  const [announcement, setAnnouncement] = useState("");

  const offsetOf = useCallback(
    (stop: Stop) => {
      const s = size.current;
      if (stop === "closed") return s + CLOSED_GAP;
      return bottom ? s * (1 - rests[stop]! / rests[top]!) : 0;
    },
    [bottom, rests, top],
  );

  // The stage and the dim are functions of where the sheet is, so a drag moves them too.
  useEffect(() => {
    const update = (o: number) => {
      const s = size.current;
      if (!s) return;
      const closed = s + CLOSED_GAP;
      const firstRest = offsetOf(0);
      const p = clamp((closed - o) / (closed - firstRest), 0, 1);
      const expanded = bottom && top > 0 ? clamp(1 - o / firstRest, 0, 1) : 1;
      progress.set(p);
      backdrop.set(p * (bottom ? 0.72 + 0.28 * expanded : 1));
    };
    update(offset.get());
    return offset.on("change", update);
  }, [backdrop, bottom, offset, offsetOf, progress, top]);

  const go = useCallback(
    (stop: Stop, opts: { velocity?: number; kind?: "enter" | "move" | "release"; onDone?: () => void } = {}) => {
      aim.current = stop;
      flight.current?.stop();
      const target = offsetOf(stop);
      if (reduced) {
        offset.jump(target);
        opts.onDone?.();
        return;
      }
      const leaving = stop === "closed";
      const transition = leaving
        ? opts.velocity !== undefined && opts.velocity > 0
          ? { ...FLING, velocity: opts.velocity }
          : { ...LEAVE, velocity: offset.getVelocity() }
        : opts.kind === "release"
          ? { ...RELEASE, velocity: opts.velocity ?? 0 }
          : { ...(opts.kind === "enter" ? (bottom ? ENTER_BOTTOM : ENTER_SIDE) : MOVE), velocity: offset.getVelocity() };
      flight.current = animate(offset, target, {
        ...transition,
        onComplete: () => {
          // Whole pixels at rest, so nothing sits blurred between them.
          if (!leaving) offset.jump(Math.round(target));
          opts.onDone?.();
        },
      });
    },
    [bottom, offset, offsetOf, reduced],
  );

  const settleAt = useCallback(
    (stop: number, velocity?: number) => {
      if (stop !== restRef.current) {
        restRef.current = stop;
        setRest(stop);
        if (bottom) setAnnouncement(stop === top ? "Sheet expanded" : "Sheet at half height");
        const b = body.current;
        if (stop !== top && b && b.scrollTop > 0) b.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
      go(stop, velocity === undefined ? { kind: "move" } : { kind: "release", velocity });
    },
    [bottom, go, reduced, top],
  );

  const measure = useCallback(() => {
    const el = panel.current;
    if (!el) return;
    size.current = bottom ? el.offsetHeight - EXTENSION : el.offsetWidth;
  }, [bottom]);

  // Enter, leave, and a reopen caught mid-exit all retarget the one value from wherever it is.
  // Keyed on the element as well as `open`, because Base UI may mount the popup a render after it opens.
  const entered = useRef(false);
  useLayoutEffect(() => {
    const el = panelEl;
    if (!el) {
      entered.current = false;
      return;
    }
    const fadeIn = (node: Element | null) => node?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    if (drawer.open) {
      keepAlive.current?.cancel();
      keepAlive.current = null;
      if (!entered.current) {
        entered.current = true;
        measure();
        restRef.current = 0;
        setRest(0);
        offset.jump(offsetOf("closed"));
        if (reduced) {
          offset.jump(offsetOf(0));
          fadeIn(el);
          fadeIn(backdropEl.current);
          return;
        }
        go(0, { kind: "enter" });
      } else if (reduced) {
        el.getAnimations().forEach((a) => a.cancel());
        backdropEl.current?.getAnimations().forEach((a) => a.cancel());
        offset.jump(offsetOf(restRef.current));
      } else {
        go(restRef.current, { kind: "enter" });
      }
      return;
    }
    if (!entered.current) return;
    // Base UI keeps the popup mounted while an animation runs on it; this inert one lasts until the sheet lands.
    keepAlive.current?.cancel();
    keepAlive.current = el.animate([{ visibility: "visible" }, { visibility: "visible" }], { duration: 4000 });
    const done = () => {
      keepAlive.current?.finish();
      keepAlive.current = null;
    };
    if (reduced) {
      const opts = { duration: 120, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" } as const;
      el.animate([{ opacity: 0 }], opts).onfinish = done;
      backdropEl.current?.animate([{ opacity: 0 }], opts);
      return;
    }
    const velocity = drawer.flung.current ?? undefined;
    drawer.flung.current = null;
    go("closed", { velocity, onDone: done });
  }, [drawer.open, panelEl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      flight.current?.stop();
      progress.set(0);
    },
    [progress],
  );

  // A resize moves every rest. Keep the sheet on its rest, retargeting any flight.
  useEffect(() => {
    const el = panelEl;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const before = size.current;
      measure();
      if (container) setNarrowBox(container.clientWidth < 560);
      if (before === size.current || drag.current) return;
      const stop = aim.current;
      if (stop === "closed") return;
      if (offset.isAnimating()) go(stop, { kind: "move" });
      else offset.jump(offsetOf(stop));
    });
    ro.observe(el);
    if (container) ro.observe(container);
    return () => ro.disconnect();
  }, [container, go, measure, offset, offsetOf, panelEl]);

  // ---- Dragging -------------------------------------------------------------

  /** Positive toward the edge the sheet leaves by. */
  const along = useCallback(
    (x: number, y: number) => (side === "bottom" ? y : side === "right" ? x : -x),
    [side],
  );
  const drag = useRef<{ start: number; cross: number; origin: number; from: number; moved: boolean; t0: number; samples: Sample[] } | null>(null);

  const begin = useCallback(
    (p: number, cross: number, t: number) => {
      // Catch the sheet where it is, even mid-flight. An over-pulled sheet converts back to finger distance so nothing jumps.
      flight.current?.stop();
      const current = offset.get();
      drag.current = { start: p, cross, origin: current < 0 ? -unrubber(-current) : current, from: restRef.current, moved: false, t0: t, samples: [{ t, p }] };
    },
    [offset],
  );

  const move = useCallback(
    (p: number, t: number) => {
      const d = drag.current;
      if (!d) return;
      const raw = d.origin + (p - d.start);
      offset.set(raw < 0 ? -rubber(-raw) : raw);
      d.samples.push({ t, p });
      if (d.samples.length > 12) d.samples.shift();
    },
    [offset],
  );

  const end = useCallback(
    (t: number) => {
      const d = drag.current;
      drag.current = null;
      panel.current?.removeAttribute("data-dragging");
      if (!d) return;
      if (!d.moved) {
        const stop = aim.current;
        if (stop !== "closed") go(stop, { kind: "move" });
        return;
      }
      const current = offset.get();
      // An over-pulled sheet springs back without the finger's speed, so it never launches past the stretch.
      const velocity = current < 0 ? 0 : velocityOf(d.samples, t);
      // Fast enough over the whole gesture counts as a flick, however short (distance / elapsed, px per ms).
      const travelled = current - offsetOf(d.from);
      const speed = travelled / Math.max(1, t - d.t0);
      // The finger must still be moving that way when it lifts: a pause before letting go settles where it is.
      const flick = Math.abs(speed) > DISMISS_SPEED && Math.abs(velocity) > 120 && Math.sign(speed) === Math.sign(velocity);
      const projected = current + velocity * PROJECTION;
      const candidates: Stop[] = [...rests.map((_, i) => i), "closed"];
      let target = candidates.reduce((best, s) => (Math.abs(offsetOf(s) - projected) < Math.abs(offsetOf(best) - projected) ? s : best));
      if (flick && target === d.from) {
        target = speed < 0 ? Math.min(d.from + 1, top) : d.from === 0 ? "closed" : d.from - 1;
      }
      if (target === "closed") {
        drawer.flung.current = Math.max(velocity, 0);
        drawer.setOpen(false);
        return;
      }
      settleAt(target, velocity);
    },
    [drawer, go, offset, offsetOf, rests, settleAt, top],
  );

  // Pointer drags: anywhere on a side sheet, the header of a bottom sheet. The pointer is captured only once it really moves,
  // so a plain click still lands, and a mostly cross-axis move is left to the page (it is a scroll, not a pull).
  const pointerId = useRef<number | null>(null);
  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest(INTERACTIVE) && !target.closest("[data-drawer-grabber]")) return;
    if (bottom && !target?.closest("[data-drawer-handle]")) return;
    pointerId.current = e.pointerId;
    begin(along(e.clientX, e.clientY), bottom ? e.clientX : e.clientY, e.timeStamp);
    panel.current?.setAttribute("data-pressed", "");
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== pointerId.current) return;
    const p = along(e.clientX, e.clientY);
    if (!d.moved) {
      const dp = p - d.start;
      const dc = (bottom ? e.clientX : e.clientY) - d.cross;
      if (Math.hypot(dp, dc) < 4) return;
      if (Math.abs(dc) > Math.abs(dp)) {
        // A scroll or a sideways move: hand it back.
        drag.current = null;
        pointerId.current = null;
        panel.current?.removeAttribute("data-pressed");
        const stop = aim.current;
        if (stop !== "closed") go(stop, { kind: "move" });
        return;
      }
      d.moved = true;
      d.start = p;
      panel.current?.setAttribute("data-dragging", "");
      window.getSelection()?.removeAllRanges();
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    move(p, e.timeStamp);
  }
  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    panel.current?.removeAttribute("data-pressed");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const moved = drag.current?.moved;
    end(e.timeStamp);
    if (moved) {
      // The release of a drag is not a click on whatever it ended over.
      const swallow = (ev: Event) => ev.stopPropagation();
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    }
  }

  // Touch on a bottom sheet's body: below the top rest it moves the sheet; at the top rest the content scrolls,
  // and a pull down from its top moves the sheet only once the scroll has rested (so a fast scroll never dismisses).
  useEffect(() => {
    const b = body.current;
    if (!b || !bottom) return;
    let g: { x: number; y: number; mode: "pending" | "sheet" | "native" } | null = null;
    const onScroll = () => {
      lastScroll.current = performance.now();
      panel.current?.toggleAttribute("data-scrolled", b.scrollTop > 1);
    };
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      g = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY, mode: "pending" } : null;
    };
    const tmove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!g || !t || e.touches.length !== 1) return;
      const dx = t.clientX - g.x;
      const dy = t.clientY - g.y;
      if (g.mode === "pending") {
        if (Math.hypot(dx, dy) < 4) return;
        const vertical = Math.abs(dy) >= Math.abs(dx);
        if (restRef.current === top) {
          const scrollable = b.scrollHeight > b.clientHeight + 1;
          const rested = performance.now() - lastScroll.current > SCROLL_GRACE;
          g.mode = vertical && (!scrollable || (b.scrollTop <= 0 && dy > 0 && rested)) ? "sheet" : "native";
        } else {
          g.mode = vertical ? "sheet" : "native";
        }
        if (g.mode === "sheet") {
          begin(t.clientY, t.clientX, e.timeStamp);
          if (drag.current) drag.current.moved = true;
          panel.current?.setAttribute("data-dragging", "");
        }
      }
      if (g.mode !== "sheet") return;
      if (e.cancelable) e.preventDefault();
      move(t.clientY, e.timeStamp);
    };
    const tend = (e: TouchEvent) => {
      if (g?.mode === "sheet") end(e.timeStamp);
      g = null;
    };
    b.addEventListener("scroll", onScroll, { passive: true });
    b.addEventListener("touchstart", start, { passive: true });
    b.addEventListener("touchmove", tmove, { passive: false });
    b.addEventListener("touchend", tend);
    b.addEventListener("touchcancel", tend);
    return () => {
      b.removeEventListener("scroll", onScroll);
      b.removeEventListener("touchstart", start);
      b.removeEventListener("touchmove", tmove);
      b.removeEventListener("touchend", tend);
      b.removeEventListener("touchcancel", tend);
    };
  }, [begin, bottom, end, move, top, panelEl]);

  const expanded = rest === top;
  const grabberClick = () => settleAt(restRef.current === top ? 0 : top);
  function grabberKey(e: KeyboardEvent<HTMLButtonElement>) {
    const c = restRef.current;
    const next = e.key === "ArrowUp" ? Math.min(c + 1, top) : e.key === "ArrowDown" ? Math.max(c - 1, 0) : null;
    if (next === null) return;
    e.preventDefault();
    settleAt(next);
  }
  // At the peek, a scroll or tabbing into content below the fold opens the sheet the rest of the way. A scroll never closes it.
  function onBodyWheel(e: WheelEvent<HTMLDivElement>) {
    if (bottom && restRef.current !== top && e.deltaY > 4 && !drag.current) settleAt(top);
  }
  function onBodyFocus(e: FocusEvent<HTMLDivElement>) {
    if (!bottom || restRef.current === top || !(e.target instanceof Element)) return;
    const bounds = (container ?? document.documentElement).getBoundingClientRect();
    if (e.target.getBoundingClientRect().bottom > Math.min(bounds.bottom, window.innerHeight) - 8) settleAt(top);
  }

  const contained = container ? "" : undefined;
  const flipped = useTransform(offset, (v) => (side === "left" ? -v : v));
  const panelStyle = { [bottom ? "y" : "x"]: flipped };
  // At the peek the footer rides the visible bottom edge, so its action is always in reach; below the peek it leaves with the sheet.
  const footerY = useTransform(offset, (v) => (bottom ? -Math.round(clamp(v, 0, offsetOf(0))) : 0));
  const vars = { "--drawer-max": String(rests[top]), "--drawer-extension": `${EXTENSION}px` } as React.CSSProperties;

  return (
    <BaseDialog.Portal container={container ?? undefined}>
      <BaseDialog.Backdrop
        data-slot="moon-drawer-backdrop"
        data-contained={contained}
        className="moon-drawer-backdrop"
        render={<motion.div ref={backdropEl} style={{ opacity: backdrop }} />}
      />
      <BaseDialog.Popup
        data-slot="moon-drawer-content"
        data-side={side}
        data-contained={contained}
        data-expanded={bottom && expanded ? "" : undefined}
        className={cn("moon-drawer-panel", className)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        render={<motion.div ref={panelRef} style={panelStyle} />}
        {...props}
        style={{ ...vars, ...(props.style as React.CSSProperties | undefined) }}
      >
        {!bottom && <span aria-hidden data-slot="moon-drawer-grip" className="moon-drawer-grip" />}
        <div data-drawer-handle="" className="moon-drawer-header">
          {bottom && (
            <button
              type="button"
              data-drawer-grabber=""
              className="moon-drawer-grabber"
              aria-label={expanded ? "Collapse sheet" : "Expand sheet"}
              aria-expanded={expanded}
              onClick={grabberClick}
              onKeyDown={grabberKey}
            >
              <span aria-hidden className="moon-drawer-grabber-bar" />
            </button>
          )}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <BaseDialog.Title data-slot="moon-drawer-title" className="text-[17px] leading-6 font-semibold tracking-[-0.012em] text-foreground">
                {title}
              </BaseDialog.Title>
              {description && (
                <BaseDialog.Description data-slot="moon-drawer-description" className="mt-0.5 text-[13px]/[18px] text-muted-foreground">
                  {description}
                </BaseDialog.Description>
              )}
            </div>
            <BaseDialog.Close data-slot="moon-drawer-close" aria-label={closeLabel} className="moon-drawer-close moon-target">
              <X aria-hidden className="size-4" strokeWidth={1.75} />
            </BaseDialog.Close>
          </div>
        </div>
        <div ref={body} data-slot="moon-drawer-body" className="moon-drawer-body" onWheel={onBodyWheel} onFocus={onBodyFocus}>
          {children}
        </div>
        {footer && (
          <motion.div data-slot="moon-drawer-footer" className="moon-drawer-footer" style={{ y: footerY }}>
            {footer}
          </motion.div>
        )}
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </BaseDialog.Popup>
    </BaseDialog.Portal>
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
