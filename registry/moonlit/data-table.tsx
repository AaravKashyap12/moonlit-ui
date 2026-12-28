"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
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
  /** Shown in the totals row under the double rule. Any column with a total turns the row on. */
  total?: React.ReactNode;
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
};

/**
 * Rows leave at once and settle slowly, together: a stagger would open holes in the table. A row that was not
 * there before fades in where it belongs.
 */
const SLIDE = 520;
const ARRIVE = 220;
const SETTLE = 340;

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

  const order = sorted.map(rowKey).join("|");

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
    const swapped = from.size !== sorted.length || sorted.some((row) => !from.has(rowKey(row)));
    for (const row of sorted) {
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
    // order is the trigger; sorted/rowKey are read fresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, reduced]);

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
  }, []);

  useLayoutEffect(place, [place, sort?.column, sort?.direction, columns]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const ro = new ResizeObserver(place);
    const table = scroller.querySelector("table");
    if (table) ro.observe(table);
    // travel only after the first placement, so nothing slides in on load
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [place]);

  const hasTotals = columns.some((c) => c.total !== undefined);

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
    lightColumn(cell && cell.closest("tbody") ? cell.cellIndex : null);
  };

  return (
    <div data-slot="moon-data-table" className={cn("moon-data-table relative min-w-0", className)} {...props}>
      <div ref={scrollerRef} className="relative -mx-2.5 overflow-x-auto overscroll-x-contain px-2.5">
        <table
          className="w-full border-separate border-spacing-0 text-sm"
          onPointerMove={onPointerMove}
          onPointerLeave={() => lightColumn(null)}
        >
          <caption className={cn(captionHidden ? "sr-only" : "pb-3 text-left text-[13px]/[18px] text-muted-foreground", captionClassName)}>{caption}</caption>
          <thead>
            <tr>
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
          <tbody>
            {sorted.map((row) => {
              const id = rowKey(row);
              return (
                <tr
                  key={id}
                  data-slot="moon-data-table-row"
                  ref={(el) => {
                    if (el) rowEls.current.set(id, el);
                    else rowEls.current.delete(id);
                  }}
                >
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
          {hasTotals && (
            <tfoot>
              <tr data-slot="moon-data-table-totals">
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
                    {column.total ?? (i === 0 ? totalLabel : null)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        <span ref={bandRef} aria-hidden data-slot="moon-data-table-column" className="moon-data-table-column" />
        <span ref={markerRef} aria-hidden data-slot="moon-data-table-marker" data-ready={ready || undefined} data-direction={sort?.direction} className="moon-data-table-marker">
          <Chevron />
        </span>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic>
        {announcement}
      </p>
    </div>
  );
}
