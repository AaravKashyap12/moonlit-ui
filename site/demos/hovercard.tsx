"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { HoverCardGroup, HoverCardLink, type LinkPreviewData } from "@/registry/moonlit/hover-card";
import { useArrival } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/hovercard";

/** Real pages and their real words, so that the link lands on the line it showed. */
const WIKI = { domain: "en.wikipedia.org", meta: "Wikipedia, CC BY-SA 4.0" };
const notes = {
  coated: {
    ...WIKI,
    title: "Coated paper",
    before: "Coated paper is paper that has been coated with a mixture of materials or a polymer",
    line: "to impart certain qualities to the paper, including weight, surface gloss, smoothness, or reduced ink absorbency.",
  },
  registration: {
    ...WIKI,
    title: "Printing registration",
    before: "With proper registration,",
    line: "there will be no white space, out of margin colors, or confusing overlap of images in the print.",
    after: "To help line the colors up correctly, a registration system is necessary.",
  },
  saddle: {
    ...WIKI,
    title: "Saddle stitch stapler",
    before: "Saddle staplers are bookbinding tools",
    line: "designed to insert staples into the spine (saddle) of folded printed matter such as booklets, catalogues, brochures, and manuals.",
  },
} satisfies Record<string, LinkPreviewData>;
const page = (name: string) => ({ href: `https://en.wikipedia.org/wiki/${name}`, target: "_blank", rel: "noopener" });

const papers = {
  uncoated: {
    title: "Why uncoated paper prints warmer",
    domain: "papernotes.example",
    excerpt:
      "Without a coating the fibres drink the ink. Dots spread a little, edges soften, and the same black sits a shade warmer and quieter than it does on gloss.",
    meta: "Note, 4 min read",
  },
  registration: {
    title: "Registration marks, and what they’re for",
    domain: "pressroom.example",
    excerpt: "Every plate prints the same small target in the margin. When the targets sit exactly on top of each other, the colours are in register.",
    meta: "Guide, 6 min read",
  },
  grain: {
    title: "Grain direction for folded work",
    domain: "bindery.example",
    excerpt:
      "Paper folds cleanly along its grain and cracks across it. For a book, the grain should run parallel to the spine so the pages turn flat and the cover doesn’t bow.",
    meta: "Handbook, chapter 3",
  },
  stick: {
    title: "A short history of the composing stick",
    domain: "typecase.example",
    excerpt: "The compositor’s hand tool for setting a line of metal type, letter by letter, upside down and right to left.",
    meta: "Essay, 9 min read",
  },
} satisfies Record<string, LinkPreviewData>;

function Prose() {
  const article = useRef<HTMLElement>(null);
  // shown once on the first link; the pointer takes over the moment it moves
  useArrival(() => {
    const link = article.current?.querySelector("a");
    if (!link) return;
    const r = link.getBoundingClientRect();
    const at = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerType: "mouse" };
    for (const type of ["pointerenter", "pointerover", "mouseenter", "mouseover", "pointermove", "mousemove"]) link.dispatchEvent(new PointerEvent(type, at));
    // and it goes as soon as the page is scrolled
    window.addEventListener("scroll", () => {
      for (const type of ["pointerleave", "mouseleave", "mouseout"]) link.dispatchEvent(new PointerEvent(type, { bubbles: type === "mouseout", pointerType: "mouse", relatedTarget: document.body }));
    }, { once: true, passive: true });
  }, 400);
  return (
    <div className="min-h-[440px] sm:pt-[200px]">
      <article ref={article} className="mx-auto w-full max-w-[520px] rounded-[14px] bg-card px-6 py-6 shadow-(--moon-elevation-sheet)">
        <h3 className="text-lg font-medium tracking-[-0.01em] text-foreground">Forty-eight pages, two colours</h3>
        <HoverCardGroup>
          <p className="mt-2 text-[16px] leading-[28px] text-foreground text-pretty">
            We kept away from{" "}
            <HoverCardLink {...page("Coated_paper")} preview={notes.coated}>
              coated paper
            </HoverCardLink>
            : a catalogue you write in should take a pen. The pressman checked{" "}
            <HoverCardLink {...page("Printing_registration")} preview={notes.registration}>
              registration
            </HoverCardLink>{" "}
            on every fiftieth sheet, and on Friday the whole run was folded and{" "}
            <HoverCardLink {...page("Saddle_stitch_stapler")} preview={notes.saddle}>
              saddle-stitched
            </HoverCardLink>
            .
          </p>
        </HoverCardGroup>
      </article>
    </div>
  );
}

const reading = [papers.stick, papers.registration, papers.uncoated, papers.grain];

function List() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <p className="px-5 pt-4 pb-2 text-sm font-medium text-foreground">Further reading</p>
      <HoverCardGroup>
        <ol className="divide-y">
          {reading.map((n, i) => (
            <li key={n.domain} className="flex items-baseline gap-3 px-5 py-3">
              <span className="w-4 shrink-0 text-[13px] text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="min-w-0">
                <HoverCardLink href={`#${n.domain}`} preview={n} className="text-sm">
                  {n.title}
                </HoverCardLink>
                <span className="mt-0.5 block text-[13px]/[18px] text-muted-foreground">{n.domain}</span>
              </span>
            </li>
          ))}
        </ol>
      </HoverCardGroup>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "list" ? <List /> : <Prose />;
}

/* ---- Tile: one card glides from link to link and its text crossfades ---- */

const tileLinks = [
  ["stock", papers.uncoated],
  ["register", papers.registration],
  ["grain", papers.grain],
] as const;

function Tile({ run }: { run: number }) {
  const reduced = useReducedMotion() ?? false;
  const [at, setAt] = useState(0);
  const links = useRef<(HTMLSpanElement | null)[]>([]);
  const x = useMotionValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (run) setAt((a) => (a + 1) % tileLinks.length);
  }, [run]);
  useLayoutEffect(() => {
    const l = links.current[at];
    if (!l) return;
    const to = Math.round(Math.min(260 - 196, Math.max(0, l.offsetLeft + l.offsetWidth / 2 - 98)));
    if (first.current || reduced) {
      first.current = false;
      x.jump(to);
      return;
    }
    const c = animate(x, to, { type: "spring", visualDuration: 0.42, bounce: 0 });
    return () => c.stop();
  }, [at, reduced, x]);
  const [, n] = tileLinks[at]!;
  return (
    <div className="relative w-[260px] pt-[98px]">
      <motion.div className="absolute top-0 left-0 w-[196px]" style={{ x }}>
        <span aria-hidden className="moon-hovercard-surface" />
        <div className="relative overflow-hidden px-3 py-2.5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={n.domain}
              initial={reduced ? false : { opacity: 0, x: 6, filter: "blur(2px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: { type: "spring", visualDuration: 0.4, bounce: 0 } }}
              exit={{ opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } }}
            >
              <p className="moon-hovercard-domain text-[10px]">
                <span aria-hidden className="moon-hovercard-mark">
                  {n.domain.charAt(0)}
                </span>
                <span className="truncate">{n.domain}</span>
              </p>
              <p className="mt-1.5 truncate text-[13px]/[18px] font-medium text-foreground">{n.title}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{n.excerpt}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
      <p className="text-center text-sm text-foreground">
        {tileLinks.map(([word], i) => (
          <span key={word}>
            {i > 0 && (i === tileLinks.length - 1 ? " and " : ", ")}
            <span ref={(e) => void (links.current[i] = e)} className="moon-hovercard-link" data-popup-open={i === at ? "" : undefined}>
              {word}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "list" ? reading : [papers.uncoated, papers.registration, papers.grain];
  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3 rounded-lg border border-gray-200 bg-white p-5 text-sm text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
      {items.map((n) => (
        <span key={n.domain} className="group relative w-fit">
          <a href={`#${n.domain}`} className="text-blue-600 underline dark:text-blue-400">
            {n.title}
          </a>
          <span className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden w-64 rounded-md border border-gray-200 bg-white p-3 shadow-lg group-hover:block dark:border-gray-800 dark:bg-gray-900">
            <span className="block font-medium">{n.title}</span>
            <span className="mt-1 block text-xs text-gray-500">{n.excerpt}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };
