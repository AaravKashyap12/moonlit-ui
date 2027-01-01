"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/* What the dropdown menu and the context menu share beside what a row answers (menu-row.tsx): how a row lies, and the rule beside it. */

/** One 2 px ink rule beside the highlighted row. Put it first in a `position: relative` popup whose rows get `data-highlighted`. */
export function MenuGuide(props: React.ComponentProps<"span">) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const guide = ref.current;
    const popup = guide?.parentElement;
    if (!guide || !popup) return;
    let viaKeys = false;
    const onKey = () => (viaKeys = true);
    const onPointer = () => (viaKeys = false);
    popup.addEventListener("keydown", onKey, true);
    popup.addEventListener("pointermove", onPointer, true);

    const place = () => {
      const row = popup.querySelector<HTMLElement>("[data-highlighted]");
      if (!row) {
        guide.style.opacity = "0";
        return;
      }
      guide.dataset.tone = row.dataset.variant === "destructive" ? "destructive" : "default";
      const y = `0 ${row.offsetTop + 7}px`;
      const h = `${Math.max(row.offsetHeight - 14, 8)}px`;
      // snap for keys and arrive in place; a guide still inked from the last row glides from there
      const snap = viaKeys || Number(getComputedStyle(guide).opacity) < 0.02;
      if (snap) {
        guide.style.transition = "none";
        guide.style.opacity = viaKeys ? "1" : "0";
      }
      guide.style.translate = y;
      guide.style.height = h;
      if (snap) {
        void guide.offsetHeight;
        guide.style.transition = "";
      }
      guide.style.opacity = "1";
    };

    const observer = new MutationObserver(place);
    observer.observe(popup, { subtree: true, attributes: true, attributeFilter: ["data-highlighted"] });
    place();
    return () => {
      observer.disconnect();
      popup.removeEventListener("keydown", onKey, true);
      popup.removeEventListener("pointermove", onPointer, true);
    };
  }, []);

  return <span ref={ref} aria-hidden {...props} />;
}

/** How a row lies in a menu. */
export const menuItem = cn(
  // a long label wraps and its row grows with it
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none pointer-coarse:min-h-11",
  "data-highlighted:bg-foreground/[0.045] data-popup-open:bg-foreground/[0.045]",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
);
