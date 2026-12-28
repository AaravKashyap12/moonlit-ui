"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControlsWithThen,
  type MotionValue,
  type Transition,
} from "motion/react";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./lightbox.css";

/*
 * A contact sheet, and a sheet to inspect one print on.
 *
 * Thumbnails sit on the page as whole frames, never cropped, so a frame and
 * its enlargement share one shape. Opening one lifts that print off the page
 * and carries it, on one spring, to the middle of a plain inspection sheet
 * (a shared-geometry move, measured, then played on transform only). Where
 * that can't be done cleanly (the frame is off screen, or its shape differs)
 * it grows from the frame instead: scale and fade from the thumbnail's side.
 * Closing carries the print you're looking at back to its own frame; the page
 * is free the moment you close, so the next frame can be opened mid-landing.
 *
 * Zoom is 1× or 2×: the visible switch, or a click on the print at the point
 * you clicked. Zoomed, the print pans by drag (it coasts and settles inside
 * its bounds) or by arrow keys once the print has focus. Arrow keys
 * elsewhere move between prints; Escape closes; focus returns to the frame.
 * Reduced motion: every change is a fade of 120 ms or less.
 */

/** --moon-ease-quiet, for motion: most of the change at once, then a long settle. */
const quiet = [0.2, 0.8, 0.12, 1] as const;
/** Picked up without hurry (--moon-tempo-sheet), set back a little sooner. */
const lift: Transition = { type: "spring", bounce: 0, visualDuration: 0.52 };
const land: Transition = { type: "spring", bounce: 0, visualDuration: 0.34 };
const zoomSpring: Transition = { type: "spring", bounce: 0, visualDuration: 0.42 };
const CELL = 5 / 4; // contact-sheet cell shape (width / height)
const PAN_STEP = 64;

export type LightboxImage = {
  /** Full image. Used for the thumbnail too unless `thumbSrc` is given. */
  src: string;
  /** What the image shows, for people who can't see it. */
  alt: string;
  /** Intrinsic size, for the shape of the frame and the print. */
  width: number;
  height: number;
  /** Short name, shown in the inspection sheet's header and used as the frame's label. */
  title?: string;
  /** A line or two under the print. */
  caption?: React.ReactNode;
  /** A smaller file for the contact sheet, with the same shape as `src`. */
  thumbSrc?: string;
};

export type LightboxProps = {
  images: LightboxImage[];
  /** Accessible name of the contact sheet. Default "Contact sheet". */
  label?: string;
  /** Print frame numbers under the thumbnails. Default true. */
  numbered?: boolean;
  /** Called when the open image changes, or with null when the sheet closes. */
  onIndexChange?: (index: number | null) => void;
  className?: string;
};

type Size = { w: number; h: number };
type Rect = { x: number; y: number; w: number; h: number };
type Flip = { x: MotionValue<number>; y: MotionValue<number>; scale: MotionValue<number>; opacity: MotionValue<number>; origin: MotionValue<string> };


/** The print's box inside the stage: contained, centred, whole pixels. */
function fitRect(stage: Size, ratio: number): Rect {
  const pad = stage.w < 640 ? 12 : 28;
  const W = Math.max(1, stage.w - pad * 2);
  const H = Math.max(1, stage.h - pad * 2);
  let w = W;
  let h = W / ratio;
  if (h > H) {
    h = H;
    w = H * ratio;
  }
  w = Math.round(w);
  h = Math.round(h);
  return { x: Math.round((stage.w - w) / 2), y: Math.round((stage.h - h) / 2), w, h };
}

/** A frame can share geometry with its print when it is fully on screen and the same shape. */
function solid(r: DOMRect | undefined, ratio: number): boolean {
  if (!r || r.width < 8 || r.height < 8) return false;
  const onScreen = r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
  return onScreen && Math.abs(r.width / r.height / ratio - 1) < 0.03;
}

const ratioOf = (img: LightboxImage) => img.width / img.height;

/**
 * A contact sheet of whole-frame thumbnails. Opening one lifts the print into an
 * inspection sheet (Base UI Dialog) with Zoom 1×/2×, Previous/Next and Close.
 */
export function Lightbox({ images, label = "Contact sheet", numbered = true, onIndexChange, className }: LightboxProps) {
  const reduced = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  /** Closed, with the print still on its way back to the frame. */
  const [landing, setLanding] = useState(false);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  /** A frame opened while another print was landing: it goes up as soon as that one is down. */
  const queued = useRef<number | null>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const prints = useRef<(HTMLSpanElement | null)[]>([]);
  const viewer = useRef<ViewerHandle>(null);

  const show = (i: number) => {
    indexRef.current = i;
    setIndex(i);
    onIndexChange?.(i);
  };

  const raise = (i: number) => {
    if (landing) {
      // the same print turns round where it is; another waits for this one to be set down, at once
      if (i !== index) queued.current = i;
      else {
        viewer.current?.reopen();
        setLanding(false);
        setOpen(true);
        return;
      }
      viewer.current?.finish();
      return;
    }
    show(i);
    setOpen(true);
  };

  return (
    <>
      <ul data-slot="moon-lightbox-sheet" aria-label={label} className={cn("moon-lightbox-sheet", className)}>
        {images.map((img, i) => {
          // sized from the cell's width alone, so the frame is exact without a definite cell height
          const wide = ratioOf(img) >= CELL;
          return (
            <li key={i} className="min-w-0">
              <button
                ref={(el) => {
                  thumbs.current[i] = el;
                }}
                type="button"
                data-slot="moon-lightbox-thumb"
                aria-haspopup="dialog"
                aria-label={img.title ? `${img.title}. ${img.alt}` : img.alt}
                className="moon-lightbox-thumb"
                onClick={() => raise(i)}
              >
                <span className="moon-lightbox-cell">
                  <span
                    ref={(el) => {
                      prints.current[i] = el;
                    }}
                    data-slot="moon-lightbox-print"
                    data-lifted={(open || landing) && i === index ? "" : undefined}
                    className="moon-lightbox-print"
                    style={{ aspectRatio: `${img.width} / ${img.height}`, width: wide ? "100%" : `${(ratioOf(img) / CELL) * 100}%` }}
                  >
                    <img src={img.thumbSrc ?? img.src} alt="" width={img.width} height={img.height} draggable={false} decoding="async" />
                  </span>
                </span>
                {numbered && (
                  <span aria-hidden className="moon-lightbox-no">
                    <span className="tabular-nums">{i + 1}</span>
                    {img.title && <span className="truncate">{img.title}</span>}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <BaseDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (next) return setOpen(true);
          // the dialog closes at once and stays drawn until the print has flown home
          viewer.current?.close();
          setOpen(false);
        }}
        onOpenChangeComplete={(isOpen) => {
          if (isOpen) return;
          setLanding(false);
          const next = queued.current;
          queued.current = null;
          if (next === null) return onIndexChange?.(null);
          show(next);
          setOpen(true);
        }}
      >
        <BaseDialog.Portal>
          <Viewer
            ref={viewer}
            images={images}
            index={index}
            onIndex={show}
            reduced={reduced}
            frameOf={(i) => prints.current[i] ?? null}
            finalFocus={() => thumbs.current[indexRef.current] ?? true}
            onClosing={() => {
              setLanding(true);
              setOpen(false);
            }}
            onLanded={() => setLanding(false)}
          />
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </>
  );
}

type ViewerHandle = {
  /** Carry the print home. */
  close: () => void;
  /** Turn a landing print round and bring it back up. */
  reopen: () => void;
  /** Set a landing print down now. */
  finish: () => void;
};

type ViewerProps = {
  ref: React.Ref<ViewerHandle>;
  images: LightboxImage[];
  index: number;
  onIndex: (i: number) => void;
  reduced: boolean;
  frameOf: (i: number) => HTMLElement | null;
  finalFocus: () => HTMLElement | boolean;
  onClosing: () => void;
  onLanded: () => void;
};

function Viewer({ ref, images, index, onIndex, reduced, frameOf, finalFocus, onClosing, onLanded }: ViewerProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /** Base UI keeps the popup mounted while an animation runs on it; this inert one lasts until the print lands. */
  const keepAlive = useRef<Animation | null>(null);
  const unfollow = useRef<(() => void) | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<Size | null>(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const [flying, setFlying] = useState(true);
  const [zoom, setZoom] = useState<1 | 2>(1);
  const zoomAt = useRef<{ x: number; y: number } | null>(null);
  const [nav, setNav] = useState<{ dir: number; via: "pointer" | "keyboard" }>({ dir: 0, via: "pointer" });
  const [said, setSaid] = useState("");
  const flights = useRef<AnimationPlaybackControlsWithThen[]>([]);

  const flip: Flip = {
    x: useMotionValue(0),
    y: useMotionValue(0),
    scale: useMotionValue(1),
    opacity: useMotionValue(1),
    origin: useMotionValue("0px 0px"),
  };

  const image = images[index];
  const count = images.length;

  // Measure the stage and set where the print starts, before the first paint of the print.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const s = el.getBoundingClientRect();
    const size = { w: Math.round(s.width), h: Math.round(s.height) };
    const ratio = ratioOf(image);
    const fit = fitRect(size, ratio);
    const t = frameOf(index)?.getBoundingClientRect();
    if (reduced) {
      flip.opacity.set(0);
    } else if (t && solid(t, ratio)) {
      flip.origin.set("0px 0px");
      flip.x.set(t.left - (s.left + fit.x));
      flip.y.set(t.top - (s.top + fit.y));
      flip.scale.set(t.width / fit.w);
    } else {
      // not solid: grow from the thumbnail's side of the print
      const ox = t ? Math.min(Math.max(t.left + t.width / 2 - (s.left + fit.x), 0), fit.w) : fit.w / 2;
      const oy = t ? Math.min(Math.max(t.top + t.height / 2 - (s.top + fit.y), 0), fit.h) : fit.h / 2;
      flip.origin.set(`${Math.round(ox)}px ${Math.round(oy)}px`);
      flip.scale.set(0.94);
      flip.opacity.set(0);
    }
    setStage(size);
  }, []);

  // Then play the lift.
  useEffect(() => {
    if (!stage || closingRef.current) return;
    if (flights.current.length) return;
    const go = (mv: MotionValue<number>, to: number, t: Transition) => animate(mv, to, t);
    if (reduced) flights.current = [go(flip.opacity, 1, { duration: 0.12, ease: quiet })];
    else if (flip.opacity.get() === 0)
      flights.current = [go(flip.scale, 1, { duration: 0.52, ease: quiet }), go(flip.opacity, 1, { duration: 0.4, ease: quiet })];
    else flights.current = [go(flip.x, 0, lift), go(flip.y, 0, lift), go(flip.scale, 1, lift)];
    Promise.all(flights.current.map((f) => f.finished)).then(() => {
      if (!closingRef.current) setFlying(false);
    });
  }, [stage]);
  useEffect(() => () => unfollow.current?.(), []);

  // Keep the stage size current.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setStage((p) => (p && p.w === Math.round(r.width) && p.h === Math.round(r.height) ? p : { w: Math.round(r.width), h: Math.round(r.height) }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** The print is down: show its frame, then let the sheet go. */
  const finish = useCallback(() => {
    if (!closingRef.current) return;
    unfollow.current?.();
    onLanded();
    keepAlive.current?.finish();
  }, [onLanded]);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setFlying(true);
    setZoom(1);
    flights.current.forEach((f) => f.stop());
    onClosing();
    const el = stageRef.current;
    if (!el) return;
    // ends by itself if a flight never reports back, so the sheet is never stranded
    keepAlive.current = popupRef.current?.animate([{ visibility: "visible" }, { visibility: "visible" }], { duration: 1200 }) ?? null;
    // the page can scroll again already: the print follows the frame it is going to
    const x0 = window.scrollX;
    const y0 = window.scrollY;
    const follow = () => (el.style.translate = `${x0 - window.scrollX}px ${y0 - window.scrollY}px`);
    window.addEventListener("scroll", follow, { passive: true });
    unfollow.current = () => window.removeEventListener("scroll", follow);
    const s = el.getBoundingClientRect();
    const ratio = ratioOf(images[index]);
    const fit = fitRect({ w: Math.round(s.width), h: Math.round(s.height) }, ratio);
    const t = frameOf(index)?.getBoundingClientRect();
    // a grow that hasn't finished can't switch origin without a jump: it fades instead
    const canFly = !reduced && !!t && solid(t, ratio) && (flip.origin.get() === "0px 0px" || flip.scale.get() === 1);
    let anims: AnimationPlaybackControlsWithThen[];
    if (reduced) anims = [animate(flip.opacity, 0, { duration: 0.12, ease: quiet })];
    else if (canFly && t) {
      flip.origin.set("0px 0px");
      anims = [
        animate(flip.x, t.left - (s.left + fit.x), land),
        animate(flip.y, t.top - (s.top + fit.y), land),
        animate(flip.scale, t.width / fit.w, land),
        animate(flip.opacity, 1, { duration: 0.06 }),
      ];
    } else
      anims = [animate(flip.scale, Math.min(flip.scale.get(), 0.96), { duration: 0.3, ease: quiet }), animate(flip.opacity, 0, { duration: 0.3, ease: quiet })];
    flights.current = anims;
    Promise.all(anims.map((a) => a.finished)).then(() => flights.current === anims && finish());
  }, [finish, frameOf, images, index, onClosing, reduced, flip.opacity, flip.origin, flip.scale, flip.x, flip.y]);

  const reopen = useCallback(() => {
    if (!closingRef.current) return;
    closingRef.current = false;
    setClosing(false);
    keepAlive.current?.cancel();
    unfollow.current?.();
    if (stageRef.current) stageRef.current.style.translate = "";
    flights.current.forEach((f) => f.stop());
    const fade: Transition = { duration: reduced ? 0.12 : 0.4, ease: quiet };
    const anims = reduced
      ? [animate(flip.opacity, 1, fade)]
      : [animate(flip.x, 0, lift), animate(flip.y, 0, lift), animate(flip.scale, 1, lift), animate(flip.opacity, 1, fade)];
    flights.current = anims;
    Promise.all(anims.map((a) => a.finished)).then(() => flights.current === anims && setFlying(false));
  }, [reduced, flip.opacity, flip.scale, flip.x, flip.y]);

  useImperativeHandle(ref, () => ({ close, reopen, finish }), [close, reopen, finish]);

  const go = (to: number, via: "pointer" | "keyboard") => {
    if (closingRef.current || to < 0 || to >= count || to === index) return;
    setNav({ dir: Math.sign(to - index), via });
    setZoom(1);
    onIndex(to);
    const next = images[to];
    const t = `${to + 1} of ${count}. ${next.title ? `${next.title}. ` : ""}${next.alt}`;
    setSaid((p) => (p === t ? `${t} ` : t));
  };

  const setZoomFrom = (z: 1 | 2, at: { x: number; y: number } | null) => {
    if (closingRef.current) return;
    zoomAt.current = at;
    setZoom(z);
  };

  const fit = stage ? fitRect(stage, ratioOf(image)) : null;

  return (
    <BaseDialog.Popup
      ref={popupRef}
      data-slot="moon-lightbox"
      data-closing={closing ? "" : undefined}
      className="moon-lightbox"
      initialFocus={closeRef}
      finalFocus={finalFocus}
      onKeyDown={(e) => {
        if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === "ArrowLeft") go(index - 1, "keyboard");
        else if (e.key === "ArrowRight") go(index + 1, "keyboard");
        else if (e.key === "Home") go(0, "keyboard");
        else if (e.key === "End") go(count - 1, "keyboard");
        else return;
        e.preventDefault();
      }}
    >
      <span aria-hidden data-slot="moon-lightbox-ground" className="moon-lightbox-ground" />

      <header data-slot="moon-lightbox-bar" className="moon-lightbox-bar moon-lightbox-chrome">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="shrink-0 text-[13px]/[18px] text-muted-foreground tabular-nums">
            {index + 1} of {count}
          </span>
          <BaseDialog.Title className="min-w-0 truncate text-sm font-medium text-foreground">{image.title ?? `Image ${index + 1} of ${count}`}</BaseDialog.Title>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div role="group" aria-label="Zoom" data-slot="moon-lightbox-zoom" data-zoom={zoom} className="moon-lightbox-zoom">
            <span aria-hidden className="moon-lightbox-zoom-marker" />
            <button type="button" aria-pressed={zoom === 1} aria-label="Zoom 1×, fit" onClick={() => setZoomFrom(1, null)} className="moon-lightbox-zoom-option">
              1×
            </button>
            <button type="button" aria-pressed={zoom === 2} aria-label="Zoom 2×" onClick={() => setZoomFrom(2, null)} className="moon-lightbox-zoom-option">
              2×
            </button>
          </div>
          <BaseDialog.Close ref={closeRef} aria-label="Close" className="moon-lightbox-button moon-target">
            <X aria-hidden className="size-[18px]" strokeWidth={1.75} />
          </BaseDialog.Close>
        </div>
      </header>

      <button
        type="button"
        data-slot="moon-lightbox-prev"
        aria-label="Previous image"
        aria-disabled={index === 0 || undefined}
        onClick={() => go(index - 1, "pointer")}
        className="moon-lightbox-button moon-lightbox-prev moon-lightbox-chrome moon-target"
      >
        <ChevronLeft aria-hidden className="size-5" strokeWidth={1.75} />
      </button>

      <div
        ref={stageRef}
        data-slot="moon-lightbox-stage"
        data-flying={flying ? "" : undefined}
        data-zoomed={zoom === 2 ? "" : undefined}
        className="moon-lightbox-stage"
        onClick={(e) => {
          // a click on the bare sheet around the print puts it back
          if (e.target === e.currentTarget && zoom === 1) close();
        }}
      >
        {fit && (
          <AnimatePresence initial={false} custom={nav}>
            <Slide
              key={index}
              image={image}
              fit={fit}
              stage={stage!}
              flip={flip}
              zoom={zoom}
              zoomAt={zoomAt}
              onZoom={setZoomFrom}
              nav={nav}
              reduced={reduced}
              closing={closing}
            />
          </AnimatePresence>
        )}
      </div>

      <button
        type="button"
        data-slot="moon-lightbox-next"
        aria-label="Next image"
        aria-disabled={index === count - 1 || undefined}
        onClick={() => go(index + 1, "pointer")}
        className="moon-lightbox-button moon-lightbox-next moon-lightbox-chrome moon-target"
      >
        <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
      </button>

      <BaseDialog.Description data-slot="moon-lightbox-caption" className="moon-lightbox-caption moon-lightbox-chrome" render={<div />}>
        {image.caption ?? <span className="sr-only">{image.alt}</span>}
      </BaseDialog.Description>

      <span aria-live="polite" aria-atomic className="sr-only">
        {said}
      </span>
    </BaseDialog.Popup>
  );
}

type Nav = { dir: number; via: "pointer" | "keyboard" };

const slideVariants = {
  enter: ({ dir, via, reduced }: Nav & { reduced: boolean }) => (reduced || via === "keyboard" || !dir ? { opacity: 0, x: 0 } : { opacity: 0, x: 16 * dir }),
  center: ({ via, reduced }: Nav & { reduced: boolean }) => ({
    opacity: 1,
    x: 0,
    transition: reduced || via === "keyboard" ? { duration: 0.12, ease: quiet } : { x: { type: "spring", bounce: 0, visualDuration: 0.4 }, opacity: { duration: 0.4, ease: quiet } },
  }),
  exit: ({ dir, via, reduced }: Nav & { reduced: boolean }) =>
    reduced || via === "keyboard" || !dir
      ? { opacity: 0, transition: { duration: 0.1, ease: quiet } }
      : { opacity: 0, x: -12 * dir, transition: { duration: 0.22, ease: quiet } },
};

type SlideProps = {
  image: LightboxImage;
  fit: Rect;
  stage: Size;
  flip: Flip;
  zoom: 1 | 2;
  zoomAt: React.RefObject<{ x: number; y: number } | null>;
  onZoom: (z: 1 | 2, at: { x: number; y: number } | null) => void;
  nav: Nav;
  reduced: boolean;
  closing: boolean;
};

function Slide({ image, fit, stage, flip, zoom, zoomAt, onZoom, nav, reduced, closing }: SlideProps) {
  const scale = useMotionValue(1);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const zoomEl = useRef<HTMLDivElement>(null);

  // at 2× the print is twice its fitted size about its centre; it may pan until an edge meets the stage
  const bx = Math.max(0, fit.w - stage.w / 2);
  const by = Math.max(0, fit.h - stage.h / 2);
  const clampX = (v: number) => Math.min(bx, Math.max(-bx, v));
  const clampY = (v: number) => Math.min(by, Math.max(-by, v));

  useEffect(() => {
    const at = zoom === 2 ? zoomAt.current : null;
    const tx = zoom === 2 && at ? clampX(-at.x) : 0;
    const ty = zoom === 2 && at ? clampY(-at.y) : 0;
    if (reduced) {
      scale.set(zoom);
      px.set(tx);
      py.set(ty);
      return;
    }
    const t = closing ? land : zoomSpring;
    const a = [animate(scale, zoom, t), animate(px, tx, t), animate(py, ty, t)];
    return () => a.forEach((x) => x.stop());
  }, [zoom]);

  // a resize can shrink the bounds under a zoomed print
  useEffect(() => {
    if (zoom !== 2) return;
    px.set(clampX(px.get()));
    py.set(clampY(py.get()));
  }, [bx, by]);

  const rubber = (v: number, b: number) => (v > b ? b + (v - b) * 0.3 : v < -b ? -b + (v + b) * 0.3 : v);

  // let go: the print coasts on its release velocity (about 200 ms of it) and settles inside its bounds
  const settle = () => {
    const vx = px.getVelocity();
    const vy = py.getVelocity();
    const t = (v: number) => ({ type: "spring" as const, bounce: 0, visualDuration: 0.4, velocity: v });
    animate(px, clampX(px.get() + vx * 0.2), t(vx));
    animate(py, clampY(py.get() + vy * 0.2), t(vy));
  };

  const pan = (dx: number, dy: number) => {
    const t = reduced ? { duration: 0 } : { duration: 0.12, ease: quiet };
    if (dx) animate(px, clampX(px.get() + dx), t);
    if (dy) animate(py, clampY(py.get() + dy), t);
  };

  return (
    <motion.div
      data-slot="moon-lightbox-slide"
      className="moon-lightbox-slide"
      style={{ left: fit.x, top: fit.y, width: fit.w, height: fit.h }}
      custom={{ ...nav, reduced }}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
    >
      <motion.div
        data-slot="moon-lightbox-flip"
        className="moon-lightbox-flip"
        style={{ x: flip.x, y: flip.y, scale: flip.scale, opacity: flip.opacity, transformOrigin: flip.origin }}
      >
        <motion.div
          ref={zoomEl}
          data-slot="moon-lightbox-zoom-surface"
          data-zoom={zoom}
          className="moon-lightbox-zoom-surface"
          style={{ scale, x: px, y: py }}
          tabIndex={zoom === 2 ? 0 : -1}
          role={zoom === 2 ? "group" : undefined}
          aria-label={zoom === 2 ? `${image.alt}. Zoomed to 2×; arrow keys pan.` : undefined}
          onKeyDown={(e) => {
            if (zoom !== 2) return;
            const k = e.key;
            const step = e.shiftKey ? PAN_STEP * 3 : PAN_STEP;
            if (k === "ArrowLeft") pan(step, 0);
            else if (k === "ArrowRight") pan(-step, 0);
            else if (k === "ArrowUp") pan(0, step);
            else if (k === "ArrowDown") pan(0, -step);
            else return;
            e.preventDefault();
            e.stopPropagation();
          }}
          onPointerDown={(e) => {
            if (closing || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            px.stop();
            py.stop();
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: px.get(), py: py.get(), moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (!d.moved && Math.hypot(dx, dy) > 4) d.moved = true;
            if (zoom === 2 && d.moved) {
              px.set(rubber(d.px + dx, bx));
              py.set(rubber(d.py + dy, by));
            }
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.id !== e.pointerId) return;
            if (d.moved) {
              if (zoom === 2) settle();
              return;
            }
            if (zoom === 1) {
              // zoom in at the point that was clicked, measured on the unzoomed print
              const r = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width - 0.5) * fit.w;
              const y = ((e.clientY - r.top) / r.height - 0.5) * fit.h;
              onZoom(2, { x, y });
            } else onZoom(1, null);
          }}
          onPointerCancel={() => {
            drag.current = null;
            if (zoom === 2) settle();
          }}
        >
          <img src={image.src} alt={image.alt} width={image.width} height={image.height} draggable={false} className="moon-lightbox-image" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
