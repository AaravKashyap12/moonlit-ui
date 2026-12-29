"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { createContext, useContext, useEffect, useRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./popover.css";

/*
 * Popover that grows out of its trigger.
 *
 * The panel scales up from Base UI's --transform-origin, which sits at the tip
 * of its arrow, so it visibly comes out of the control that opened it. When the
 * panel meets the edge of its boundary and is shifted along it, the arrow is not
 * left behind at the centre: it slides along the panel's edge, frame for frame,
 * to stay aimed at the trigger, and the growth origin moves with it. If the
 * trigger is beyond the panel's rounded corner, the arrow fades rather than
 * pointing at nothing.
 *
 * With `movable` it can be pulled off. Take it by the grip and put it where it
 * isn't in the way: it stays open while you work, tied to its button by a line,
 * and lets go of nothing but its place. Drop it back near the button and it
 * takes its seat again. From the keyboard, the arrow keys move the grip.
 *
 * Opening from the keyboard skips the growth (an 80 ms fade); Escape closes at
 * once. Everything else settles: it is readable within 80 ms and comes to rest
 * over --moon-tempo-open; pointer closes let go over --moon-tempo-close.
 */

const LooseContext = createContext<React.RefObject<boolean> | null>(null);

/** Groups the trigger and the panel. Base UI Popover.Root props. */
export function Popover({ onOpenChange, ...props }: ComponentProps<typeof BasePopover.Root>) {
  /** Pulled off its button: only Escape, Done or the button itself puts it away. */
  const loose = useRef(false);
  return (
    <LooseContext value={loose}>
      <BasePopover.Root
        onOpenChange={(open, details) => {
          if (!open && loose.current && (details.reason === "outside-press" || details.reason === "focus-out")) return details.cancel();
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </LooseContext>
  );
}

/** The control that opens the panel. Render your own with `render={<Button />}`. */
export function PopoverTrigger({ className, ...props }: ComponentProps<typeof BasePopover.Trigger>) {
  return <BasePopover.Trigger data-slot="moon-popover-trigger" className={className} {...props} />;
}

export type PopoverContentProps = ComponentProps<typeof BasePopover.Popup> &
  Pick<
    ComponentProps<typeof BasePopover.Positioner>,
    "side" | "align" | "sideOffset" | "alignOffset" | "collisionPadding" | "collisionBoundary" | "collisionAvoidance" | "arrowPadding"
  > & {
    /** Show the arrow. On by default. */
    arrow?: boolean;
    /** Puts a grip at the top, to pull the panel out of the way of what it changes. */
    movable?: boolean;
    /** Opens already pulled this far from its place, in pixels. */
    defaultMoved?: { x: number; y: number };
    /** Where the panel is put, if not at the end of the page. */
    container?: ComponentProps<typeof BasePopover.Portal>["container"];
  };

/* ---- pulled off ---- */

/** This near its place it is taken to be going home. */
const HOME = 28;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const between = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));

/**
 * The grip, and the line back to the button. The line hangs a little, and swings as the panel is moved:
 * it is the one thing that says whose panel this is once it is away from its button.
 */
function Grip({ moved }: { moved?: { x: number; y: number } }) {
  const loose = useContext(LooseContext);
  const grip = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGPathElement>(null);
  const pin = useRef<SVGCircleElement>(null);
  const at = useRef({ x: 0, y: 0 });
  /** The middle of the line: where it is, and how fast it is going. */
  const bow = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const frame = useRef(0);
  const glide = useRef(0);
  const first = useRef(moved);

  const parts = () => {
    const popup = grip.current?.closest<HTMLElement>("[data-slot='moon-popover']");
    const button = popup?.id ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(popup.id)}"]`) : null;
    return popup && button ? { popup, button } : null;
  };
  /** Draws the line. Returns true while it is still swinging. */
  const draw = (swing: boolean) => {
    const p = parts();
    if (!p || !line.current || !pin.current) return false;
    const a = p.popup.getBoundingClientRect();
    const b = p.button.getBoundingClientRect();
    const scale = a.width / p.popup.offsetWidth || 1;
    const c = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
    // from the nearest edge of the button to the nearest edge of the panel, clear of its corners
    const s = { x: between(c.x, b.left + 10, b.right - 10), y: between(c.y, b.top, b.bottom) };
    const e = { x: between(s.x, a.left + 18, a.right - 18), y: between(s.y, a.top + 18, a.bottom - 18) };
    if (e.x > a.left + 18 && e.x < a.right - 18) e.y = s.y < c.y ? a.top : a.bottom;
    else e.x = s.x < c.x ? a.left : a.right;
    const away = Math.hypot(e.x - s.x, e.y - s.y);
    const rest = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 + Math.min(34, away * 0.22) };
    const m = bow.current;
    if (!swing) Object.assign(m, rest, { vx: 0, vy: 0 });
    else {
      m.vx = (m.vx + (rest.x - m.x) * 0.055) * 0.86;
      m.vy = (m.vy + (rest.y - m.y) * 0.055) * 0.86;
      m.x += m.vx;
      m.y += m.vy;
    }
    const l = (q: { x: number; y: number }) => `${((q.x - a.left) / scale).toFixed(1)} ${((q.y - a.top) / scale).toFixed(1)}`;
    line.current.setAttribute("d", `M${l(s)}Q${l(m)} ${l(e)}`);
    const [x, y] = l(s).split(" ");
    pin.current.setAttribute("cx", x);
    pin.current.setAttribute("cy", y);
    return Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(rest.x - m.x) + Math.abs(rest.y - m.y) > 0.4;
  };
  const swing = () => {
    if (calm()) return void draw(false);
    cancelAnimationFrame(frame.current);
    const step = () => {
      if (draw(true)) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  /** Puts the panel `x`, `y` from its place, kept inside the window. */
  const put = (x: number, y: number) => {
    const p = parts();
    if (!p) return;
    const r = p.popup.getBoundingClientRect();
    const home = { x: r.left - at.current.x, y: r.top - at.current.y };
    // kept inside the window, or inside the element it was put in
    const frame = p.popup.closest(".moon-popover-positioner")?.parentElement?.parentElement;
    const f = frame && frame !== document.body ? frame.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    at.current = {
      x: between(x, Math.max(0, f.left) + 8 - home.x, Math.min(innerWidth, f.right) - 8 - r.width - home.x),
      y: between(y, Math.max(0, f.top) + 8 - home.y, Math.min(innerHeight, f.bottom) - 8 - r.height - home.y),
    };
    p.popup.style.translate = `${at.current.x}px ${at.current.y}px`;
    const off = Math.hypot(at.current.x, at.current.y) > 6;
    if (off && !loose?.current) draw(false);
    if (loose) loose.current = off;
    p.popup.toggleAttribute("data-loose", off);
    swing();
  };
  /** Carries it there, quickly at first and slowly to rest. */
  const carry = (x: number, y: number) => {
    cancelAnimationFrame(glide.current);
    if (calm()) return put(x, y);
    const from = { ...at.current };
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 620);
      const q = 1 - (1 - k) ** 4;
      put(from.x + (x - from.x) * q, from.y + (y - from.y) * q);
      if (k < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const m = first.current;
    const t = m ? window.setTimeout(() => carry(m.x, m.y), 420) : 0;
    const again = () => draw(false);
    window.addEventListener("resize", again);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(glide.current);
      window.removeEventListener("resize", again);
      if (loose) loose.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <svg aria-hidden data-slot="moon-popover-line" className="moon-popover-line">
        <path ref={line} />
        <circle ref={pin} r="2.5" />
      </svg>
      <button
        ref={grip}
        type="button"
        data-slot="moon-popover-grip"
        aria-label="Move this panel. Use the arrow keys; Home puts it back."
        className="moon-popover-grip"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          cancelAnimationFrame(glide.current);
          const start = { x: e.clientX - at.current.x, y: e.clientY - at.current.y };
          const el = e.currentTarget;
          // let go outside the window, a mouse may not say so: with no button down, nothing is being held
          const move = (m: PointerEvent) => (m.buttons ? put(m.clientX - start.x, m.clientY - start.y) : end());
          const end = () => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerup", end);
            el.removeEventListener("pointercancel", end);
            // or the next press, wherever it is, still belongs to the grip
            if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
            if (Math.hypot(at.current.x, at.current.y) < HOME) carry(0, 0);
          };
          el.addEventListener("pointermove", move);
          el.addEventListener("pointerup", end);
          el.addEventListener("pointercancel", end);
        }}
        onDoubleClick={() => carry(0, 0)}
        onKeyDown={(e) => {
          const by = e.shiftKey ? 64 : 16;
          const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
          if (!step && e.key !== "Home") return;
          e.preventDefault();
          if (step) put(at.current.x + step[0], at.current.y + step[1]);
          else carry(0, 0);
        }}
      />
    </>
  );
}

/**
 * The panel: portal, positioner, arrow and popup. Focus moves into it on open
 * and returns to the trigger on close; Escape and an outside press dismiss it.
 */
export function PopoverContent({
  side = "bottom",
  align = "center",
  sideOffset = 10,
  alignOffset,
  collisionPadding = 8,
  collisionBoundary,
  collisionAvoidance,
  arrowPadding = 14,
  arrow = true,
  movable,
  defaultMoved,
  container,
  className,
  children,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal container={container}>
      <BasePopover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={collisionBoundary}
        collisionAvoidance={collisionAvoidance}
        arrowPadding={arrowPadding}
        className="moon-popover-positioner"
      >
        <BasePopover.Popup data-slot="moon-popover" className={cn("moon-popover-popup", className)} {...props}>
          {arrow && (
            <BasePopover.Arrow data-slot="moon-popover-arrow" className="moon-popover-arrow">
              <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden>
                {/* the fill covers the panel's hairline where the two meet */}
                <path className="moon-popover-arrow-fill" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5V10H0Z" />
                <path className="moon-popover-arrow-rule" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5" />
              </svg>
            </BasePopover.Arrow>
          )}
          {movable && <Grip moved={defaultMoved} />}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

/** The panel's heading; labels the popup for assistive technology. */
export function PopoverTitle({ className, ...props }: ComponentProps<typeof BasePopover.Title>) {
  return <BasePopover.Title data-slot="moon-popover-title" className={cn("text-sm font-medium text-foreground", className)} {...props} />;
}

/** A short line under the title; describes the popup for assistive technology. */
export function PopoverDescription({ className, ...props }: ComponentProps<typeof BasePopover.Description>) {
  return <BasePopover.Description data-slot="moon-popover-description" className={cn("text-[13px]/[18px] text-muted-foreground", className)} {...props} />;
}

/** Closes the panel. Render your own with `render={<Button />}`. */
export function PopoverClose(props: ComponentProps<typeof BasePopover.Close>) {
  return <BasePopover.Close data-slot="moon-popover-close" {...props} />;
}
