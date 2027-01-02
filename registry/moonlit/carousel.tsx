"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { HandClock } from "./hand-clock";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./carousel.css";

/*
 * Carousel, run like a contact sheet under the loupe.
 *
 * While the pointer is down the strip is the pointer: it moves 1:1, with no
 * spring in between. Past either end it gives way with rising resistance
 * (the iOS rubber band). On release the strip keeps the speed it was thrown
 * at: the throw is projected forward to choose a frame, a quick short flick
 * still turns one, and a spring seeded with the release velocity carries it
 * there. Catch it mid-coast and it stops under the pointer, exactly where it is.
 *
 * A hairline under the strip fills with position, continuously, including
 * while dragging and coasting. Frames that are not current recede a little.
 * Buttons, ← → Home End and horizontal trackpad swipes all land the same way.
 * Touch keeps vertical scrolling: the strip only claims horizontal pans.
 *
 * Reduced motion: dragging still tracks the pointer (the user makes that
 * motion), but there is no fling or bounce; buttons and keys cut to the frame.
 */

/** A drag lands on a spring that starts at the release velocity. A little give, because force was applied. */
const THROW = { type: "spring" as const, visualDuration: 0.42, bounce: 0.1 };
/** Pulled past an end: it eases back, no bounce. */
const SNAP_BACK = { type: "spring" as const, visualDuration: 0.42, bounce: 0 };
/** Buttons and keys apply no force, so the strip sets off at once and coasts in, no bounce. Repeated presses retarget with the speed already there. */
const STEP = { type: "spring" as const, visualDuration: 0.52, bounce: 0 };
/** How far a throw carries: velocity × 0.2 s. */
const PROJECT = 0.2;
/** A short drag still turns a frame if it was quick (px per ms) or long enough (share of a frame). */
const FLICK_SPEED = 0.11;
const FLICK_SHARE = 0.3;

/** iOS rubber band: resistance rises with distance and never quite stops. */
const band = (d: number, dim: number) => (1 - 1 / ((d * 0.55) / dim + 1)) * dim;
const unband = (b: number, dim: number) => (dim / 0.55) * (1 / (1 - Math.min(b, dim * 0.999) / dim) - 1);

export type CarouselSlideProps = React.ComponentProps<"div"> & {
  /** Short name read out when this frame comes into view, e.g. “Ampersand”. */
  label?: string;
};

/** One frame. Its label is announced with its position: “Ampersand, 2 of 5”. */
export function CarouselSlide({ className, label: _label, ...props }: CarouselSlideProps) {
  return <div className={cn("h-full", className)} {...props} />;
}

export type CarouselProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** CarouselSlide elements. */
  children: React.ReactNode;
  /** Required: what the frames are, e.g. “Type specimens”. */
  "aria-label": string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Width of a frame as a share of the view. 1 shows one; 0.86 leaves the next one in sight. Default 1. */
  slideSize?: number;
  /** Space between frames in px. Default 12. */
  gap?: number;
  /** Show the previous and next buttons. Default true. */
  controls?: boolean;
};

/**
 * A finite, swipeable strip of frames with a position hairline, buttons and
 * arrow keys. Region and slide semantics follow the WAI-ARIA carousel pattern.
 */
export function Carousel({
  children,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  slideSize = 1,
  gap = 12,
  controls = true,
  className,
  onKeyDown,
  ...props
}: CarouselProps) {
  const slides = Children.toArray(children).filter(isValidElement) as React.ReactElement<CarouselSlideProps>[];
  const count = slides.length;
  const uid = useId();
  const reduce = !!useReducedMotion();

  const [inner, setInner] = useState(defaultIndex);
  const index = Math.max(0, Math.min(count - 1, indexProp ?? inner));
  const indexRef = useRef(index);
  indexRef.current = index;

  const viewport = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const step = useMotionValue(0); // frame width + gap, whole px
  const width = useMotionValue(0); // view width
  const [slideW, setSlideW] = useState<number | null>(null);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const [announce, setAnnounce] = useState("");
  const user = useRef(false);
  /** The frame the strip is heading to. */
  const shown = useRef(index);

  const min = () => -(count - 1) * step.get();
  /** Display position for a raw (unbanded) position. */
  const display = (raw: number) => {
    const W = width.get() || 1;
    if (raw > 0) return band(raw, W);
    if (raw < min()) return min() - band(min() - raw, W);
    return raw;
  };
  /** Raw position for what is on screen now, so a grab mid-rubber-band does not jump. */
  const rawOf = (shown: number) => {
    const W = width.get() || 1;
    if (shown > 0) return unband(shown, W);
    if (shown < min()) return min() - unband(min() - shown, W);
    return shown;
  };

  const settle = useCallback(
    (to: number, how: "throw" | "step", velocity?: number) => {
      anim.current?.stop();
      const target = Math.round(-to * step.get());
      if (reduce) {
        if (how === "step") x.jump(target);
        else anim.current = animate(x, target, { duration: 0.15, ease: [0.23, 1, 0.32, 1] });
        return;
      }
      const cur = x.get();
      const over = cur > 0 || cur < min();
      anim.current = animate(x, target, how === "step" ? STEP : { ...(over ? SNAP_BACK : THROW), velocity });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, count],
  );

  /** The state changes now; the animation only shows it. */
  const go = useCallback(
    (next: number, how: "throw" | "step", velocity?: number) => {
      const to = Math.max(0, Math.min(count - 1, next));
      shown.current = to;
      if (to !== indexRef.current) {
        user.current = true;
        if (indexProp === undefined) setInner(to);
        indexRef.current = to;
        onIndexChange?.(to);
      }
      settle(to, how, velocity);
    },
    [count, indexProp, onIndexChange, settle],
  );

  // a controlled index changed from outside: glide there
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    if (!drag.current) settle(index, "step");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // announce frames the user brought into view
  const announced = useRef(index);
  useEffect(() => {
    if (announced.current === index) return;
    announced.current = index;
    if (!user.current) return;
    const label = slides[index]?.props.label;
    setAnnounce(`${label ? `${label}, ` : ""}${index + 1} of ${count}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  const goRef = useRef(go);
  goRef.current = go;

  // measure: whole-pixel frames, and re-seat on resize without animating
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      const W = el.clientWidth;
      const w = Math.round(W * slideSize);
      width.set(W);
      step.set(w + gap);
      setSlideW(w);
      anim.current?.stop();
      x.jump(-indexRef.current * (w + gap));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [slideSize, gap, x, step, width]);

  // ---- pointer: track 1:1, release into a spring ----
  /** `speed` is the strip's, in px/s, by the last move alone. */
  const drag = useRef<{ id: number; startX: number; base: number; clock: HandClock; speed: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count < 2) return;
    anim.current?.stop(); // catch it mid-coast, right where it is
    drag.current = { id: e.pointerId, startX: e.clientX, base: rawOf(x.get()), clock: new HandClock(e), speed: 0, moved: false };
    swallowClick.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < 4) return;
      d.moved = true;
      // capture only once it is a drag, so taps still reach links inside a frame
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = "";
    }
    const was = x.get();
    x.set(display(d.base + (e.clientX - d.startX)));
    d.speed = ((x.get() - was) / Math.max(1, d.clock.since(e))) * 1000;
  };

  const release = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    const s = step.get() || 1;
    if (!d.moved) {
      // a tap: on a receding frame, bring it forward; otherwise re-seat if we caught it mid-coast
      if (!cancelled) {
        const hit = frameAt(e.clientX);
        if (hit != null && hit !== indexRef.current) {
          swallowClick.current = true;
          return go(hit, "step");
        }
      }
      return settle(indexRef.current, "throw", 0);
    }
    swallowClick.current = true;
    const still = d.clock.since(e);
    // px/s, 0 if the pointer had stopped. The strip's own counts on a move in every frame, which a page that is behind hasn't had
    const v = !d.clock.late ? x.getVelocity() : still > 50 ? 0 : d.speed;
    const cur = x.get();
    const dx = e.clientX - d.startX;
    const elapsed = Math.max(1, d.clock.at);
    let target = Math.round(-(cur + (reduce ? 0 : v * PROJECT)) / s);
    if (target === indexRef.current && (Math.abs(dx) / elapsed > FLICK_SPEED || Math.abs(dx) > s * FLICK_SHARE)) {
      target = indexRef.current - Math.sign(dx);
    }
    go(target, "throw", v);
  };

  const frameAt = (clientX: number) => {
    const frames = viewport.current?.querySelectorAll<HTMLElement>("[data-slot='moon-carousel-slide']");
    if (!frames) return null;
    for (let i = 0; i < frames.length; i++) {
      const r = frames[i]!.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right) return i;
    }
    return null;
  };

  // ---- trackpad: horizontal wheel moves the strip within one frame each way, then settles ----
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let base: number | null = null;
    let raw = 0;
    let timer = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || drag.current) return;
      e.preventDefault();
      const s = step.get() || 1;
      if (base == null) {
        anim.current?.stop();
        base = indexRef.current;
        raw = rawOf(x.get());
      }
      raw -= e.deltaX;
      // at most one frame either way per swipe, with resistance past that
      const lo = -(base + 1) * s;
      const hi = -(base - 1) * s;
      const W = width.get() || 1;
      const bounded = raw > hi ? hi + band(raw - hi, W) : raw < lo ? lo - band(lo - raw, W) : raw;
      x.set(display(bounded));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const moved = -x.get() / s - base!;
        const next = Math.abs(moved) > 0.2 ? base! + Math.sign(moved) : base!;
        base = null;
        goRef.current(next, "throw", 0);
      }, 90);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Capture phase: a disabled end button (still focusable) swallows key events in its own handler.
  const handleKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable='true']")) return;
    const map: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    go(map[e.key]!, "step");
  };

  // the hairline: fills to the right edge of the current frame, live with x
  const fill = useTransform<number, number>([x, step], ([xv, s]) => {
    if (!s || count < 1) return 1 / Math.max(1, count);
    return Math.max(0, Math.min(1, (-xv / s + 1) / count));
  });
  const trackId = `${uid}-track`;

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      data-slot="moon-carousel"
      onKeyDownCapture={handleKey}
      onKeyDown={onKeyDown}
      className={cn("carousel grid min-w-0 gap-4", className)}
      {...props}
    >
      <div
        ref={viewport}
        data-slot="moon-carousel-viewport"
        className="moon-carousel-viewport relative overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => release(e, false)}
        onPointerCancel={(e) => release(e, true)}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            e.preventDefault();
            e.stopPropagation();
            swallowClick.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <motion.div
          id={trackId}
          data-slot="moon-carousel-track"
          className="flex"
          style={{ x, gap, ["--slide-w" as string]: slideW != null ? `${slideW}px` : `${slideSize * 100}%` }}
        >
          {slides.map((slide, i) => (
            <Frame key={slide.key ?? i} i={i} count={count} x={x} step={step} current={i === index}>
              {slide}
            </Frame>
          ))}
        </motion.div>
      </div>

      <div data-slot="moon-carousel-footer" className="flex items-center gap-4">
        <div aria-hidden className="relative h-[3px] min-w-0 flex-1">
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-(--moon-border-strong)" />
          <motion.span
            data-slot="moon-carousel-progress"
            className="absolute inset-x-0 top-1/2 -mt-[0.75px] h-[1.5px] origin-left bg-foreground"
            style={{ scaleX: fill }}
          />
        </div>
        <span aria-hidden className="shrink-0 text-[13px]/[18px] text-muted-foreground tabular-nums">
          <span className="text-foreground">{index + 1}</span> of {count}
        </span>
        {controls && (
          <div className="flex shrink-0 gap-1.5">
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Previous frame"
              aria-controls={trackId}
              disabled={index === 0}
              focusableWhenDisabled
              onClick={() => go(index - 1, "step")}
            >
              <ChevronLeft strokeWidth={1.5} />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Next frame"
              aria-controls={trackId}
              disabled={index === count - 1}
              focusableWhenDisabled
              onClick={() => go(index + 1, "step")}
            >
              <ChevronRight strokeWidth={1.5} />
            </Button>
          </div>
        )}
      </div>
      <span aria-live="polite" aria-atomic className="sr-only">
        {announce}
      </span>
    </section>
  );
}

/** One frame in the strip: labelled “2 of 5”, inert unless current, receding with distance from the centre. */
function Frame({
  i,
  count,
  x,
  step,
  current,
  children,
}: {
  i: number;
  count: number;
  x: MotionValue<number>;
  step: MotionValue<number>;
  current: boolean;
  children: React.ReactNode;
}) {
  // distance from the current position, held at the ends so a rubber-band pull does not dim the frame in hand
  const opacity = useTransform<number, number>([x, step], ([xv, s]) => {
    if (!s) return i === 0 ? 1 : 0.58;
    const at = Math.min(count - 1, Math.max(0, -xv / s));
    return 1 - 0.42 * Math.min(1, Math.abs(i - at));
  });
  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${i + 1} of ${count}`}
      data-slot="moon-carousel-slide"
      data-current={current || undefined}
      inert={!current}
      className="moon-carousel-slide min-w-0 shrink-0 grow-0 basis-(--slide-w)"
      style={{ opacity }}
    >
      {children}
    </motion.div>
  );
}
