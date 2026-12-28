"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarDays, Rows3 } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./activity-heatmap.css";

/*
 * Activity heatmap, printed as a halftone.
 *
 * Adapted from Arc UI Activity heatmap (MIT, uiarc.dev; licence at the foot of this file): the calendar model,
 * one bubble for the whole grid and the diagonal reveal. Restyled to Proof's
 * one ink and rebuilt on CSS.
 *
 * Value is density, not colour. Every day is a cell of paper, and busier days
 * carry a halftone screen of ink dots at a fixed ruling of 4 px: the dots grow
 * from a fine screen to nearly solid, the way a printer builds a tint. The
 * ruling never changes, so a 12, 16 or 20 px cell is three, four or five dots
 * wide and every size reads as the same print.
 *
 * The values are printed from the first paint: no day waits on a scroll
 * position to show its ink. If the grid scrolls into view later, its dots
 * settle from 80 % to full size in 440 ms, the visible weeks a few ms apart,
 * all done within 700 ms. Reduced motion: the ink is simply there.
 *
 * On a narrow screen the newest weeks show first and a line under the grid
 * names the months in view and the way to the rest, e.g. "Sep–Dec · scroll
 * for earlier weeks".
 *
 * The grid is one tab stop with a roving focus: arrows move by day and week,
 * Home and End to the ends of a row, Ctrl+Home/End to the first and last day.
 * The focused or hovered day shows its value and date in a small ink slip,
 * which moves at once from cell to cell. "View as table" swaps in the same
 * numbers as a table, week by week.
 */

export type HeatmapDay = {
  /** A calendar day, YYYY-MM-DD. */
  date: string;
  value: number;
};

export type ActivityHeatmapProps = {
  /** One entry per day. Days missing inside the range count as zero. */
  data: HeatmapDay[];
  /** Names the grid and captions the table, e.g. "Proofs pulled, Dec 2025 to Dec 2026". */
  label: string;
  /** The value's noun, singular and plural, e.g. { one: "proof", other: "proofs" }. */
  unit?: { one: string; other: string };
  /** Upper bounds of levels 1 to 3; anything above is level 4. Defaults to quartiles of the busy days. */
  thresholds?: [number, number, number];
  /** 0 Sunday, 1 Monday. Defaults to Monday. */
  weekStartsOn?: 0 | 1;
  /** Formatting locale. Fixed by default so server and client agree. */
  locale?: string;
  /** Cell size in px: three, four or five halftone dots across. */
  cellSize?: 12 | 16 | 20;
  /** Show the "Less … More" legend. On by default. */
  legend?: boolean;
  /** Show the "View as table" toggle. On by default. */
  tableToggle?: boolean;
  /** Let the dots settle once when the grid scrolls into view, or when it mounts in view after the page has loaded. The values always show. On by default. */
  entrance?: boolean;
  className?: string;
};

type Model = {
  start: number;
  length: number;
  lead: number;
  weeks: number;
  values: number[];
  levels: number[];
  bounds: [number, number, number];
  months: { col: number; label: string; key: string }[];
  total: number;
};

const DAY = 86_400_000;
const LEVELS = [0, 1, 2, 3, 4] as const;
/** The settle: each dot grows for 440 ms, visible weeks start 9 ms apart, at most 240 ms late, so all of it ends by 680 ms. Matches heatmap.css. */
const SETTLE = 440;
const STAGGER_MAX = 240;
const GAP: Record<12 | 16 | 20, number> = { 12: 3, 16: 4, 20: 4 };

const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const noop = () => () => {};

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i);
  return sorted[lo]! + (sorted[Math.ceil(i)]! - sorted[lo]!) * (i - lo);
}

function buildModel(data: HeatmapDay[], weekStartsOn: 0 | 1, thresholds: [number, number, number] | undefined, locale: string): Model {
  const times = data.map((d) => toUtc(d.date)).filter(Number.isFinite);
  const start = times.length ? Math.min(...times) : 0;
  const length = times.length ? Math.round((Math.max(...times) - start) / DAY) + 1 : 0;
  const values = new Array<number>(length).fill(0);
  for (const d of data) {
    const i = Math.round((toUtc(d.date) - start) / DAY);
    if (i >= 0 && i < length && Number.isFinite(d.value)) values[i]! += Math.max(0, d.value);
  }
  const busy = values.filter((v) => v > 0).sort((a, b) => a - b);
  const q1 = Math.max(1, Math.round(quantile(busy, 0.25)));
  const q2 = Math.max(q1 + 1, Math.round(quantile(busy, 0.5)));
  const q3 = Math.max(q2 + 1, Math.round(quantile(busy, 0.75)));
  const bounds = thresholds ?? ([q1, q2, q3] as [number, number, number]);
  const levels = values.map((v) => (v <= 0 ? 0 : v <= bounds[0] ? 1 : v <= bounds[1] ? 2 : v <= bounds[2] ? 3 : 4));
  const lead = length ? (new Date(start).getUTCDay() - weekStartsOn + 7) % 7 : 0;
  const weeks = Math.ceil((lead + length) / 7);
  const monthName = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const months: Model["months"] = [];
  for (let i = 0; i < length; i++) {
    const date = new Date(start + i * DAY);
    if (i === 0 || date.getUTCDate() === 1)
      months.push({ col: Math.floor((lead + i) / 7), label: monthName.format(date), key: `${date.getUTCFullYear()}-${date.getUTCMonth()}` });
  }
  // a partial first month keeps its label only if there is room before the next
  if (months.length > 1 && months[1]!.col - months[0]!.col < 3) months.shift();
  return { start, length, lead, weeks, values, levels, bounds, months, total: values.reduce((a, b) => a + b, 0) };
}

const DEFAULT_UNIT = { one: "activity", other: "activities" };

/**
 * A calendar of days in one ink, where value is the density of a printed
 * halftone. Keyboard: arrows by day and week, Home/End, Ctrl+Home/End.
 * Each day shows its date and value on focus or hover, and the whole range
 * can be read as a table.
 */
export function ActivityHeatmap({
  data,
  label,
  unit = DEFAULT_UNIT,
  thresholds,
  weekStartsOn = 1,
  locale = "en-US",
  cellSize = 12,
  legend = true,
  tableToggle = true,
  entrance = true,
  className,
}: ActivityHeatmapProps) {
  const id = useId();
  const reduced = useReducedMotion() ?? false;
  const one = unit.one;
  const other = unit.other;
  const model = useMemo(() => buildModel(data, weekStartsOn, thresholds, locale), [data, weekStartsOn, thresholds, locale]);
  const fmt = useMemo(
    () => ({
      long: new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
      short: new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
      week: new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
      month: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }),
      number: new Intl.NumberFormat(locale),
    }),
    [locale],
  );
  const amount = (v: number) => `${fmt.number.format(v)} ${v === 1 ? one : other}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<"calendar" | "table">("calendar");
  /** The table takes the calendar's height, so changing view moves nothing round it. */
  const viewsRef = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<number>();

  /*
   * ---- entrance: the values are the base state; the motion only settles them ----
   * "rest" prints every value at full size. Off screen the grid is "armed" (dots at 80 %, still
   * printed), and on entering view the dots settle to full size. A grid already in view when
   * the page is served stays at rest; one mounted later in view (a replay) settles at once.
   */
  // false while hydrating server HTML, true for a grid mounted on the client
  const clientMount = useRef(useSyncExternalStore(noop, () => true, () => false)).current;
  const [ink, setInk] = useState<"rest" | "armed" | "in">(() => (entrance && clientMount && !reduced ? "armed" : "rest"));
  const [firstWeek, setFirstWeek] = useState(0);
  const settled = useRef(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (settled.current || view !== "calendar") return;
    if (!entrance || !el || reduced || typeof IntersectionObserver === "undefined") {
      settled.current = true;
      return setInk("rest");
    }
    let first = true;
    let timer = 0;
    const settle = () => {
      settled.current = true;
      setFirstWeek(firstVisibleWeek(el, cellSize + GAP[cellSize]));
      setInk("in");
      timer = window.setTimeout(() => setInk("rest"), SETTLE + STAGGER_MAX + 60);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        const seen = e.isIntersecting && e.intersectionRatio >= 0.35;
        if (first) {
          first = false;
          if (e.isIntersecting && !clientMount) {
            settled.current = true;
            return io.disconnect();
          }
          if (!seen) return setInk("armed");
        }
        if (!seen) return;
        io.disconnect();
        settle();
      },
      // the scroller is the visible part of the grid, however wide the year is
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
    // once per mount; leaving for the table settles it (see the toggle), so the calendar returns at rest
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const [visibleSpan, setVisibleSpan] = useState<string | null>(null);
  // When the weeks do not fit, show a whole number of them, so the scroll edge never cuts a column into slivers.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    const calendar = scroller?.parentElement;
    const canvas = scroller?.firstElementChild as HTMLElement | null;
    if (!scroller || !calendar || !canvas || typeof ResizeObserver === "undefined") return;
    const gap = GAP[cellSize];
    let frame = 0;
    // the months in view, and which way the rest of the year lies
    const label = () => {
      frame = 0;
      const s = scroller.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      const before = c.left < s.left - 1;
      const after = c.right > s.right + 1;
      if (!before && !after) {
        canvas.querySelectorAll("[data-cut]").forEach((m) => m.removeAttribute("data-cut"));
        return setVisibleSpan(null);
      }
      const pitch = cellSize + gap;
      const a = Math.max(0, Math.ceil((s.left - c.left - 1) / pitch));
      const b = Math.min(model.weeks - 1, Math.floor((s.right - c.left - cellSize + 1) / pitch));
      const day = (col: number, row: number) => Math.min(model.length - 1, Math.max(0, col * 7 + row - model.lead));
      const from = fmt.month.format(new Date(model.start + day(a, 0) * DAY));
      const to = fmt.month.format(new Date(model.start + day(b, 6) * DAY));
      // a month whose name would be cut by the edge keeps it to itself
      canvas.querySelectorAll<HTMLElement>("[data-col]").forEach((m) => m.toggleAttribute("data-cut", Number(m.dataset.col) < a));
      const where = before && after ? "Scroll for more weeks" : before ? "Scroll for earlier weeks" : "Scroll for later weeks";
      setVisibleSpan(`${from === to ? from : `${from} to ${to}`}. ${where}.`);
    };
    const fit = () => {
      scroller.style.maxWidth = "";
      // at rest a narrow grid shows its newest weeks, with the 3 px of padding on that side only
      const room = scroller.clientWidth - 3;
      if (canvas.offsetWidth + 3 > room) {
        const cols = Math.max(1, Math.floor((room + gap) / (cellSize + gap)));
        scroller.style.maxWidth = `${cols * (cellSize + gap) - gap + 3}px`;
      }
      label();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(label);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(calendar);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [view, cellSize, model, fmt]);

  /* ---- roving focus ---- */
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const tabIndex = focusIndex !== null && focusIndex < model.length ? focusIndex : model.length - 1;

  /* ---- the slip: one for the whole grid; moves at once between cells ---- */
  const [tip, setTip] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const show = (i: number) => {
    setTip(i);
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (tip === null) return;
    const place = () => {
      const root = rootRef.current;
      const el = tipRef.current;
      const cell = gridRef.current?.querySelector<HTMLElement>(`[data-index="${tip}"]`);
      if (!root || !el || !cell) return;
      const r = root.getBoundingClientRect();
      const c = cell.getBoundingClientRect();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const cx = c.left - r.left + c.width / 2;
      const left = Math.round(Math.min(Math.max(cx - w / 2, 2), r.width - w - 2));
      // above the cell, or below it when there is no room in the viewport
      const below = c.top < h + 14;
      const top = Math.round(below ? c.bottom - r.top + 6 : c.top - r.top - h - 6);
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      el.style.transformOrigin = `${Math.round(cx - left)}px ${below ? "0%" : "100%"}`;
    };
    place();
    const scroller = scrollRef.current;
    scroller?.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      scroller?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [tip, open]);

  const indexOf = (el: EventTarget | null) => {
    const cell = el instanceof Element ? el.closest<HTMLElement>("[data-index]") : null;
    return cell && gridRef.current?.contains(cell) ? Number(cell.dataset.index) : null;
  };
  const focusDay = (i: number) => gridRef.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.focus({ preventScroll: false });

  function onPointerOver(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    const i = indexOf(e.target);
    if (i !== null) show(i);
  }
  function onPointerLeave() {
    // a keyboard user keeps the slip on their day
    const focused = indexOf(document.activeElement);
    if (focused !== null && document.activeElement?.matches(":focus-visible")) show(focused);
    else setOpen(false);
  }
  function onFocus(e: FocusEvent<HTMLDivElement>) {
    const i = indexOf(e.target);
    if (i === null) return;
    setFocusIndex(i);
    show(i);
  }
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    if (!gridRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = indexOf(e.target);
    if (i === null) return;
    const row = (i + model.lead) % 7;
    const firstInRow = row - model.lead < 0 ? row - model.lead + 7 : row - model.lead;
    const lastCol = Math.floor((model.lead + model.length - 1) / 7);
    let lastInRow = lastCol * 7 + row - model.lead;
    if (lastInRow >= model.length) lastInRow -= 7;
    const ctrl = e.ctrlKey || e.metaKey;
    const moves: Record<string, number> = {
      ArrowUp: i - 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 7,
      ArrowRight: i + 7,
      Home: ctrl ? 0 : firstInRow,
      End: ctrl ? model.length - 1 : lastInRow,
    };
    if (e.key in moves) {
      e.preventDefault();
      const next = moves[e.key]!;
      if (next >= 0 && next < model.length) focusDay(next);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  /* ---- cells: rows are weekdays, columns are weeks ---- */
  const cells = useMemo(
    () =>
      Array.from({ length: 7 }, (_, row) => (
        <div key={row} role="row" className="moon-heatmap-row" style={{ "--r-row": row } as CSSProperties}>
          {Array.from({ length: model.weeks }, (_, col) => {
            const i = col * 7 + row - model.lead;
            if (i < 0 || i >= model.length) return <span key={col} aria-hidden className="moon-heatmap-cell" data-out="" />;
            const v = model.values[i]!;
            return (
              <span
                key={col}
                role="gridcell"
                data-index={i}
                data-level={model.levels[i]}
                tabIndex={i === tabIndex ? 0 : -1}
                aria-label={`${v ? amount(v) : `No ${other}`}, ${fmt.long.format(new Date(model.start + i * DAY))}`}
                className="moon-heatmap-cell"
                style={{ "--c": col } as CSSProperties}
              />
            );
          })}
        </div>
      )),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, tabIndex, fmt, one, other],
  );

  const weekdays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, row) => {
        const wd = (row + weekStartsOn) % 7;
        // Mon, Wed and Fri; 4 Jan 1970 was a Sunday
        return wd === 1 || wd === 3 || wd === 5 ? fmt.weekday.format(new Date((3 + wd) * DAY)) : "";
      }),
    [fmt, weekStartsOn],
  );

  const [b1, b2, b3] = model.bounds;
  const span = (lo: number, hi: number) => (lo === hi ? amount(lo) : `${fmt.number.format(lo)} to ${amount(hi)}`);
  const ranges = [`none`, span(1, b1), span(b1 + 1, b2), span(b2 + 1, b3), `${fmt.number.format(b3 + 1)} or more`];

  const tipValue = tip !== null ? model.values[tip]! : 0;
  // the resting style is the same with or without reduced motion, so server and client agree
  const swap = {
    initial: reduced ? { opacity: 0, filter: "blur(0px)" } : { opacity: 0, filter: "blur(2px)" },
    animate: {
      opacity: 1,
      filter: "blur(0px)",
      transition: reduced ? { duration: 0.12 } : { type: "spring" as const, visualDuration: 0.42, bounce: 0 },
    },
    exit: reduced
      ? { opacity: 0, transition: { duration: 0.08 } }
      : { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] as const } },
  };

  return (
    <div
      ref={rootRef}
      data-slot="moon-activity-heatmap"
      className={cn("moon-heatmap", className)}
      style={{ "--cell": `${cellSize}px`, "--gap": `${GAP[cellSize]}px` } as CSSProperties}
    >
      <div ref={viewsRef} id={`${id}-views`} className="moon-heatmap-views" style={view === "table" ? { height: held } : undefined}>
        <AnimatePresence mode="popLayout" initial={false}>
          {view === "calendar" ? (
            <motion.div key="calendar" className="moon-heatmap-calendar" {...swap}>
              <div className="moon-heatmap-weekdays" aria-hidden>
                {weekdays.map((t, row) => (
                  <span key={row}>{t}</span>
                ))}
              </div>
              <div ref={scrollRef} className="moon-heatmap-scroller">
                <div className="moon-heatmap-canvas">
                  <div className="moon-heatmap-months" aria-hidden>
                    {model.months.map((m) => (
                      <span key={m.key} data-col={m.col} style={{ "--c": m.col } as CSSProperties}>
                        {m.label}
                      </span>
                    ))}
                  </div>
                  <div>
                    <div
                      ref={gridRef}
                      role="grid"
                      aria-label={label}
                      aria-readonly="true"
                      aria-describedby={`${id}-key`}
                      data-ink={ink === "rest" ? undefined : ink}
                      className="moon-heatmap-grid"
                      style={ink === "in" ? ({ "--c0": firstWeek } as CSSProperties) : undefined}
                      onPointerOver={onPointerOver}
                      onPointerLeave={onPointerLeave}
                      onFocus={onFocus}
                      onBlur={onBlur}
                      onKeyDown={onKeyDown}
                    >
                      {cells}
                    </div>
                  </div>
                </div>
              </div>
              {visibleSpan && (
                <p data-slot="moon-heatmap-interval" className="moon-heatmap-interval">
                  {visibleSpan}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div key="table" className="h-full" {...swap}>
              <HeatmapTable model={model} label={label} fmt={fmt} weekStartsOn={weekStartsOn} amount={amount} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(legend || tableToggle) && (
        <div className="moon-heatmap-foot">
          {tableToggle ? (
            <Button
              variant="ghost"
              size="sm"
              className="-ml-3"
              aria-controls={`${id}-views`}
              onClick={() => {
                setOpen(false);
                settled.current = true;
                setInk("rest");
                if (view === "calendar") setHeld(viewsRef.current?.offsetHeight);
                setView((v) => (v === "calendar" ? "table" : "calendar"));
              }}
            >
              {view === "calendar" ? <Rows3 aria-hidden /> : <CalendarDays aria-hidden />}
              {view === "calendar" ? "View as table" : "View as calendar"}
            </Button>
          ) : (
            <span />
          )}
          {legend && (
            <div data-slot="moon-heatmap-legend" className="moon-heatmap-legend" aria-hidden>
              <span>Less</span>
              <span className="moon-heatmap-swatches">
                {LEVELS.map((l) => (
                  <span key={l} className="moon-heatmap-cell" data-level={l} />
                ))}
              </span>
              <span>More</span>
            </div>
          )}
        </div>
      )}
      <p id={`${id}-key`} className="sr-only">
        Denser ink means more {other}. Levels: {ranges.join("; ")}. Total {amount(model.total)}.
      </p>

      <div ref={tipRef} aria-hidden data-slot="moon-heatmap-tip" data-open={open && tip !== null ? "" : undefined} className="moon-heatmap-tip">
        {tip !== null && (
          <>
            <span className="moon-heatmap-tip-value">{tipValue ? amount(tipValue) : `No ${other}`}</span>
            <span className="moon-heatmap-tip-date">{fmt.short.format(new Date(model.start + tip * DAY))}</span>
          </>
        )}
      </div>
    </div>
  );
}

/** The first week column fully inside the scroller, so the settle starts where the eye is. */
function firstVisibleWeek(scroller: HTMLElement, pitch: number) {
  const canvas = scroller.firstElementChild;
  if (!canvas) return 0;
  return Math.max(0, Math.ceil((scroller.getBoundingClientRect().left - canvas.getBoundingClientRect().left - 1) / pitch));
}

/** The same numbers, week by week: one row per week, a column per weekday and the week's total. */
function HeatmapTable({
  model,
  label,
  fmt,
  weekStartsOn,
  amount,
}: {
  model: Model;
  label: string;
  fmt: { week: Intl.DateTimeFormat; weekday: Intl.DateTimeFormat; number: Intl.NumberFormat };
  weekStartsOn: 0 | 1;
  amount: (v: number) => string;
}) {
  const days = Array.from({ length: 7 }, (_, row) => fmt.weekday.format(new Date((3 + ((row + weekStartsOn) % 7)) * DAY)));
  const weeks = Array.from({ length: model.weeks }, (_, col) => {
    const cells = Array.from({ length: 7 }, (_, row) => {
      const i = col * 7 + row - model.lead;
      return i >= 0 && i < model.length ? model.values[i]! : null;
    });
    return { start: model.start + (col * 7 - model.lead) * DAY, cells, total: cells.reduce<number>((a, b) => a + (b ?? 0), 0) };
  }).reverse();
  return (
    <div className="moon-heatmap-table-scroll" tabIndex={0} role="region" aria-label={`${label}, as a table`}>
      <table className="moon-heatmap-table">
        <caption className="sr-only">
          {label}. {amount(model.total)}, newest week first.
        </caption>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            {days.map((d) => (
              <th key={d} scope="col">
                {d}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start}>
              <th scope="row">{fmt.week.format(new Date(w.start))}</th>
              {w.cells.map((v, k) => (
                <td key={k} data-zero={v === 0 ? "" : undefined}>
                  {v === null ? "" : fmt.number.format(v)}
                </td>
              ))}
              <td data-total="">{fmt.number.format(w.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
