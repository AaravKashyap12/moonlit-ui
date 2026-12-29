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

export function useRoom() {
  return useState<HTMLDivElement | null>(null);
}
