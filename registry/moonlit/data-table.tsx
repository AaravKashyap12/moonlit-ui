"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "./checkbox";
import "./moonlit.css";
import "./skeleton.css";
import "./data-table.css";

/*
 * Data table, with sorting you can follow.
 *
 * A plain semantic <table>. One small chevron marks the sorted column; it glides
 * between headers on a spring and turns over for the direction, so there is never
 * more than one marker on screen. When the order changes, every row slides from
 * where it was to where it now is (FLIP), all together, so the eye can follow a value. Rows never jump: a new sort that interrupts a
 * moving row picks it up from where it is on screen.
 *
 * Numbers are tabular and right-aligned; totals sit under a double ledger rule.
 * Hovering lights the row and the column under the pointer.
 *
 * Rows can be ticked. The totals under the rule then add up the ticked rows only,
 * and a pen joins those rows, down the margin, to their sum: the way you would
 * tot up a few lines of a ledger. A bar below acts on them.
 */

export type SortDirection = "ascending" | "descending";
export type DataTableSort = { column: string; direction: SortDirection };
type SortValue = string | number | Date | null | undefined;

export type DataTableColumn<T> = {
  /** Stable id. Also read as `row[key]` when there is no `value` or `cell`. */
  key: string;
  header: React.ReactNode;
  /** Plain-text name for announcements, when `header` is not a string. */
  label?: string;
  /** Right-aligns the column and sets tabular figures. */
  numeric?: boolean;
  /** Defaults to true. */
  sortable?: boolean;
  /** The direction a first press sorts in. Numbers start high-to-low, text A-to-Z. */
  firstDirection?: SortDirection;
  /** The value sorted on. Defaults to `row[key]`. Empty values always sort last. */
  value?: (row: T) => SortValue;
  /** What the cell shows. Defaults to `row[key]`. */
  cell?: (row: T) => React.ReactNode;
  /**
   * Shown in the totals row under the double rule. Any column with a total turns the row on. As a function it is
   * given the rows to add up: every row, or the ticked ones while any are.
   */
  total?: React.ReactNode | ((rows: T[]) => React.ReactNode);
  /** Added to this column's header, body and total cells (e.g. to hide it on small screens). */
  className?: string;
};

export type DataTableProps<T> = Omit<React.ComponentProps<"div">, "children"> & {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Names the table. Required: it is the table's accessible name. */
  caption: React.ReactNode;
  /** Keeps the caption for assistive technology only. */
  captionHidden?: boolean;
  captionClassName?: string;
  /** Controlled sort. `null` keeps the incoming order. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort) => void;
  /** Label for the totals row's first cell, when that column has no `total`. */
  totalLabel?: React.ReactNode;

  /** Puts a checkbox before every row, and one in the header for all of those in view. */
  selectable?: boolean;
  /** The ticked rows, by `rowKey`. They stay ticked through a sort, a filter or a new page. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (selected: string[]) => void;
  /** Names a row's checkbox: “Select INV-2041”. Defaults to `rowKey`. */
  rowLabel?: (row: T) => string;
  /** What can be done with the ticked rows, usually two or three Buttons. They are disabled while nothing is ticked. */
  actions?: (selected: string[], clear: () => void) => React.ReactNode;

  /** While true: bare rows if there is nothing to show yet, or the rows already here, dimmed. */
  loading?: boolean;
  /** How many bare rows to hold the place with. Default `pageSize`, or 5. */
  loadingRows?: number;
  /** Shown in place of the rows when there are none, such as an EmptyState with `size="sm"`. */
  empty?: React.ReactNode;

  /** Shows this many of the sorted rows at a time. Pair it with Pagination, and `page`. */
  pageSize?: number;
  /** The page in view, from 1. */
  page?: number;
};

/** How wide a bare cell's line is: uneven, as real words are, and the same every time. */
const bare = (row: number, column: number, numeric?: boolean) => `${(numeric ? 38 : 46) + ((row * 29 + column * 17) % 34)}%`;

/**
 * Rows leave at once and settle slowly, together: a stagger would open holes in the table. A row that was not
 * there before fades in where it belongs.
 */
const SLIDE = 520;
const ARRIVE = 220;
const SETTLE = 340;

/** The pen in the margin: from a ticked box out to the edge, down, and in to the total. */
const PEN = 620;
const LIFT = 220;
const BEND = 6;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function compare(a: SortValue, b: SortValue) {
  if (a instanceof Date) a = a.getTime();
  if (b instanceof Date) b = b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

const empty = (v: SortValue) => v === null || v === undefined || v === "";

function readValue<T>(column: DataTableColumn<T>, row: T): SortValue {
  if (column.value) return column.value(row);
  return (row as Record<string, unknown>)[column.key] as SortValue;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** A tiny chevron, pointing up for ascending. Turned over for descending. */
function Chevron() {
  return (
    <svg viewBox="0 0 8 8" width="8" height="8" aria-hidden focusable="false">
      <path d="M1.25 5.25 4 2.5l2.75 2.75" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A sortable data table built on a real <table>. Headers are buttons with `aria-sort`;
 * the sort marker glides between them and the rows slide into their new order.
 * Adapts to its surface through `--table-surface` (defaults to `--card`).
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  captionHidden,
  captionClassName,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  totalLabel = "Total",
  selectable,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  rowLabel,
  actions,
  loading = false,
  loadingRows,
  empty: nothing,
  pageSize,
  page = 1,
  className,
  ...props
}: DataTableProps<T>) {
  const [ownSort, setOwnSort] = useState<DataTableSort | null>(defaultSort);
  const sort = sortProp !== undefined ? sortProp : ownSort;
  const reduced = useReducedMotion();

  const scrollerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const rowEls = useRef(new Map<string, HTMLTableRowElement>());
  /** Row tops on screen just before a sort, read through any slide in flight. */
  const before = useRef<Map<string, number> | null>(null);
  const bandRef = useRef<HTMLSpanElement>(null);
  const hoverCol = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const sorted = useMemo(() => {
    const column = sort ? columns.find((c) => c.key === sort.column) : undefined;
    if (!sort || !column) return rows;
    const sign = sort.direction === "ascending" ? 1 : -1;
    return rows
      .map((row, i) => ({ row, i, v: readValue(column, row) }))
      .sort((a, b) => {
        if (empty(a.v) || empty(b.v)) return empty(a.v) === empty(b.v) ? a.i - b.i : empty(a.v) ? 1 : -1;
        return sign * compare(a.v, b.v) || a.i - b.i;
      })
      .map((x) => x.row);
  }, [rows, columns, sort]);

  /** The rows in view. */
  const shown = pageSize ? sorted.slice((page - 1) * pageSize, page * pageSize) : sorted;
  const order = shown.map(rowKey).join("|");

  /* ---- ticking ---- */

  const [ownSelected, setOwnSelected] = useState<string[]>(defaultSelected);
  const selected = selectedProp ?? ownSelected;
  const ticked = new Set(selected);
  const inView = shown.map(rowKey);
  const tickedInView = inView.filter((id) => ticked.has(id)).length;
  /** The row ticked last, and whether Shift is down: together they tick everything in between. */
  const anchor = useRef<string | null>(null);
  const shift = useRef(false);
  const choose = (next: string[], say?: boolean) => {
    if (selectedProp === undefined) setOwnSelected(next);
    onSelectedChange?.(next);
    if (say) setAnnouncement(next.length ? `${next.length} selected` : "None selected");
  };
  const tick = (id: string, on: boolean) => {
    const from = shift.current && anchor.current !== null ? inView.indexOf(anchor.current) : -1;
    const to = inView.indexOf(id);
    const ids = from < 0 ? [id] : inView.slice(Math.min(from, to), Math.max(from, to) + 1);
    anchor.current = id;
    choose(on ? [...selected, ...ids.filter((x) => !ticked.has(x))] : selected.filter((x) => !ids.includes(x)), ids.length > 1);
  };
  /** A press on one checkbox, drawn across others: every row it passes is ticked, and unticked again on the way back. */
  const stroke = useRef<{ from: number; on: boolean; base: string[]; drawn: boolean } | null>(null);
  const strokeTo = (i: number) => {
    const s = stroke.current;
    if (!s || i < 0 || (!s.drawn && i === s.from)) return;
    if (!s.drawn) scrollerRef.current?.setAttribute("data-drawing", "");
    s.drawn = true;
    const ids = inView.slice(Math.min(s.from, i), Math.max(s.from, i) + 1);
    anchor.current = inView[i];
    choose(s.on ? [...s.base, ...ids.filter((x) => !s.base.includes(x))] : s.base.filter((x) => !ids.includes(x)));
  };
  useEffect(() => {
    if (!selectable) return;
    const end = () => {
      if (!stroke.current) return;
      if (stroke.current.drawn) setAnnouncement(`${selectedNow.current} selected`);
      scrollerRef.current?.removeAttribute("data-drawing");
      // the click that ends a stroke comes after this, and mustn't untick what it ticked
      const s = stroke.current;
      setTimeout(() => stroke.current === s && (stroke.current = null));
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [selectable]);
  const selectedNow = useRef(0);
  useEffect(() => {
    selectedNow.current = selected.length;
  });
  const tickAll = (on: boolean) => choose(on ? [...selected, ...inView.filter((x) => !ticked.has(x))] : selected.filter((x) => !inView.includes(x)), true);

  // an action that clears the ticks also disables its own button: the keyboard goes to the first checkbox, not nowhere
  const barRef = useRef<HTMLFieldSetElement>(null);
  const acting = useRef(false);
  const clear = () => {
    acting.current = !!barRef.current?.contains(document.activeElement);
    choose([], true);
  };
  useEffect(() => {
    if (selected.length || !acting.current) return;
    acting.current = false;
    scrollerRef.current?.querySelector<HTMLElement>("[data-slot='moon-checkbox']")?.focus();
  }, [selected.length]);

  // Snapshot every row's position on screen (its first cell, which carries the slide).
  // getBoundingClientRect includes any transform still in flight, so an interrupted slide continues from where it is.
  const snapshot = useCallback(() => {
    const map = new Map<string, number>();
    rowEls.current.forEach((el, id) => map.set(id, (el.cells[0] ?? el).getBoundingClientRect().top));
    before.current = map;
  }, []);

  const applySort = (column: DataTableColumn<T>) => {
    const direction: SortDirection =
      sort?.column === column.key
        ? sort.direction === "ascending"
          ? "descending"
          : "ascending"
        : column.firstDirection ?? (column.numeric ? "descending" : "ascending");
    const next = { column: column.key, direction };
    snapshot();
    if (sortProp === undefined) setOwnSort(next);
    onSortChange?.(next);
    const name = column.label ?? (typeof column.header === "string" ? column.header : column.key);
    setAnnouncement(`Sorted by ${name}, ${direction}`);
  };

  // A controlled sort that changes from outside slides too: read the old positions
  // from the DOM still on screen, before React commits the new order.
  const lastOrder = useRef(order);
  if (lastOrder.current !== order && !before.current && typeof window !== "undefined" && rowEls.current.size) snapshot();

  // FLIP: invert each row to where it was, then let it play to where it is.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const from = before.current;
    before.current = null;
    lastOrder.current = order;
    if (!from || !scroller) return;

    // tiles are rendered scaled: convert screen pixels back to layout pixels
    const scale = scroller.getBoundingClientRect().width / (scroller.offsetWidth || 1) || 1;
    const css = getComputedStyle(scroller);
    const easing = css.getPropertyValue("--moon-ease-quiet").trim() || "cubic-bezier(0.2, 0.8, 0.12, 1)";

    // the slides only: a cell's hover tint is a CSS transition and is left to finish
    const slides = (cell: Element) => cell.getAnimations().filter((a) => !(a instanceof CSSTransition));
    const moving: { el: HTMLTableRowElement; dy: number }[] = [];
    // Rows came or went (a filter, a new page): there is no journey to follow, and a long slide would only open a
    // hole where they were. The rows that stay settle the last few pixels into place instead.
    const swapped = from.size !== shown.length || shown.some((row) => !from.has(rowKey(row)));
    for (const row of shown) {
      const id = rowKey(row);
      const el = rowEls.current.get(id);
      const was = from.get(id);
      if (!el) continue;
      if (was === undefined) {
        if (!reduced) for (const cell of Array.from(el.cells)) cell.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ARRIVE, easing });
        continue;
      }
      for (const cell of Array.from(el.cells))
        slides(cell).forEach((a) => a.cancel());
      const dy = (was - (el.cells[0] ?? el).getBoundingClientRect().top) / scale;
      if (Math.abs(dy) >= 0.5) moving.push({ el, dy });
    }
    if (reduced) return;
    // The cells move, not the <tr>: browsers paint a transformed row's cells unreliably.
    moving.forEach(({ el, dy }) => {
      for (const cell of Array.from(el.cells)) {
        cell.dataset.moving = "";
        // the row travelling furthest passes over the others
        cell.style.zIndex = String(1 + Math.round(Math.abs(dy)));
        const start = swapped ? Math.sign(dy) * Math.min(Math.abs(dy), 8) : dy;
        const anim = cell.animate([{ transform: `translateY(${start}px)`, opacity: swapped ? 0.3 : 1 }, { transform: "translateY(0)", opacity: 1 }], {
          duration: swapped ? SETTLE : SLIDE,
          easing,
        });
        anim.onfinish = anim.oncancel = () => {
          if (slides(cell).length) return;
          delete cell.dataset.moving;
          cell.style.zIndex = "";
        };
      }
    });
    // order is the trigger; shown/rowKey are read fresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, reduced]);

  /* ---- the pen ---- */

  const penRef = useRef<SVGSVGElement>(null);
  const lines = useRef(new Map<string, SVGPathElement>());
  const penned = useRef(false);

  /** Redraws every line where its row is on screen this instant. */
  const trace = useCallback(() => {
    const scroller = scrollerRef.current;
    const table = scroller?.querySelector("table");
    const sum = table?.tFoot?.rows[0];
    if (!scroller || !table || !sum || !lines.current.size) return;
    const box = scroller.getBoundingClientRect();
    const scale = box.width / (scroller.offsetWidth || 1) || 1;
    const rtl = getComputedStyle(scroller).direction === "rtl";
    const way = rtl ? -1 : 1;
    const edge = table.offsetLeft + (rtl ? table.offsetWidth : 0);
    const margin = edge - 6.5 * way;
    const middle = (el: Element) => {
      const r = el.getBoundingClientRect();
      return (r.top + r.height / 2 - box.top) / scale;
    };
    const down = middle(sum.cells[0]);
    const label = edge + (sum.cells[0].offsetWidth - 9) * way;
    for (const [id, line] of lines.current) {
      const row = rowEls.current.get(id);
      if (!row?.cells[0]) continue;
      const y = middle(row.cells[0]);
      const b = BEND * way;
      line.setAttribute("d", `M${edge - way} ${y}h${-(5.5 * way - b)}Q${margin} ${y} ${margin} ${y + BEND}V${down - BEND}Q${margin} ${down} ${margin + b} ${down}H${label}`);
    }
  }, []);

  const drawn = selectable ? inView.filter((id) => ticked.has(id)).join("|") : "";
  useLayoutEffect(() => {
    const svg = penRef.current;
    const table = svg?.parentElement?.querySelector("table");
    const wanted = new Set(table?.tFoot && drawn ? drawn.split("|") : []);
    const css = svg && getComputedStyle(svg);
    const easing = css?.getPropertyValue("--moon-ease-pen").trim() || "ease-out";
    for (const [id, line] of lines.current) {
      if (wanted.has(id)) continue;
      lines.current.delete(id);
      if (reduced) line.remove();
      // the pen is lifted off: the line goes back the way it came
      else line.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { duration: LIFT, easing: "ease-in", fill: "forwards" }).onfinish = () => line.remove();
    }
    if (!svg) return;
    const fresh: SVGPathElement[] = [];
    for (const id of wanted) {
      if (lines.current.has(id)) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
      line.setAttribute("pathLength", "1");
      svg.append(line);
      lines.current.set(id, line);
      fresh.push(line);
    }
    trace();
    // what was ticked before the reader came is already drawn
    if (penned.current && !reduced) for (const line of fresh) line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: PEN, easing });
    penned.current = true;

    // rows on the move carry their lines with them
    let frame = 0;
    const until = performance.now() + SLIDE + 60;
    const follow = () => {
      trace();
      if (performance.now() < until) frame = requestAnimationFrame(follow);
    };
    if (!reduced && lines.current.size) frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [drawn, order, loading, reduced, trace]);

  // Seat the marker on the sorted header's reserved slot.
  const place = useCallback(() => {
    const scroller = scrollerRef.current;
    const marker = markerRef.current;
    if (!scroller || !marker) return;
    const slot = scroller.querySelector<HTMLElement>("th[aria-sort] [data-slot='moon-data-table-sort-slot']");
    if (!slot) {
      marker.dataset.hidden = "";
      return;
    }
    // nothing was sorted a moment ago: it appears in its place, and only travels from the next sort on
    const fresh = "hidden" in marker.dataset || !("placed" in marker.dataset);
    if (fresh) marker.style.transition = "opacity var(--moon-tempo-mark) var(--moon-ease-quiet)";
    delete marker.dataset.hidden;
    // layout offsets, not screen rects: a pressed (scaled) header or a scaled tile must not move the target
    let x = 0;
    let y = 0;
    for (let el: HTMLElement | null = slot; el && el !== scroller; el = el.offsetParent as HTMLElement | null) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }
    marker.style.translate = `${Math.round(x)}px ${Math.round(y + (slot.offsetHeight - 8) / 2)}px`;
    marker.dataset.placed = "";
    if (fresh) requestAnimationFrame(() => marker.style.removeProperty("transition"));
  }, []);

  useLayoutEffect(place, [place, sort?.column, sort?.direction, columns]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const ro = new ResizeObserver(() => {
      place();
      trace();
    });
    const table = scroller.querySelector("table");
    if (table) ro.observe(table);
    // travel only after the first placement, so nothing slides in on load
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [place, trace]);

  const hasTotals = columns.some((c) => c.total !== undefined);
  // a ticked row that a filter has hidden still counts, so the total never says less than what will be acted on
  const known = useRef(new Map<string, T>());
  if (selectable) for (const row of rows) known.current.set(rowKey(row), row);
  const counted = selectable && selected.length ? selected.flatMap((id) => known.current.get(id) ?? []) : rows;
  const unseen = selected.length - tickedInView;
  const count = `${selected.length} selected`;
  const waiting = loading && !shown.length;
  const span = columns.length + (selectable ? 1 : 0);

  // Crosshair column: one translucent band over the hovered column, written straight to
  // the DOM so a pointer crossing the table re-renders nothing.
  const lightColumn = (i: number | null) => {
    const scroller = scrollerRef.current;
    const band = bandRef.current;
    if (!scroller || !band || i === hoverCol.current) return;
    const table = scroller.querySelector("table")!;
    table.querySelectorAll("th[data-col-hover]").forEach((th) => th.removeAttribute("data-col-hover"));
    const was = hoverCol.current;
    hoverCol.current = i;
    const th = i === null ? null : (table.tHead?.rows[0]?.cells[i] as HTMLElement | undefined);
    const body = table.tBodies[0];
    if (!th || !body) {
      delete band.dataset.on;
      return;
    }
    th.setAttribute("data-col-hover", "");
    let x = 0;
    for (let el: HTMLElement | null = th; el && el !== scroller; el = el.offsetParent as HTMLElement | null) x += el.offsetLeft;
    const y = table.offsetTop + body.offsetTop;
    // first light: appear in place; after that, glide column to column
    if (was === null) delete band.dataset.glide;
    else band.dataset.glide = "";
    // a 100 px square, scaled to the column: position and size glide together on the compositor
    band.style.transform = `translate(${x}px, ${y}px) scale(${th.offsetWidth / 100}, ${body.offsetHeight / 100})`;
    band.dataset.on = "";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLTableElement>) => {
    if (e.pointerType !== "mouse") return;
    const cell = (e.target as Element).closest("td, th") as HTMLTableCellElement | null;
    lightColumn(cell && cell.closest("[data-slot='moon-data-table-row']") && !(selectable && !cell.cellIndex) ? cell.cellIndex : null);
  };

  return (
    <div data-slot="moon-data-table" className={cn("moon-data-table relative isolate min-w-0", className)} {...props}>
      <div ref={scrollerRef} className="relative -mx-2.5 overflow-x-auto overscroll-x-contain px-2.5">
        <table
          aria-busy={loading || undefined}
          className="w-full border-separate border-spacing-0 text-sm"
          onPointerMove={onPointerMove}
          onPointerLeave={() => lightColumn(null)}
        >
          <caption className={cn(captionHidden ? "sr-only" : "pb-3 text-left text-[13px]/[18px] text-muted-foreground", captionClassName)}>{caption}</caption>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className="h-10 w-[34px] border-b border-(--moon-border-strong) pr-4 align-middle">
                  <Checkbox
                    aria-label={pageSize && sorted.length > pageSize ? "Select all rows on this page" : "Select all rows"}
                    checked={shown.length > 0 && tickedInView === shown.length}
                    indeterminate={tickedInView > 0 && tickedInView < shown.length}
                    disabled={!shown.length}
                    onCheckedChange={(on) => tickAll(on)}
                  />
                </th>
              )}
              {columns.map((column) => {
                const active = sort?.column === column.key;
                const sortable = column.sortable !== false;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? sort!.direction : undefined}
                    data-numeric={column.numeric || undefined}
                    data-slot="moon-data-table-head"
                    className={cn(
                      "h-10 border-b border-(--moon-border-strong) px-3 align-middle max-sm:px-2 font-medium whitespace-nowrap first:pl-0 last:pr-0",
                      column.numeric ? "text-right" : "text-left",
                      column.className,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        data-slot="moon-data-table-sort"
                        data-active={active || undefined}
                        onClick={() => applySort(column)}
                        className={cn(
                          "moon-target -mx-1.5 inline-flex h-7 items-center gap-1.5 rounded-[6px] px-1.5 text-[13px]/[18px] outline-none select-none",
                          column.numeric && "flex-row-reverse",
                        )}
                      >
                        <span>{column.header}</span>
                        <span data-slot="moon-data-table-sort-slot" aria-hidden className="size-2 shrink-0" />
                      </button>
                    ) : (
                      <span className="text-[13px]/[18px] text-muted-foreground">{column.header}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody data-loading={(loading && !waiting) || undefined}>
            {waiting &&
              Array.from({ length: loadingRows ?? pageSize ?? 5 }, (_, i) => (
                <tr key={`bare-${i}`} aria-hidden data-slot="moon-data-table-bare">
                  {selectable && (
                    <td className="h-11 border-b border-border pr-4">
                      <span className="moon-skeleton-bone block size-[18px] rounded-[4px]" />
                    </td>
                  )}
                  {columns.map((column, j) => (
                    <td key={column.key} className={cn("h-11 border-b border-border px-3 align-middle max-sm:px-2 first:pl-0 last:pr-0", column.className)}>
                      <span className={cn("moon-skeleton-bone block h-2.5", column.numeric && "ml-auto")} style={{ width: bare(i, j, column.numeric) }} />
                    </td>
                  ))}
                </tr>
              ))}
            {!loading && !shown.length && nothing !== undefined && (
              <tr data-slot="moon-data-table-empty">
                <td colSpan={span} className="py-6">
                  {nothing}
                </td>
              </tr>
            )}
            {shown.map((row, i) => {
              const id = rowKey(row);
              const on = selectable && ticked.has(id);
              return (
                <tr
                  key={id}
                  data-slot="moon-data-table-row"
                  data-ticked={on || undefined}
                  data-run-start={(on && !ticked.has(inView[i - 1])) || undefined}
                  data-run-end={(on && !ticked.has(inView[i + 1])) || undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && stroke.current && (e.buttons ? strokeTo(i) : (stroke.current = null))}
                  ref={(el) => {
                    if (el) rowEls.current.set(id, el);
                    else rowEls.current.delete(id);
                  }}
                >
                  {selectable && (
                    <td
                      className="h-11 border-b border-border pr-4 align-middle"
                      onPointerDownCapture={(e) => {
                        shift.current = e.shiftKey;
                        if (e.pointerType === "mouse" && e.button === 0 && !e.shiftKey) stroke.current = { from: i, on: !ticked.has(id), base: selected, drawn: false };
                      }}
                      onClickCapture={(e) => {
                        if (!stroke.current?.drawn) return;
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onKeyDownCapture={(e) => (shift.current = e.shiftKey)}
                      // Shift and a press would otherwise select the text of every row between
                      onMouseDown={(e) => e.shiftKey && e.preventDefault()}
                    >
                      <Checkbox aria-label={`Select ${rowLabel ? rowLabel(row) : id}`} checked={ticked.has(id)} onCheckedChange={(on) => tick(id, on)} />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      data-numeric={column.numeric || undefined}
                      className={cn(
                        "h-11 border-b border-border px-3 align-middle max-sm:px-2 first:pl-0 last:pr-0",
                        column.numeric ? "text-right tabular-nums whitespace-nowrap" : "text-left",
                        column.className,
                      )}
                    >
                      {column.cell ? column.cell(row) : String(readValue(column, row) ?? "")}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          {hasTotals && (waiting || shown.length > 0) && (
            <tfoot>
              <tr data-slot="moon-data-table-totals">
                {selectable && <td className="h-11" />}
                {columns.map((column, i) => (
                  <td
                    key={column.key}
                    data-numeric={column.numeric || undefined}
                    className={cn(
                      "h-11 px-3 align-middle font-medium max-sm:px-2 first:pl-0 last:pr-0",
                      column.numeric ? "text-right tabular-nums whitespace-nowrap" : "text-left",
                      column.className,
                    )}
                  >
                    {typeof column.total === "function"
                      ? waiting
                        ? null
                        : column.total(counted)
                      : (column.total ?? (i === 0 ? (counted === rows ? totalLabel : count) : null))}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        <span ref={bandRef} aria-hidden data-slot="moon-data-table-column" className="moon-data-table-column" />
        {selectable && <svg ref={penRef} aria-hidden focusable="false" data-slot="moon-data-table-pen" className="moon-data-table-pen" />}
        <span ref={markerRef} aria-hidden data-slot="moon-data-table-marker" data-ready={ready || undefined} data-direction={sort?.direction} className="moon-data-table-marker">
          <Chevron />
        </span>
      </div>
      {selectable && actions && (
        <fieldset ref={barRef} disabled={!selected.length} data-slot="moon-data-table-actions" className="group/actions flex min-h-14 min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-2.5">
          <legend className="sr-only">With the selected rows</legend>
          <span className="mr-auto flex items-center gap-3 text-[13px]/[18px] text-muted-foreground tabular-nums">
            {!selected.length ? "None selected" : hasTotals && shown.length ? unseen > 0 && `${unseen} not shown here` : `${count}${unseen > 0 ? `, ${unseen} not shown here` : ""}`}
            {selected.length > 0 && (
              <button type="button" onClick={clear} className="moon-target rounded-[4px] text-foreground underline decoration-foreground/35 underline-offset-[3px] outline-none hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
                Clear
              </button>
            )}
          </span>
          <span className="flex flex-wrap items-center gap-2">{actions(selected, clear)}</span>
        </fieldset>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic>
        {announcement}
      </p>
    </div>
  );
}
