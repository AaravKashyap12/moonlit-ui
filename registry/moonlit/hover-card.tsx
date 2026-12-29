"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { AnimationPlaybackControls } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./hover-card.css";

/*
 * Link preview: a hover card that rises out of the link.
 *
 * After a short wait for intent (500 ms), a card with the page's title, domain
 * and an excerpt rises a few pixels out of the link and clears from a 2 px blur.
 * Inside a HoverCardGroup every link shares one card: once it is open, moving to
 * another link opens nothing new. The same card glides there on a spring, its
 * sheet stretches to the new height while the bottom edge stays by the link, and
 * the text crossfades, so the eye never has to find it again.
 *
 * It shows the line that matters. Give a preview the `line` the link is about
 * and the card becomes a window on that page at that line: the words around it
 * are quiet and a pen underlines the line itself. The link then lands on it too,
 * with the browser's own text links (#:~:text=), so a reader never has to hunt.
 *
 * Keyboard focus opens it after the same wait, without the rise (an 80 ms fade),
 * and focus moving to another link moves the card at once. Escape dismisses it.
 * The link stays an ordinary link: the card is a preview, never the only way in,
 * and on touch, where there is no hover, the link simply navigates.
 */

export type LinkPreviewData = {
  /** The linked page's title. */
  title: string;
  /** Where it lives, such as "eyeondesign.aiga.org". */
  domain: string;
  /** Two or three sentences from the page. Clamped to three lines. Not shown when there is a `line`. */
  excerpt?: string;
  /** Optional source line, such as "Essay · 6 min read". */
  meta?: string;
  /**
   * The words on that page the link is about, exactly as they are written there. They are underlined in the
   * card, and the link scrolls to them. `before` and `after` are the words on either side.
   */
  line?: string;
  before?: string;
  after?: string;
};

/** The address of a line on a page. A long one is found by its first and last words. */
export function linkToLine(href: string, line: string) {
  const words = line.trim().split(/\s+/);
  const say = (w: string[]) => encodeURIComponent(w.join(" ")).replace(/-/g, "%2D");
  const text = words.length > 10 ? `${say(words.slice(0, 4))},${say(words.slice(-4))}` : say(words);
  return `${href}${href.includes("#") ? "" : "#"}:~:text=${text}`;
}

export type HoverCardSide = "top" | "bottom";

/** Last input, so a keyboard move snaps while a pointer move glides. */
let lastInput: "keyboard" | "pointer" = "pointer";
if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => (lastInput = "keyboard"), true);
  window.addEventListener("pointerdown", () => (lastInput = "pointer"), true);
  window.addEventListener("pointermove", (e) => e.pointerType === "mouse" && (lastInput = "pointer"), true);
}

/** The glide between links: on-screen movement, no bounce. A card is larger than a tooltip, so a little longer. */
const GLIDE = { type: "spring", visualDuration: 0.42, bounce: 0 } as const;
/** --moon-tempo-swap, as a spring; the leaving text overlaps it. */
const SWAP_IN = { type: "spring", visualDuration: 0.4, bounce: 0 } as const;
/** --moon-tempo-close on --moon-ease-quiet. */
const SWAP_OUT = { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } as const;

/** The leaving text follows the input of the move that replaced it; AnimatePresence's custom reaches it. */
const SWAP_EXIT = {
  exit: (snap: boolean) =>
    snap
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: SWAP_OUT },
};

/** The site's own letter: W for en.wikipedia.org, not E. */
const letterOf = (domain: string) => {
  const names = domain.replace(/^www\./, "").split(".");
  return (names.length > 2 && names[0].length < 3 ? names[1] : names[0]).charAt(0);
};

/** The card's face: domain, title, excerpt and an optional source line. */
export function HoverCardFace({ preview, className }: { preview: LinkPreviewData; className?: string }) {
  return (
    <div data-slot="moon-hover-card-face" className={cn("moon-hovercard-face", className)}>
      <p className="moon-hovercard-domain">
        <span aria-hidden className="moon-hovercard-mark">
          {letterOf(preview.domain)}
        </span>
        <span className="truncate">{preview.domain}</span>
      </p>
      <p className="moon-hovercard-title">{preview.title}</p>
      {preview.line ? (
        <p className="moon-hovercard-window">
          {preview.before && <span className="moon-hovercard-around">{preview.before} </span>}
          <span data-slot="moon-hover-card-line" className="moon-hovercard-line">
            {preview.line}
          </span>
          {preview.after && <span className="moon-hovercard-around"> {preview.after}</span>}
        </p>
      ) : (
        <p className="moon-hovercard-excerpt">{preview.excerpt}</p>
      )}
      {preview.meta && <p className="moon-hovercard-meta">{preview.meta}</p>}
    </div>
  );
}

type CardProps = {
  side: HoverCardSide;
  sideOffset?: number;
  className?: string;
  /** Changes when the card moves to another link; the card glides and the text crossfades. */
  contentKey?: string;
  /** -1, 0 or 1: which side the new text arrives from. */
  direction?: number;
  children: ReactNode;
};

/** Portal, positioner and the card. Glides between links when the content key changes while open. */
function Card({ side, sideOffset = 8, className, contentKey = "only", direction = 0, children }: CardProps) {
  const reduced = useReducedMotion() ?? false;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const [positioner, setPositioner] = useState<HTMLDivElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const surface = useRef<HTMLSpanElement | null>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const flights = useRef<AnimationPlaybackControls[]>([]);
  const last = useRef<DOMRect | null>(null);
  const lastSize = useRef<{ w: number; h: number } | null>(null);
  // Only a move to another link glides; Base UI placing the card for the first time does not.
  const armed = useRef(0);
  const prevKey = useRef(contentKey);
  useLayoutEffect(() => {
    if (prevKey.current === contentKey) return;
    prevKey.current = contentKey;
    armed.current = performance.now();
  }, [contentKey]);

  // Written straight to the elements: no React render per frame.
  useEffect(() => {
    const write = () => {
      if (popup.current) popup.current.style.transform = `translate3d(${x.get()}px, ${y.get()}px, 0)`;
    };
    const writeSurface = () => {
      const s = surface.current;
      const c = content.current;
      if (!s || !c) return;
      const a = sx.get();
      const b = sy.get();
      s.style.transform = a === 1 && b === 1 ? "" : `scale(${a}, ${b})`;
      // the text never shows outside the sheet while the sheet is still stretching
      c.style.clipPath =
        a === 1 && b === 1 ? "" : `inset(0 ${Math.max(0, s.offsetWidth * (1 - a))}px ${Math.max(0, s.offsetHeight * (1 - b))}px 0 round 14px)`;
    };
    const subs = [x.on("change", write), y.on("change", write), sx.on("change", writeSurface), sy.on("change", writeSurface)];
    return () => subs.forEach((u) => u());
  }, [x, y, sx, sy]);

  const run = useCallback((fn: () => AnimationPlaybackControls[]) => {
    flights.current.forEach((f) => f.stop());
    flights.current = fn();
  }, []);

  // FLIP: when Base UI moves the card to another link, keep it where it was and spring it home.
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
      // Base UI may place the card more than once for one move (the link's box, then the hovered
      // line of a wrapped link), so every placement inside the window is carried by the glide.
      if (performance.now() - armed.current > 300) return;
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

  // The sheet stretches from its old size to the new one, pinned top-left like the glide above,
  // so with the card above a link its bottom edge stays put while the top finds its new height.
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
      animate(sx, 1, GLIDE);
      animate(sy, 1, GLIDE);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [positioner, reduced, sx, sy]);

  // Read at render time: the capture-phase listeners have already recorded this change's input.
  const snap = reduced || lastInput === "keyboard";

  return (
    <PreviewCard.Portal>
      <PreviewCard.Positioner ref={setPositioner} side={side} sideOffset={sideOffset} collisionPadding={12} className="moon-hovercard-positioner">
        <PreviewCard.Popup ref={popup} data-slot="moon-hover-card" data-keyboard={snap ? "" : undefined} className={cn("moon-hovercard-popup", className)}>
          <span ref={surface} aria-hidden className="moon-hovercard-surface" />
          <div ref={content} className="moon-hovercard-content">
            <AnimatePresence mode="popLayout" initial={false} custom={snap}>
              <motion.div
                key={contentKey}
                custom={snap}
                variants={SWAP_EXIT}
                initial={snap ? false : { opacity: 0, x: direction * 6, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: SWAP_IN, transitionEnd: { filter: "none" } }}
                exit="exit"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  );
}

type Payload = { id: string; preview: LinkPreviewData; el: () => HTMLElement | null };
type GroupCtx = { handle: ReturnType<typeof PreviewCard.createHandle<Payload>> };
const GroupContext = createContext<GroupCtx | null>(null);

export type HoverCardGroupProps = {
  /** Where the card sits. `top` by default, so it rises out of the link; it flips near the edge. */
  side?: HoverCardSide;
  className?: string;
  children: ReactNode;
};

/**
 * Links inside share one card. After the first opens, moving to another link
 * opens nothing new: the card glides there and its text crossfades.
 * Renders no element of its own, so it can wrap inline prose.
 */
export function HoverCardGroup({ side = "top", className, children }: HoverCardGroupProps) {
  const [handle] = useState(() => PreviewCard.createHandle<Payload>());
  const ctx = useMemo(() => ({ handle }), [handle]);
  const prev = useRef<{ id: string; x: number } | null>(null);
  return (
    <GroupContext.Provider value={ctx}>
      {children}
      <PreviewCard.Root handle={handle}>
        {({ payload }) => {
          if (!payload) return null;
          // Which side the new text arrives from: the side the card is coming from.
          const r = payload.el()?.getBoundingClientRect();
          let direction = 0;
          if (r && prev.current && prev.current.id !== payload.id) direction = Math.sign(r.x - prev.current.x);
          if (r) prev.current = { id: payload.id, x: r.x };
          return (
            <Card side={side} contentKey={payload.id} direction={direction} className={className}>
              <HoverCardFace preview={payload.preview} />
            </Card>
          );
        }}
      </PreviewCard.Root>
    </GroupContext.Provider>
  );
}

export type HoverCardLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  /** What the card shows. */
  preview: LinkPreviewData;
  /** Wait before opening on hover or focus, ms. */
  delay?: number;
  /** Wait before closing once the pointer leaves, ms. */
  closeDelay?: number;
  /** Where the card sits when the link is not in a HoverCardGroup. */
  side?: HoverCardSide;
};

/**
 * A link with a preview card. On its own it has its own card; inside a
 * HoverCardGroup it shares the group's.
 */
export function HoverCardLink({ href, preview, delay = 500, closeDelay = 200, side = "top", className, children, ...props }: HoverCardLinkProps) {
  const group = useContext(GroupContext);
  const ref = useRef<HTMLAnchorElement | null>(null);
  const { title, domain, excerpt, meta, line } = preview;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const payload = useMemo<Payload>(() => ({ id: href, preview, el: () => ref.current }), [href, title, domain, excerpt, meta, line]);
  const trigger = (
    <PreviewCard.Trigger
      ref={ref}
      href={line ? linkToLine(href, line) : href}
      handle={group?.handle}
      payload={group ? payload : undefined}
      delay={delay}
      closeDelay={closeDelay}
      data-slot="moon-hover-card-link"
      className={cn("moon-hovercard-link", className)}
      {...props}
    >
      {children}
    </PreviewCard.Trigger>
  );
  if (group) return trigger;
  return (
    <PreviewCard.Root>
      {trigger}
      <Card side={side}>
        <HoverCardFace preview={preview} />
      </Card>
    </PreviewCard.Root>
  );
}
