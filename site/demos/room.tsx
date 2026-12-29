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

/** Opens once, a moment after the reader arrives. `shown` says that they, and not the page, opened it. */
export function useArrival(open: () => void, delay = 500) {
  const theirs = useRef(false);
  const run = useRef(open);
  useEffect(() => {
    const t = window.setTimeout(() => !theirs.current && run.current(), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return theirs;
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
    const back = () => !theirs.current && (document.activeElement as HTMLElement | null)?.blur?.();
    const steps = [30, 90, 200, 320].map((ms) => window.setTimeout(back, ms));
    // a pointer comes to rest on one of the rows
    const rest = window.setTimeout(() => {
      if (theirs.current) return;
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
