"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./pagination.css";

/*
 * Pagination, numbered like folios on a counter.
 *
 * The row has a fixed number of slots, so nothing you might click next ever
 * moves. One marker glides to the current page on a spring (no bounce,
 * 420 ms). When the visible range shifts, the slots stay put and their
 * numbers roll like a counter: up when you go forward, down when you go
 * back, each slot by its own change (the old number rolls off over 300 ms as the new
 * one rises under it on the same spring, with a 2 px blur clearing). In the middle of a
 * long range the marker stays still and only the numbers roll.
 *
 * The fore-edge. A number says nothing about what is on its page, so give
 * `describe` and the pages are also drawn below as the edge of a book, one
 * line to a page. Run along it and it says what each page holds, like the guide
 * words at the head of a dictionary; let go to turn there. After a jump a
 * ribbon stays in the page you came from, so there is always a way back.
 *
 * Previous and Next, and the page numbers, press on pointerdown (scale .97,
 * 160 ms) and ease back up in 260 ms: the library's one press. Keyboard paging
 * moves the marker at once and the numbers only crossfade (100 ms); reduced
 * motion does the same for every input.
 */

type Slot = number | "gap";

/** The visible slots: always the same count once there are more pages than fit. */
export function paginationSlots(page: number, total: number, siblings = 1, boundaries = 1): Slot[] {
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const count = boundaries * 2 + siblings * 2 + 3;
  if (total <= count) return range(1, total);
  const leftGap = page - siblings > boundaries + 2;
  const rightGap = page + siblings < total - boundaries - 1;
  if (!leftGap) return [...range(1, count - boundaries - 1), "gap", ...range(total - boundaries + 1, total)];
  if (!rightGap) return [...range(1, boundaries), "gap", ...range(total - (count - boundaries - 1) + 1, total)];
  return [...range(1, boundaries), "gap", ...range(page - siblings, page + siblings), "gap", ...range(total - boundaries + 1, total)];
}

const GLIDE = { type: "spring", visualDuration: 0.42, bounce: 0 } as const;
const QUIET = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
const TURN = [0.5, 0, 0.12, 1] as const; // --moon-ease-turn: the old number is still there as it sets off

export type PaginationProps = {
  /** Number of pages. */
  total: number;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Pages shown either side of the current one, where there is room for them. */
  siblings?: number;
  /** Pages always shown at each end. */
  boundaries?: number;
  /** Render links instead of buttons. Clicks still call onPageChange. */
  getHref?: (page: number) => string;
  /** Visible labels for the step buttons; they collapse to icons below 640 px. */
  labels?: { previous?: string; next?: string };
  /**
   * What is on a page, in a few words: “Harbour & Lane to Kiln Studio”, “2 to 9 November”. It is also what turns
   * on the fore-edge under the numbers.
   */
  describe?: (page: number) => string;
  /** Makes the control inert, for previews. */
  inert?: boolean;
  className?: string;
  "aria-label"?: string;
};

/**
 * Page navigation: a nav landmark with numbered pages, aria-current on the current one, and
 * Previous/Next. A single marker glides to the current page; when the range shifts, the numbers
 * roll in place like a counter.
 */
export function Pagination({
  total,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  siblings = 1,
  boundaries = 1,
  getHref,
  labels,
  describe,
  inert,
  className,
  "aria-label": ariaLabel = "Pagination",
}: PaginationProps) {
  const [own, setOwn] = useState(defaultPage);
  const page = Math.min(Math.max(1, pageProp ?? own), Math.max(1, total));
  const reduce = useReducedMotion();
  const via = useRef<"pointer" | "keyboard">("pointer");
  const [instant, setInstant] = useState(false);

  // with less room there are fewer numbers beside the current one, never a row that runs out of its box
  const nav = useRef<HTMLElement>(null);
  const [near, setNear] = useState(siblings);
  useLayoutEffect(() => {
    const el = nav.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const look = () => {
      const air = getComputedStyle(box);
      const room = box.clientWidth - parseFloat(air.paddingLeft) - parseFloat(air.paddingRight);
      const slot = el.querySelector<HTMLElement>(".moon-pg-slot")?.offsetWidth ?? 0;
      const steps = [...el.querySelectorAll<HTMLElement>(".moon-pg-step")].reduce((n, s) => n + s.offsetWidth + 6, 0);
      let n = siblings;
      while (n > 0 && Math.min(total, boundaries * 2 + n * 2 + 3) * (slot + 2) + steps > room + 2) n--;
      setNear(n);
    };
    look();
    const ro = new ResizeObserver(look);
    ro.observe(box);
    return () => ro.disconnect();
  }, [siblings, boundaries, total]);
  const slots = paginationSlots(page, total, near, boundaries);
  const current = slots.indexOf(page);

  // Roll direction per slot, fixed when that slot's content changes (so re-renders mid-roll
  // never turn it around): a number rolls by its own change; a gap by the page's direction.
  const signature = slots.join(",");
  const last = useRef<{ page: number; signature: string; slots: Slot[]; dirs: number[] }>({ page, signature, slots, dirs: [] });
  if (last.current.signature !== signature) {
    const prev = last.current;
    const pageDir = Math.sign(page - prev.page) || 1;
    const dirs = slots.map((s, i) => {
      const o = prev.slots[i];
      if (o === s) return prev.dirs[i] ?? 1;
      if (typeof s === "number" && typeof o === "number") return Math.sign(s - o);
      return pageDir;
    });
    last.current = { page, signature, slots, dirs };
  }
  const dirs = last.current.dirs;

  // a ribbon stays in the page a jump was made from, whoever made it; a different list has no place to go back to
  const [ribbon, setRibbon] = useState<number | null>(null);
  const [seen, setSeen] = useState({ page, total });
  if (seen.page !== page || seen.total !== total) {
    setSeen({ page, total });
    if (seen.total !== total) setRibbon(null);
    else if (Math.abs(seen.page - page) > 1) setRibbon(seen.page);
  }
  const go = (p: number) => {
    const next = Math.min(Math.max(1, p), total);
    if (next === page) return;
    setInstant(via.current === "keyboard");
    if (pageProp === undefined) setOwn(next);
    onPageChange?.(next);
  };

  // marker position, measured in layout units so a scaled preview does not throw it off
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const li = listRef.current?.children[current] as HTMLElement | undefined;
    if (!li) return setMarker(null);
    const next = { x: li.offsetLeft, w: li.offsetWidth };
    setMarker((m) => (m && m.x === next.x && m.w === next.w ? m : next));
  }, [current, signature]);

  // keyboard users stay on the page they chose, even when its number rolls to another slot
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    listRef.current?.querySelector<HTMLElement>("[aria-current='page']")?.focus();
  }, [page]);

  const still = instant || !!reduce;
  const digits = String(total).length;
  const Step = getHref ? "a" : "button";
  const Page = getHref ? "a" : "button";

  // aria-disabled rather than disabled, so a keyboard user paging to the end keeps focus here
  const stepProps = (to: number, disabled: boolean) => ({
    ...(getHref ? { href: disabled ? undefined : getHref(to) } : { type: "button" as const }),
    "aria-disabled": disabled || undefined,
    onClick: (e: React.MouseEvent) => {
      if (disabled) return e.preventDefault();
      go(to);
    },
  });

  const row = (
    <nav
      ref={nav}
      aria-label={ariaLabel}
      data-slot="moon-pagination"
      inert={inert || undefined}
      className={cn("moon-pagination", !describe && className)}
      style={{ "--pg-digits": digits } as React.CSSProperties}
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" || e.key === " ") via.current = "keyboard";
      }}
      onPointerDownCapture={() => (via.current = "pointer")}
    >
      <Step data-slot="moon-pagination-previous" className="moon-pg-step" aria-label={labels?.previous ?? "Previous page"} {...stepProps(page - 1, page <= 1)}>
        <ChevronLeft aria-hidden className="moon-pg-chevron" />
        <span aria-hidden className="moon-pg-step-label">
          {labels?.previous ?? "Previous"}
        </span>
      </Step>

      <ul ref={listRef} className="moon-pg-list" data-instant={instant ? "" : undefined}>
        {slots.map((s, i) => {
          const isCurrent = s === page;
          return (
            <li key={i} className="moon-pg-slot" data-current={isCurrent ? "" : undefined} aria-hidden={s === "gap" || undefined}>
              <span aria-hidden className="moon-pg-roll">
                <AnimatePresence initial={false} custom={dirs[i]}>
                  <motion.span
                    key={String(s)}
                    custom={dirs[i]}
                    className="moon-pg-num"
                    variants={still ? fade : roll}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {s === "gap" ? "…" : s}
                  </motion.span>
                </AnimatePresence>
              </span>
              {s !== "gap" && (
                <Page
                  data-slot="moon-pagination-page"
                  className="moon-pg-hit"
                  aria-label={`Page ${s}`}
                  aria-current={isCurrent ? "page" : undefined}
                  {...(getHref ? { href: getHref(s) } : { type: "button" as const })}
                  onClick={() => {
                    if (via.current === "keyboard") refocus.current = true;
                    go(s);
                  }}
                />
              )}
            </li>
          );
        })}
        {marker && (
          <motion.li
            aria-hidden
            className="moon-pg-marker"
            initial={false}
            style={{ width: marker.w }}
            animate={{ x: marker.x }}
            transition={still ? { duration: 0 } : GLIDE}
          />
        )}
      </ul>

      <Step data-slot="moon-pagination-next" className="moon-pg-step" aria-label={labels?.next ?? "Next page"} {...stepProps(page + 1, page >= total)}>
        <span aria-hidden className="moon-pg-step-label">
          {labels?.next ?? "Next"}
        </span>
        <ChevronRight aria-hidden className="moon-pg-chevron" />
      </Step>
    </nav>
  );
  if (!describe || total < 2) return row;
  return (
    <div data-slot="moon-pagination-book" className={cn("moon-pg-book", className)}>
      {row}
      <ForeEdge total={total} page={page} ribbon={ribbon === page ? null : ribbon} describe={describe} onGo={go} via={via} inert={inert} />
    </div>
  );
}

/** More lines than this would run together; past it, one line stands for several pages. */
const MOST = 96;

type ForeEdgeProps = {
  total: number;
  page: number;
  ribbon: number | null;
  describe: (page: number) => string;
  onGo: (page: number) => void;
  via: React.RefObject<"pointer" | "keyboard">;
  inert?: boolean;
};

/** The edge of the book: a line to a page, and what is on the one under the pointer. */
function ForeEdge({ total, page, ribbon, describe, onGo, via, inert }: ForeEdgeProps) {
  const [over, setOver] = useState<number | null>(null);
  const edge = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const lines = Math.min(total, MOST);
  const lineOf = (p: number) => (total === 1 ? 0 : ((p - 1) / (total - 1)) * (lines - 1));
  const shown = over ?? page;
  const at = lineOf(shown);

  // the words stand over their page, and stop at the ends of the book
  useLayoutEffect(() => {
    const e = edge.current;
    const p = said.current;
    if (!e || !p) return;
    const place = () => {
      const x = (at / Math.max(1, lines - 1)) * e.offsetWidth;
      p.style.translate = `${Math.max(0, Math.min(e.offsetWidth - p.offsetWidth, x - p.offsetWidth / 2))}px 0`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(e);
    ro.observe(p);
    return () => ro.disconnect();
  }, [at, lines, shown]);

  const pageAt = (e: React.PointerEvent) => {
    const r = edge.current!.getBoundingClientRect();
    const rtl = getComputedStyle(edge.current!).direction === "rtl";
    const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    return Math.round((rtl ? 1 - k : k) * (total - 1)) + 1;
  };

  return (
    <div data-slot="moon-pagination-edge" className="moon-pg-edge" inert={inert || undefined}>
      <div
        ref={edge}
        role="slider"
        tabIndex={0}
        aria-label="Turn to a page"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={page}
        aria-valuetext={`Page ${page}, ${describe(page)}`}
        className="moon-pg-lines"
        data-over={over !== null || undefined}
        style={{ "--at": at } as React.CSSProperties}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          via.current = "pointer";
          setOver(pageAt(e));
        }}
        onPointerMove={(e) => {
          const held = e.currentTarget.hasPointerCapture(e.pointerId);
          // let go outside the window, a mouse may not say so: with no button down, nothing is being held
          if (held && !e.buttons) {
            e.currentTarget.releasePointerCapture(e.pointerId);
            setOver(null);
          } else if (held || e.pointerType === "mouse") setOver(pageAt(e));
        }}
        onPointerUp={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          onGo(pageAt(e));
          if (e.pointerType !== "mouse") setOver(null);
        }}
        onPointerLeave={(e) => !e.currentTarget.hasPointerCapture(e.pointerId) && setOver(null)}
        onPointerCancel={() => setOver(null)}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: Math.ceil(total / 10), PageDown: -Math.ceil(total / 10) }[e.key];
          const to = e.key === "Home" ? 1 : e.key === "End" ? total : by ? page + by : null;
          if (to === null) return;
          e.preventDefault();
          via.current = "keyboard";
          onGo(to);
        }}
      >
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} data-here={Math.round(lineOf(page)) === i || undefined} style={{ "--i": i } as React.CSSProperties} />
        ))}
        {ribbon !== null && (
          <svg key={ribbon} aria-hidden className="moon-pg-ribbon" viewBox="0 0 7 20" style={{ insetInlineStart: `${(lineOf(ribbon) / Math.max(1, lines - 1)) * 100}%` }}>
            <path d="M.5 0h6v19l-3-3.4L.5 19Z" />
          </svg>
        )}
      </div>
      <p ref={said} aria-hidden className="moon-pg-said">
        <span className="tabular-nums">{shown}</span>
        <span className="truncate">{describe(shown)}</span>
        {shown === ribbon && <span className="moon-pg-was">where you were</span>}
      </p>
    </div>
  );
}

const roll: Variants = {
  enter: (dir: number) => ({ y: dir < 0 ? "-75%" : "75%", opacity: 0, filter: "blur(2px)" }),
  center: { y: "0%", opacity: 1, filter: "blur(0px)", transition: { y: GLIDE, opacity: { duration: 0.4, ease: QUIET }, filter: { duration: 0.4, ease: QUIET } } },
  exit: (dir: number) => ({
    y: dir < 0 ? "75%" : "-75%",
    opacity: 0,
    filter: "blur(2px)",
    transition: { y: GLIDE, opacity: { duration: 0.3, ease: TURN }, filter: { duration: 0.3, ease: TURN } },
  }),
};

const fade: Variants = {
  enter: { y: "0%", opacity: 0, filter: "blur(0px)" },
  center: { y: "0%", opacity: 1, filter: "blur(0px)", transition: { duration: 0.1 } },
  exit: { y: "0%", opacity: 0, filter: "blur(0px)", transition: { duration: 0.08 } },
};
