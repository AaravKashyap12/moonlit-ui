"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Catalogue } from "@/site/demos/folio";
import { Moonlight } from "@/site/home/moonlight";

/*
 * The pamphlet the page opens with. It comes up over the fold, is carried to
 * the middle of the window, and opens once, on the page where the moon turns
 * out to be a lantern. That is all the page asks of it: it is held only long
 * enough for the cover to lie down, and the rest is left to be turned by hand.
 * The turn is the component's own: scrolling only says which page to be at, so
 * the paper keeps its weight.
 *
 * `--book`, the width of its cover, comes from the hero (hero-frame.tsx).
 *
 * The scroll is never taken over. The pamphlet is `sticky`, and the way on is
 * always one more flick.
 */

/** How far through the hold each turn starts, and the page it goes to. The cover lifts just before the pamphlet comes to rest. */
const TURNS: [at: number, page: number][] = [
  [-Infinity, 1],
  [-0.25, 2],
];
/** A phone shows one page at a time, so there it opens straight to the lantern. */
const LANTERN = 3;

export function Opening() {
  const track = useRef<HTMLDivElement>(null);
  const held = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const step = useRef(0);

  useEffect(() => {
    const el = track.current;
    const hold = held.current;
    if (!el || !hold) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const top = parseFloat(getComputedStyle(hold).top) || 0;
      const r = el.getBoundingClientRect();
      const room = r.height - hold.offsetHeight;
      const p = room > 0 ? (top - r.top) / room : 0;
      let i = 0;
      while (i + 1 < TURNS.length && p >= TURNS[i + 1][0]) i++;
      // only a line that is crossed turns a page, so one turned by hand is left alone
      if (i !== step.current) {
        step.current = i;
        setPage(i && innerWidth < 640 ? LANTERN : TURNS[i][1]);
      }
    };
    const on = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, []);

  return (
    <div ref={track} id="folio" className="relative h-[calc(var(--pamphlet)+62svh)] [--pamphlet:calc(var(--book)*1.535)] max-sm:[--pamphlet:560px]">
      <div ref={held} className="isolate sticky top-[max(72px,calc(50svh-var(--pamphlet)/2+6px))]">
        <Moonlight lit={page === 1} />
        {/* two pages, and the room folio.css leaves beside them */}
        <div className="mx-auto w-full max-w-[calc(var(--book)/0.46+32px)] px-4">
          <Catalogue maxPageWidth={430} page={page} onPageChange={setPage} controls={false} />
        </div>
        <p className="mx-auto mt-6 flex w-fit flex-wrap items-baseline justify-center gap-x-5 px-6 text-center font-editorial text-[17px] leading-6 text-muted-foreground max-sm:mt-4">
          <span className="text-balance italic">Folio. Take a corner and turn the rest yourself.</span>
          <a href="/components/folio" className="group/get inline-flex items-center gap-1.5 text-foreground">
            <span className="link-ink">Get the component</span>
            <ArrowRight aria-hidden className="size-3.5 drift group-hover/get:translate-x-0.5" />
          </a>
        </p>
      </div>
    </div>
  );
}
