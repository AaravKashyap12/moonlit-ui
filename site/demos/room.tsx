"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/*
 * A room for a part that opens over the page. It opens in here instead, and is
 * already open when the reader arrives, so the page shows the thing it is
 * about. It never takes the keyboard until the reader has opened it.
 */
export function Room({ className, roomRef, ...props }: React.ComponentProps<"div"> & { roomRef: (el: HTMLDivElement | null) => void }) {
  return <div ref={roomRef} data-room className={cn("relative w-full overflow-clip rounded-[14px] [contain:layout]", className)} {...props} />;
}

/** How far under its trigger a list may reach. */
const REACH = 300;

/**
 * Opens once, a moment after the reader arrives. The ref it gives back says that they, and not the page, opened it.
 *
 * What opens over the page takes the keyboard, and the browser brings whatever has the keyboard into view. So give
 * those `over`, the trigger: they wait until it is on the screen with room under it, and the page has been still.
 */
export function useArrival(open: () => void, delay = 500, over?: () => Element | null | undefined) {
  const theirs = useRef(false);
  const run = useRef({ open, over });
  useEffect(() => {
    const at = run.current.over?.();
    if (!at) {
      if (run.current.over) return;
      const t = window.setTimeout(() => !theirs.current && run.current.open(), delay);
      return () => clearTimeout(t);
    }
    let here = false, held = false, t = 0;
    const wait = () => {
      clearTimeout(t);
      if (here && !held) t = window.setTimeout(() => {
        // somebody is typing somewhere, or on their way by keyboard: it asks again when they have left. A button that was
        // pressed with the mouse keeps the focus too, and isn't that
        if (busy()) return;
        stop();
        if (!theirs.current) run.current.open();
      }, delay);
    };
    const touch = (e: Event) => ((held = e.type === "touchstart"), wait());
    // a preview in a frame is moved by the page round it
    const pages = [window, ...(window.parent === window ? [] : [window.parent])];
    const busy = () => pages.some((p) => { const on = p.document.activeElement; return !!on?.matches(":focus-visible") && on !== window.frameElement; });
    // the room a page keeps at its top is where the browser puts what it brings into view. A bare preview keeps none
    const top = document.querySelector("header") ? parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0 : 0;
    const eye = new IntersectionObserver(([e]) => ((here = e.isIntersecting), wait()), { threshold: 1, rootMargin: `-${top}px 0px -${REACH}px 0px` });
    const stop = () => {
      clearTimeout(t);
      eye.disconnect();
      for (const p of pages) {
        for (const type of ["scroll", "wheel", "keydown", "focusout"]) p.removeEventListener(type, wait);
        for (const type of ["touchstart", "touchend", "touchcancel"]) p.removeEventListener(type, touch);
      }
    };
    try {
      for (const p of pages) {
        for (const type of ["scroll", "wheel", "keydown", "focusout"]) p.addEventListener(type, wait, { passive: true });
        for (const type of ["touchstart", "touchend", "touchcancel"]) p.addEventListener(type, touch, { passive: true });
      }
    } catch {
      // framed by another site: it can't be asked, and what can't be known isn't opened
      pages.length = 1;
      return stop();
    }
    // a frame that is taken away never hears of it from React, and the page round it would keep all of it
    window.addEventListener("pagehide", stop);
    eye.observe(at);
    return () => (window.removeEventListener("pagehide", stop), stop());
  }, [delay]);
  return theirs;
}

/** Presses a trigger as a mouse does. A bare click() counts as a key: the list would take the keyboard before it has its place. */
export function press(el: Element | null | undefined) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const o = { bubbles: true, cancelable: true, detail: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 };
  for (const way of ["down", "up"]) {
    el.dispatchEvent(new PointerEvent(`pointer${way}`, { ...o, pointerType: "mouse" }));
    el.dispatchEvent(new MouseEvent(`mouse${way}`, o));
  }
  el.dispatchEvent(new MouseEvent("click", o));
}

/** Leaves the sheet alone when a press or the focus went to some other part of the page. */
export const elsewhere = (room: HTMLElement | null, details: { reason: string; event: Event }) =>
  details.reason === "focus-out" || (details.reason === "outside-press" && !room?.contains(details.event.target as Node));

/** Types into a field as a reader would, without taking the keyboard: the field hears every letter. */
export function typeInto(input: HTMLInputElement | null, text: string, every = 75, begun?: () => void, already = 0) {
  if (!input) return () => {};
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  const put = (v: string) => {
    set.call(input, v);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    put(text);
    begun?.();
    return () => {};
  }
  let n = already;
  const t = window.setInterval(() => {
    // the reader has taken over
    if (document.activeElement === input || n >= text.length) return clearInterval(t);
    put(text.slice(0, ++n));
    if (n === already + 1) begun?.();
  }, every);
  return () => clearInterval(t);
}

/**
 * For a list that opens over the page itself. Opened to be seen, it hands the keyboard straight back, and goes
 * as soon as the reader scrolls away.
 */
export function useShown(open: boolean, theirs: React.RefObject<boolean>, close: () => void, point?: () => Element | null | undefined) {
  const run = useRef({ close, point });
  useEffect(() => {
    run.current = { close, point };
  });
  useEffect(() => {
    if (!open || theirs.current) return;
    const y = window.scrollY;
    /** The reader's own place by now: a field, or wherever their keys have taken them, and not this list or its trigger. */
    const taken = (on: Element | null) => !!on?.matches(":focus-visible") && (!!on.closest("[role=dialog]") || !on.closest("[role=listbox], [role=menu], [aria-expanded=true]"));
    // it gives back what the list took, and nothing else
    const back = () => {
      const on = document.activeElement as HTMLElement | null;
      if (!theirs.current && on && !taken(on)) on.blur();
    };
    const steps = [30, 90, 200, 320].map((ms) => window.setTimeout(back, ms));
    // on a slow machine the list takes it later than that
    const onFocus = () => void steps.push(window.setTimeout(back, 30));
    document.addEventListener("focusin", onFocus);
    // a pointer comes to rest on one of the rows
    const rest = window.setTimeout(() => {
      if (theirs.current || taken(document.activeElement)) return;
      const row = run.current.point?.();
      for (const type of ["pointermove", "mousemove"]) row?.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", movementX: 1, movementY: 1 }));
      requestAnimationFrame(back);
    }, 560);
    // a real pointer on a row takes over from the pretend one
    const onMove = (e: PointerEvent) => {
      if (e.isTrusted && (e.target as Element | null)?.closest?.("[role=option], [role=menuitem]")) theirs.current = true;
    };
    window.addEventListener("pointermove", onMove, true);
    // some lists hold the page still while they are open; one the reader never asked for must not
    const go = () => !theirs.current && run.current.close();
    const onScroll = () => Math.abs(window.scrollY - y) > 48 && go();
    const onKey = (e: KeyboardEvent) => [" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"].includes(e.key) && go();
    window.addEventListener("wheel", go, { passive: true });
    window.addEventListener("touchmove", go, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      steps.forEach(clearTimeout);
      clearTimeout(rest);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("wheel", go);
      window.removeEventListener("touchmove", go);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, theirs]);
}

export function useRoom() {
  return useState<HTMLDivElement | null>(null);
}
