"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tabs.css";

/*
 * Tabs, set with an ink block.
 *
 * A block of ink glides under the labels on a soft spring (--moon-ease-glide, nearly
 * there in 300 ms and at rest by 700) and the letters invert exactly where it
 * passes. The inversion is not a blend mode:
 * a still layer of ink, holding an aria-hidden copy of the labels in paper
 * colour, sits over the whole row, and a clip-path reveals only the block.
 * Nothing inside the layer moves, so the copy is registered to the device
 * pixel on every frame, and the block can be interrupted at any point.
 *
 * One piece: put the panels in TabsPages and they lie side by side on a single
 * strip. Swipe the page and the ink goes with it, the letters turning over
 * exactly at its edge; take hold of the ink and the page comes along. Every
 * page stays as it was left, down to what was typed in it.
 *
 * Tabs answer on pointerdown. Pointer changes glide the block and crossfade
 * the panels; keyboard changes move the block at once and only fade the
 * panel (100 ms). Under reduced motion the block moves at once and panels
 * only fade.
 */

type Variant = "block" | "underline";
/** `segmented` is the old name for `block` and is kept so existing code keeps working. */
type VariantProp = Variant | "segmented";

const VariantContext = createContext<Variant>("block");
/** True inside the block's label copy, where TabsTab renders a plain span. */
const GhostContext = createContext(false);

export type TabsProps = React.ComponentProps<typeof BaseTabs.Root> & {
  /** `block` (default) is the ink block; `underline` is a quiet 1.5 px rule. */
  variant?: VariantProp;
};

/**
 * Tabs root. Pair with TabsList, TabsTab and TabsPanel.
 * The ink block inverts the labels beneath it; keyboard changes are immediate.
 */
export function Tabs({ className, variant = "block", ...props }: TabsProps) {
  const v: Variant = variant === "underline" ? "underline" : "block";
  return (
    <VariantContext.Provider value={v}>
      <BaseTabs.Root data-slot="moon-tabs" data-variant={v} className={cn("flex flex-col gap-4", className)} {...props} />
    </VariantContext.Provider>
  );
}

const listClass: Record<Variant, string> = {
  block: "w-fit gap-0.5 rounded-[10px] p-[3px]",
  underline: "gap-5 border-b",
};

/** Says which ends of the row have more tabs past them, so they can fade out there. */
function markMore(list: HTMLElement) {
  // from the tabs themselves: their touch areas reach past them and would count as more
  const box = list.getBoundingClientRect();
  const tabs = [...list.querySelectorAll(":scope > [data-slot='moon-tabs-tab']")].map((t) => t.getBoundingClientRect());
  const left = tabs.some((t) => t.left < box.left - 2);
  const right = tabs.some((t) => t.right > box.right + 2);
  const [start, end] = getComputedStyle(list).direction === "rtl" ? [right, left] : [left, right];
  if (start || end) list.dataset.more = start && end ? "both" : start ? "start" : "end";
  else delete list.dataset.more;
}

/** The row of tabs. Arrow keys select immediately (`activateOnFocus` defaults to true). */
export function TabsList({
  className,
  children,
  activateOnFocus = true,
  onKeyDown,
  onPointerDown,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  const variant = useContext(VariantContext);
  const listRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  // Seat each label copy exactly over its real tab (layout values, so a scaled
  // ancestor such as a catalogue thumbnail does not throw it off).
  const sync = useCallback(() => {
    const list = listRef.current;
    const ghost = ghostRef.current;
    if (!list) return;
    markMore(list);
    if (!ghost) {
      list.style.setProperty("--tabs-scroll-width", `${list.scrollWidth}px`);
      return;
    }
    const tabs = list.querySelectorAll<HTMLElement>(":scope > [data-slot='moon-tabs-tab']");
    const copies = ghost.querySelectorAll<HTMLElement>(":scope > [data-slot='moon-tabs-tab-copy']");
    // Sub-pixel rects, divided by any ancestor scale (a catalogue thumbnail).
    // The scale comes from the computed width, not offsetWidth: offsetWidth is
    // rounded to a whole pixel, and that 0.1% error was enough to drop the
    // copy's baseline a device pixel below the real labels.
    const listRect = list.getBoundingClientRect();
    const layoutWidth = parseFloat(getComputedStyle(list).width);
    const scale = layoutWidth ? listRect.width / layoutWidth : 1;
    // the ink layer spans the whole scrollable row
    list.style.setProperty("--tabs-scroll-width", `${list.scrollWidth}px`);
    copies.forEach((copy, i) => {
      const tab = tabs[i];
      if (!tab) return;
      const r = tab.getBoundingClientRect();
      copy.style.left = `${(r.left - listRect.left) / scale + list.scrollLeft - list.clientLeft}px`;
      copy.style.top = `${(r.top - listRect.top) / scale + list.scrollTop - list.clientTop}px`;
      copy.style.width = `${r.width / scale}px`;
      copy.style.height = `${r.height / scale}px`;
    });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const onScroll = () => markMore(list);
    list.addEventListener("scroll", onScroll, { passive: true });
    return () => list.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(sync);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // re-seat the copies when a label changes size (fonts loading, new tabs)
    const ro = new ResizeObserver(sync);
    const watch = () => {
      ro.disconnect();
      ro.observe(list);
      list.querySelectorAll(":scope > [data-slot='moon-tabs-tab']").forEach((t) => ro.observe(t));
    };
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(list, { childList: true });
    // enable travel only after the first placement, so nothing slides in on load
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [sync]);

  return (
    <BaseTabs.List
      ref={listRef}
      data-slot="moon-tabs-list"
      data-variant={variant}
      data-ready={ready ? "" : undefined}
      activateOnFocus={activateOnFocus}
      onKeyDown={(e) => {
        // keyboard: the block moves at once and the panel only fades
        e.currentTarget.setAttribute("data-instant", "");
        e.currentTarget.closest("[data-slot='moon-tabs']")?.setAttribute("data-instant", "");
        onKeyDown?.(e);
      }}
      onPointerDown={(e) => {
        e.currentTarget.removeAttribute("data-instant");
        e.currentTarget.closest("[data-slot='moon-tabs']")?.removeAttribute("data-instant");
        onPointerDown?.(e);
      }}
      className={cn(
        // overflow-y stays hidden: the 44 px touch areas must not make the row scroll vertically
        "relative z-0 flex max-w-full items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none]",
        listClass[variant],
        className,
      )}
      {...props}
    >
      {children}
      {variant === "block" ? (
        <BaseTabs.Indicator data-slot="moon-tabs-indicator" className="moon-tabs-ink-block" aria-hidden>
          <span ref={ghostRef} data-slot="moon-tabs-indicator-copy" className="moon-tabs-ink-copy">
            <GhostContext.Provider value>{children}</GhostContext.Provider>
          </span>
        </BaseTabs.Indicator>
      ) : (
        <BaseTabs.Indicator data-slot="moon-tabs-indicator" className="moon-tabs-underline" />
      )}
    </BaseTabs.List>
  );
}

const tabClass = cn(
  "inline-flex shrink-0 items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap select-none [&_svg]:size-4 [&_svg]:shrink-0",
);

export type TabsTabProps = React.ComponentProps<typeof BaseTabs.Tab>;

/** One tab. Its label is mirrored in paper colour inside the ink block. Answers on pointerdown. */
export function TabsTab({ className, children, onPointerDown, ...props }: TabsTabProps) {
  const variant = useContext(VariantContext);
  const ghost = useContext(GhostContext);
  // on touch screens block tabs grow to 38 px, so the row is a full 44 px target
  const sizing = cn(variant === "block" && "h-7 rounded-[7px] px-3 pointer-coarse:h-[38px]", variant === "underline" && "h-9 pointer-coarse:h-11");

  if (ghost) {
    return (
      <span
        data-slot="moon-tabs-tab-copy"
        data-disabled={props.disabled ? "" : undefined}
        className={cn(tabClass, sizing, "absolute text-background data-disabled:opacity-50", className)}
      >
        {typeof children === "function" ? null : children}
      </span>
    );
  }

  return (
    <BaseTabs.Tab
      data-slot="moon-tabs-tab"
      className={cn(
        tabClass,
        sizing,
        "moon-target text-muted-foreground outline-none",
        "transition-[color,background-color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:text-foreground hover:duration-(--moon-tempo-hover) data-active:text-foreground",
        variant === "block" && "hover:not-data-active:bg-foreground/[0.04]",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring data-disabled:pointer-events-none data-disabled:opacity-50",
        variant === "block" && "focus-visible:outline-offset-1",
        variant === "underline" && "focus-visible:rounded-sm focus-visible:outline-offset-[-2px]",
        className,
      )}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        // Answer on press, not release. With activateOnFocus (the default),
        // focusing selects; Chrome already focuses buttons on press, Safari
        // does not. Touch keeps click, so a swipe across a scrolling row
        // never selects.
        // focusVisible: false keeps the ring for the keyboard only.
        if (!e.defaultPrevented && e.button === 0 && e.pointerType !== "touch" && !props.disabled)
          e.currentTarget.focus({ focusVisible: false } as FocusOptions);
      }}
      {...props}
    >
      {children}
    </BaseTabs.Tab>
  );
}

/** True inside TabsPages, where every panel stays on the strip. */
const PagesContext = createContext(false);

/** A tab's panel. */
export function TabsPanel({ className, keepMounted, ...props }: React.ComponentProps<typeof BaseTabs.Panel>) {
  const paged = useContext(PagesContext);
  return (
    <BaseTabs.Panel
      data-slot="moon-tabs-panel"
      keepMounted={paged || keepMounted}
      // on the strip a page that isn't in view is out of sight, not gone; TabsPages makes it inert
      render={paged ? (p) => <div {...p} hidden={false} /> : undefined}
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lays the panels side by side and ties them to the ink. It scrolls natively, so a swipe has the phone's own
 * feel; the ink is drawn from wherever the strip is. Put the TabsPanels inside it, in the order of their tabs.
 */
export function TabsPages({ className, children, ...props }: React.ComponentProps<"div">) {
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = strip.current;
    const root = el?.closest<HTMLElement>("[data-slot='moon-tabs']");
    const list = root?.querySelector<HTMLElement>("[data-slot='moon-tabs-list']");
    if (!el || !root || !list) return;
    const tabs = () => [...list.querySelectorAll<HTMLElement>(":scope > [data-slot='moon-tabs-tab']")];
    const pages = () => [...el.querySelectorAll<HTMLElement>(":scope > [data-slot='moon-tabs-panel']")];
    const ink = () => list.querySelector<HTMLElement>("[data-slot='moon-tabs-indicator']");
    const active = () => Math.max(0, tabs().findIndex((t) => t.hasAttribute("data-active")));
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const width = () => el.clientWidth || 1;
    const where = () => (el.scrollLeft * rtl) / width();
    let frame = 0;
    /** The strip is being carried by us, not by a hand. */
    let carried = false;
    let held = false;
    let rest = 0;
    /** A swipe is under way, and this is how far it has got. */
    let swiped: number | null = null;
    let finger = false;

    /** Draws the ink and the height for a place on the strip, which may be between two pages. */
    const draw = (at: number) => {
      const t = tabs();
      const p = pages();
      const i = Math.max(0, Math.min(p.length - 1, Math.floor(at)));
      const j = Math.min(p.length - 1, i + 1);
      const k = Math.max(0, Math.min(1, at - i));
      if (!p[i]) return;
      el.style.height = `${p[i].offsetHeight + (p[j].offsetHeight - p[i].offsetHeight) * k}px`;
      const mark = ink();
      if (!mark || !t[i] || !t[j]) return;
      if (k === 0 && !held) {
        mark.style.removeProperty("clip-path");
        mark.style.removeProperty("transition");
        return;
      }
      const mix = (a: number, b: number) => a + (b - a) * k;
      const l = mix(t[i].offsetLeft, t[j].offsetLeft);
      const w = mix(t[i].offsetWidth, t[j].offsetWidth);
      const flat = mark.classList.contains("moon-tabs-underline");
      const top = flat ? 0 : t[i].offsetTop;
      const foot = flat ? 0 : mark.offsetHeight - t[i].offsetTop - t[i].offsetHeight;
      mark.style.transition = "none";
      mark.style.clipPath = `inset(${top}px ${mark.offsetWidth - l - w}px ${foot}px ${l}px round ${flat ? 1 : 7}px)`;
    };

    const carry = (to: number, quick = false) => {
      cancelAnimationFrame(frame);
      const from = where();
      const done = () => {
        carried = false;
        el.style.removeProperty("scroll-snap-type");
        el.scrollLeft = to * width() * rtl;
        draw(to);
      };
      if (quick || calm() || Math.abs(to - from) < 0.002) return done();
      carried = true;
      // the snapping would pull against it
      el.style.scrollSnapType = "none";
      const t0 = performance.now();
      const step = (t: number) => {
        const u = Math.min(1, (t - t0) / 560);
        const at = from + (to - from) * (1 - (1 - u) ** 4);
        el.scrollLeft = at * width() * rtl;
        draw(at);
        if (u < 1) frame = requestAnimationFrame(step);
        else done();
      };
      frame = requestAnimationFrame(step);
    };

    const settle = () => {
      // held still halfway, the page is still in the hand
      if (finger) return;
      swiped = null;
      if (carried || held) return;
      const to = Math.round(where());
      const tab = tabs()[to];
      const open = tab && !tab.hasAttribute("data-disabled");
      if (open && to !== active()) tab.click();
      // the snapping was off for the end of this swipe: it is taken the rest of the way. Nor is a tab that is off a place to stop
      if (!open || el.style.scrollSnapType) carry(open ? to : active());
    };
    const onScroll = () => {
      if (carried) return;
      swiped = where();
      draw(swiped);
      clearTimeout(rest);
      rest = window.setTimeout(settle, 110);
    };
    const onTouch = (e: TouchEvent) => {
      finger = e.touches.length > 0;
      if (finger || swiped === null) return;
      clearTimeout(rest);
      rest = window.setTimeout(settle, 110);
    };

    // a tab was chosen: the strip goes there. Off the page it can't be reached by the keyboard or read out
    const mark = () => pages().forEach((p, i) => (p.inert = i !== active()));
    const watch = new MutationObserver(() => {
      mark();
      const to = active();
      if (Math.round(where()) !== to || Math.abs(where() - to) > 0.01) carry(to, list.hasAttribute("data-instant"));
    });
    watch.observe(list, { subtree: true, attributes: true, attributeFilter: ["data-active"] });

    // the ink is a handle: hold it, and the page comes along
    let grab: { x: number; at: number; far: number } | null = null;
    const middle = (i: number) => {
      const t = tabs()[i];
      return t.offsetLeft + t.offsetWidth / 2;
    };
    const down = (e: PointerEvent) => {
      const i = active();
      if (e.button !== 0 || e.pointerType === "touch" || !tabs()[i]?.contains(e.target as Node)) return;
      grab = { x: e.clientX, at: i, far: 0 };
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      // let go outside the window, a mouse may not say so
      if (!e.buttons) return up();
      grab.far = Math.max(grab.far, Math.abs(e.clientX - grab.x));
      if (grab.far < 5) return;
      if (!held) {
        held = true;
        cancelAnimationFrame(frame);
        carried = false;
        el.style.scrollSnapType = "none";
        list.dataset.held = "";
      }
      const n = tabs().length;
      const x = middle(grab.at) + e.clientX - grab.x;
      let at = x <= middle(0) ? 0 : n - 1;
      for (let i = 0; i < n - 1; i++) if (x >= middle(i) && x < middle(i + 1)) at = i + (x - middle(i)) / (middle(i + 1) - middle(i));
      el.scrollLeft = at * width() * rtl;
      draw(at);
    };
    const up = () => {
      if (held) {
        const to = Math.round(where());
        held = false;
        delete list.dataset.held;
        const tab = tabs()[to];
        const open = tab && !tab.hasAttribute("data-disabled");
        carry(open ? to : active());
        if (open && to !== active()) tab.click();
      }
      grab = null;
    };

    const touches = ["touchstart", "touchend", "touchcancel"] as const;
    el.addEventListener("scroll", onScroll, { passive: true });
    touches.forEach((t) => el.addEventListener(t, onTouch, { passive: true }));
    list.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    mark();
    carry(active(), true);
    // the strip changes height as it is swiped; only a new width moves the pages from under it
    let wide = width();
    const ro = new ResizeObserver(() => {
      if (carried || held) return;
      if (width() === wide) return draw(where());
      wide = width();
      // a taller page can bring a scrollbar with it, and that is a new width in the middle of a swipe
      if (swiped === null) return carry(active(), true);
      el.style.scrollSnapType = "none";
      el.scrollLeft = swiped * wide * rtl;
    });
    ro.observe(el);
    pages().forEach((p) => ro.observe(p));
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      watch.disconnect();
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
      touches.forEach((t) => el.removeEventListener(t, onTouch));
      list.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);
  return (
    <PagesContext value>
      <div ref={strip} data-slot="moon-tabs-pages" tabIndex={-1} className={cn("moon-tabs-pages", className)} {...props}>
        {children}
      </div>
    </PagesContext>
  );
}
