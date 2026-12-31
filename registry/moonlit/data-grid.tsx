"use client";

import { ArrowDown, ArrowUp, Check, ChevronsUpDown, Minus } from "lucide-react";
import type { Format } from "@number-flow/react";
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { clamp, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./data-grid.css";

/*
 * Data grid whose scroll bar is a drawing of the column it is sorted by.
 *
 * In ten thousand rows an ordinary scroll bar says how far down you are, which nobody asked. This
 * one shows what is there: the sorted column, all of it, drawn down the side, with round figures
 * marked where they fall. Where it drops, where it goes flat, where £1,000 is: pull to it. Rows
 * you have chosen and cells you have changed leave a mark on it, so they can be found again.
 *
 * The rest is a grid that keeps its manners. Only the rows in sight are drawn. A row whose sorted
 * figure you change stays under your hand until you ask for it to be sorted again. A figure is
 * never cut off by a narrow column: it is written shorter.
 */

export type DataGridValue = string | number | null | undefined;
export type DataGridColumn<T> = {
  key: string;
  header: string;
  /** Text if left out. A date is written "2027-01-05". A choice is one of `options`. */
  type?: "text" | "number" | "date" | "choice";
  /** What the row holds here. `row[key]` if left out. */
  value?: (row: T) => DataGridValue;
  format?: Format;
  options?: string[];
  /** In pixels. Fitted to what is in it if left out. */
  width?: number;
  editable?: boolean;
  /** Says what is wrong with a new value, or nothing if it will do. */
  check?: (value: DataGridValue, row: T) => string | undefined;
  /** Draws the cell. The words from `value` are still used to sort, copy and measure. */
  render?: (value: DataGridValue, row: T) => React.ReactNode;
};
export type DataGridSort = { key: string; desc: boolean } | null;
export type DataGridEdit<T> = { row: T; key: string; was: DataGridValue; value: DataGridValue };

export type DataGridProps<T> = Omit<React.ComponentProps<"div">, "children" | "onSelect"> & {
  columns: DataGridColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Names the grid for assistive technology. */
  label: string;
  /** What the rows are, for the line under it: "orders". */
  noun?: string;
  height?: number;
  sort?: DataGridSort;
  defaultSort?: DataGridSort;
  onSortChange?: (sort: DataGridSort) => void;
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (selected: string[]) => void;
  /** Every change, as it is made; undoing one is a change too. Without it changes are still kept and shown. */
  onEdit?: (edits: DataGridEdit<T>[]) => void;
  /** The column added up for the rows chosen. The first of numbers if left out. */
  sum?: string;
  locale?: string;
  /** Leave out the line under it. */
  hideStatus?: boolean;
};

const HEAD = 34;
const TICKS = 40;
const POINTS = 90;
const DEFAULT_FORMAT: Format = { maximumFractionDigits: 2 };
const TURN = { type: "spring", stiffness: 150, damping: 24 } as const;

const watchFinger = (told: () => void) => {
  const q = matchMedia("(pointer: coarse)");
  q.addEventListener("change", told);
  return () => q.removeEventListener("change", told);
};
const useFinger = () => useSyncExternalStore(watchFinger, () => matchMedia("(pointer: coarse)").matches, () => false);

let pen: CanvasRenderingContext2D | null = null;
function long(text: string, font: string) {
  pen ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!pen) return text.length * 7;
  pen.font = font;
  return pen.measureText(text).width;
}

/** What somebody typed, as the column would have it; undefined if it can't be. */
function readTyped(text: string, type: string): DataGridValue {
  const t = text.trim();
  if (!t) return null;
  if (type === "number") {
    const m = /^[^\d-]*(-?)[^\d-]*([\d,.\s]*\d)\s*([kKmM]?)\D*$/.exec(t.replace("−", "-"));
    if (!m) return undefined;
    const v = Number(m[2]!.replace(/[,\s]/g, "")) * (/k/i.test(m[3]!) ? 1e3 : /m/i.test(m[3]!) ? 1e6 : 1);
    return Number.isFinite(v) ? (m[1] ? -v : v) : undefined;
  }
  if (type === "date") {
    const dmy = /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/.exec(t);
    const iso = dmy ? `${dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}` : t;
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) ? iso : undefined;
  }
  return t;
}

/** Thousands of rows to sort, choose, resize and change in place, with the sorted column drawn down the side. */
export function DataGrid<T>({
  columns,
  rows,
  rowKey,
  label,
  noun = "rows",
  height = 440,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  selectable = true,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  onEdit,
  sum,
  locale = "en-GB",
  hideStatus,
  className,
  ...props
}: DataGridProps<T>) {
  const uid = `dg${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const still = useStill();
  const finger = useFinger();
  const high = finger ? 44 : 34;
  const [frame, w] = useWidth<HTMLDivElement>();
  const n = rows.length;
  const ids = useMemo(() => rows.map(rowKey), [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = columns.map((c) => c.key).join("|");

  /* ---- what the cells hold, changes and all ---- */
  const [changes, setChanges] = useState<Map<string, Record<string, DataGridValue>>>(new Map());
  const raw = (i: number, c: DataGridColumn<T>) => (c.value ? c.value(rows[i]!) : ((rows[i] as Record<string, unknown>)[c.key] as DataGridValue));
  const read = (i: number, c: DataGridColumn<T>) => {
    const mine = changes.get(ids[i]!);
    return mine && c.key in mine ? mine[c.key] : raw(i, c);
  };
  const says = useMemo(() => {
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    return new Map(
      columns.map((c) => {
        const f = new Intl.NumberFormat(locale, (c.format ?? DEFAULT_FORMAT) as Intl.NumberFormatOptions);
        const s = new Intl.NumberFormat(locale, { ...((c.format ?? {}) as Intl.NumberFormatOptions), notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 });
        const full = (v: DataGridValue) => (v === null || v === undefined || v === "" ? "" : c.type === "number" ? f.format(Number(v)) : c.type === "date" ? (Number.isNaN(Date.parse(String(v))) ? String(v) : day.format(new Date(String(v)))) : String(v));
        return [c.key, { full, short: (v: DataGridValue) => (c.type === "number" && typeof v === "number" ? s.format(v) : full(v)) }] as const;
      }),
    );
  }, [keys, locale]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- the order. It is taken when it is asked for, so a row that is changed stays where it is ---- */
  const [ownSort, setOwnSort] = useState<DataGridSort>(defaultSort);
  const sort = sortProp !== undefined ? sortProp : ownSort;
  const by = columns.find((c) => c.key === sort?.key);
  const [settled, setSettled] = useState(0);
  const [moved, setMoved] = useState(0);
  const order = useMemo(() => {
    const at = rows.map((_, i) => i);
    if (!by || !sort) return at;
    const held = at.map((i) => read(i, by));
    const words = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const rank = by.options && new Map(by.options.map((o, i) => [o, i]));
    const way = sort.desc ? -1 : 1;
    return at.sort((a, b) => {
      const [p, q] = [held[a], held[b]];
      if (p === null || p === undefined || q === null || q === undefined) return Number(p === null || p === undefined) - Number(q === null || q === undefined) || a - b;
      const d = typeof p === "number" && typeof q === "number" ? p - q : rank ? (rank.get(String(p)) ?? 99) - (rank.get(String(q)) ?? 99) : by.type === "date" ? (p < q ? -1 : p > q ? 1 : 0) : words.compare(String(p), String(q));
      return d * way || a - b;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, by?.key, sort?.desc, settled, locale]);
  const where = useMemo(() => {
    const out = new Int32Array(n);
    order.forEach((i, r) => (out[i] = r));
    return out;
  }, [order, n]);
  const sortBy = (next: DataGridSort) => {
    if (sortProp === undefined) setOwnSort(next);
    onSortChange?.(next);
    setSettled((s) => s + 1);
    setMoved(0);
  };
  const pressHead = (c: DataGridColumn<T>) => {
    const first = c.type === "number" || c.type === "date";
    sortBy(sort?.key !== c.key ? { key: c.key, desc: first } : sort.desc === first ? { key: c.key, desc: !first } : null);
  };

  /* ---- how wide ---- */
  const [font, setFont] = useState("13px sans-serif");
  useLayoutEffect(() => {
    const take = () => frame.current && setFont(`450 13px ${getComputedStyle(frame.current).fontFamily}`);
    take();
    void document.fonts?.ready.then(take);
  }, [frame]);
  /** What the widest thing in each column takes, without measuring every row: figures by the furthest from nought, words by the longest. */
  const needs = useMemo(
    () =>
      Object.fromEntries(
        columns.map((c) => {
          const say = says.get(c.key)!.full;
          let tests: string[] = [];
          if (c.type === "number") {
            let [lo, hi] = [0, 0];
            for (let i = 0; i < n; i++) {
              const v = Number(raw(i, c)) || 0;
              [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
            }
            // every figure is as wide as every other, so the longest is the one furthest out; with pence, or it might be a round one
            tests = [say(lo), say(hi), say(Math.floor(hi) + 0.99), say(-Math.floor(-lo) - 0.99)];
          } else if (c.type === "date") tests = Array.from({ length: 12 }, (_, m) => say(`2026-${String(m + 1).padStart(2, "0")}-28`));
          else {
            let least = 0;
            for (let i = 0; i < n; i++) {
              const t = say(raw(i, c));
              if (t.length < least) continue;
              tests.push(t);
              if (tests.length > 60) {
                tests.sort((a, b) => b.length - a.length).length = 24;
                least = tests[23]!.length;
              }
            }
          }
          return [c.key, Math.ceil(Math.max(0, ...tests.map((t) => long(t, font))) * (c === columns[0] ? 1.04 : 1.01)) + 26];
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, keys, font, says],
  );
  /** A column of figures goes no narrower than its figures written short. */
  const least = (c: DataGridColumn<T>) => (c.type === "number" ? Math.ceil(long(says.get(c.key)!.short(-888.8), font)) + 26 : 48);
  const fitted = Object.fromEntries(columns.map((c) => [c.key, Math.ceil(clamp(Math.max(needs[c.key]!, long(c.header, font) * 1.06 + 44), 64, 280))]));
  const [pulled, setPulled] = useState<Record<string, number>>({});
  const tick = selectable ? TICKS : 0;
  const roomy = w >= 520;
  const body = height - HEAD - 1;
  const inSight = Math.ceil(body / high);
  // when every row is in sight there is nothing to scroll, and no need of a bar
  const railWide = n * high <= body ? 0 : roomy ? 78 : 30;
  const own = columns.map((c) => pulled[c.key] ?? c.width ?? fitted[c.key]!);
  const spare = w - railWide - tick - own.reduce((s, v) => s + v, 0);
  // room to spare is shared among the columns nobody has set, until one is pulled
  const loose = columns.map((c) => c.width === undefined && !Object.keys(pulled).length);
  const share = loose.filter(Boolean).length ? Math.floor(Math.max(0, spare) / loose.filter(Boolean).length) : 0;
  const widths = own.map((v, k) => v + (loose[k] ? share : 0));
  const wide = tick + widths.reduce((s, v) => s + v, 0);
  const pin = widths[0]! + tick < (w - railWide) * 0.62;
  /** Figures that no longer fit are written shorter, the whole column alike, rather than cut. */
  /** The first pull fixes the others where they are, so only the one in the hand changes. */
  const held = (was: Record<string, number>) => (Object.keys(was).length ? was : Object.fromEntries(columns.map((c, k) => [c.key, widths[k]!])));
  const shorter = columns.map((c, k) => c.type === "number" && widths[k]! < needs[c.key]!);

  /* ---- which rows are in sight ---- */
  const scroller = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(0);
  const mark = useRef<HTMLDivElement>(null);
  const railHigh = body - 12;
  const seat = () => {
    const el = scroller.current;
    if (!el) return;
    const at = clamp(Math.floor(el.scrollTop / high) - 5, 0, Math.max(0, n - 1));
    setFirst((was) => (Math.abs(was - at) >= 3 || at === 0 ? at : was));
    const [from, to] = [el.scrollTop / high, (el.scrollTop + body) / high];
    const tall = Math.max(2, ((to - from) / Math.max(1, n)) * railHigh);
    if (mark.current) {
      mark.current.style.transform = `translateY(${clamp((from / Math.max(1, n)) * railHigh, 0, railHigh - tall).toFixed(2)}px)`;
      mark.current.style.height = `${tall.toFixed(2)}px`;
    }
  };
  useLayoutEffect(seat);
  const goTo = (row: number, middle = true) => scroller.current?.scrollTo({ top: Math.max(0, (row - (middle ? inSight / 2 : 0)) * high) });

  /* ---- the cell you are on, and a block of them ---- */
  const low = selectable ? -1 : 0;
  const [on, setOn] = useState<{ r: number; c: number; ar: number; ac: number } | null>(null);
  const [focused, setFocused] = useState(false);
  const block = on && on.r >= 0 && on.c >= 0 && on.ar >= 0 && on.ac >= 0 ? { r0: Math.min(on.r, on.ar), r1: Math.max(on.r, on.ar), c0: Math.min(on.c, on.ac), c1: Math.max(on.c, on.ac) } : null;
  const cells = block ? (block.r1 - block.r0 + 1) * (block.c1 - block.c0 + 1) : 0;
  const move = (r: number, c: number, keep = false) => {
    const [nr, nc] = [clamp(r, -1, n - 1), clamp(c, r < 0 ? 0 : low, columns.length - 1)];
    setOn((was) => ({ r: nr, c: nc, ar: keep && was ? was.ar : nr, ac: keep && was ? was.ac : nc }));
    const el = scroller.current;
    if (!el) return;
    if (nr >= 0) {
      if (nr * high < el.scrollTop) el.scrollTop = nr * high;
      else if ((nr + 1) * high > el.scrollTop + body - 2) el.scrollTop = (nr + 1) * high - body + 2;
    }
    if (nc >= 0) {
      const left = tick + widths.slice(0, nc).reduce((s, v) => s + v, 0);
      const stuck = tick + (pin ? widths[0]! : 0);
      if (nc > 0 && left - stuck < el.scrollLeft) el.scrollLeft = left - stuck;
      else if (left + widths[nc]! > el.scrollLeft + el.clientWidth) el.scrollLeft = left + widths[nc]! - el.clientWidth;
    }
  };

  /* ---- choosing rows ---- */
  const [ownChosen, setOwnChosen] = useState<string[]>(defaultSelected ?? []);
  const chosen = useMemo(() => new Set(selectedProp ?? ownChosen), [selectedProp, ownChosen]);
  const lastPick = useRef<{ r: number; on: boolean } | null>(null);
  const choose = (next: Set<string>) => {
    const list = [...next];
    if (selectedProp === undefined) setOwnChosen(list);
    onSelectedChange?.(list);
  };
  const pick = (from: number, to: number, add: boolean, base = chosen) => {
    const next = new Set(base);
    for (let r = Math.min(from, to); r <= Math.max(from, to); r++) {
      if (add) next.add(ids[order[r]!]!);
      else next.delete(ids[order[r]!]!);
    }
    choose(next);
  };
  const pickRow = (r: number, run = false) => {
    const last = lastPick.current;
    if (run && last) return pick(last.r, r, last.on);
    const add = !chosen.has(ids[order[r]!]!);
    lastPick.current = { r, on: add };
    pick(r, r, add);
  };
  const every = chosen.size > 0 && chosen.size >= n;

  /* ---- changing what is in them ---- */
  const past = useRef<DataGridEdit<number>[][]>([]);
  const [edit, setEdit] = useState<{ r: number; c: number; text: string } | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [news, setNews] = useState("");
  const apply = (list: DataGridEdit<number>[], undoing = false) => {
    const real = list.filter((e) => e.was !== e.value);
    if (!real.length) return;
    const next = new Map(changes);
    for (const { row, key, value } of real) {
      const mine = { ...next.get(ids[row]!) };
      if (raw(row, columns.find((c) => c.key === key)!) === value) delete mine[key];
      else mine[key] = value;
      if (Object.keys(mine).length) next.set(ids[row]!, mine);
      else next.delete(ids[row]!);
    }
    setChanges(next);
    if (!undoing) past.current.push(real);
    if (sort && real.some((e) => e.key === sort.key)) setMoved((m) => (undoing ? 0 : m + 1));
    onEdit?.(real.map((e) => ({ ...e, row: rows[e.row]! })));
  };
  const undo = () => {
    const last = past.current.pop();
    if (!last) return;
    apply(last.map((e) => ({ ...e, was: e.value, value: e.was })), true);
    const e = last[0]!;
    move(where[e.row]!, columns.findIndex((c) => c.key === e.key));
    setNews(`Put back${last.length > 1 ? `, ${last.length} cells` : ""}.`);
  };
  const open = (r: number, c: number, typed?: string) => {
    const col = columns[c];
    if (!col?.editable || r < 0) return;
    const v = read(order[r]!, col);
    setWrong(null);
    setEdit({ r, c, text: typed !== undefined && col.type !== "choice" && col.type !== "date" ? typed : v === null || v === undefined ? "" : String(v) });
  };
  const said = (col: DataGridColumn<T>, value: DataGridValue, i: number) =>
    value === undefined ? (col.type === "number" ? "That isn’t a number." : "That isn’t a date.") : col.options && value !== null && !col.options.includes(String(value)) ? `It has to be one of ${col.options.join(", ")}.` : col.check?.(value, rows[i]!);
  const closing = useRef(false);
  const close = (keep: boolean, then?: [number, number]) => {
    // giving the focus back takes it from the field, which would close it a second time
    if (!edit || closing.current) return true;
    const col = columns[edit.c]!;
    const i = order[edit.r]!;
    if (keep) {
      const value = readTyped(edit.text, col.type ?? "text");
      const problem = said(col, value, i);
      if (problem) {
        setWrong(problem);
        return false;
      }
      apply([{ row: i, key: col.key, was: read(i, col), value }]);
    }
    closing.current = true;
    setEdit(null);
    setWrong(null);
    scroller.current?.focus({ preventScroll: true });
    closing.current = false;
    if (then) move(...then);
    return true;
  };
  useEffect(() => {
    if (!news) return;
    const t = setTimeout(() => setNews(""), 3200);
    return () => clearTimeout(t);
  }, [news]);

  const onCopy = (e: React.ClipboardEvent) => {
    if (edit || !block) return;
    const lines: string[] = [];
    for (let r = block.r0; r <= block.r1; r++) lines.push(columns.slice(block.c0, block.c1 + 1).map((c) => String(read(order[r]!, c) ?? "")).join("\t"));
    e.clipboardData.setData("text/plain", lines.join("\n"));
    e.preventDefault();
    setNews(cells > 1 ? `Copied ${cells} cells.` : "Copied.");
  };
  const onPaste = (e: React.ClipboardEvent) => {
    if (edit || !block) return;
    e.preventDefault();
    const list: DataGridEdit<number>[] = [];
    let missed = 0;
    e.clipboardData.getData("text/plain").replace(/\r?\n$/, "").split(/\r?\n/).forEach((line, dr) =>
      line.split("\t").forEach((text, dc) => {
        const col = columns[block.c0 + dc];
        const i = order[block.r0 + dr];
        if (!col || i === undefined) return;
        const value = col.editable ? readTyped(text, col.type ?? "text") : undefined;
        if (!col.editable || said(col, value, i)) missed++;
        else list.push({ row: i, key: col.key, was: read(i, col), value });
      }),
    );
    apply(list);
    setNews(`${list.length ? `Pasted into ${list.length} ${list.length === 1 ? "cell" : "cells"}.` : "Nothing pasted."}${missed ? ` ${missed} would not take it.` : ""}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (edit || e.target !== e.currentTarget || !n) return;
    const at = on ?? { r: 0, c: 0, ar: 0, ac: 0 };
    const cmd = e.metaKey || e.ctrlKey;
    const page = Math.max(1, inSight - 2);
    const col = columns[at.c];
    if (cmd && e.key.toLowerCase() === "z") undo();
    else if (cmd && e.key.toLowerCase() === "a") setOn({ r: n - 1, c: columns.length - 1, ar: 0, ac: 0 });
    else if (cmd && !e.key.startsWith("Arrow") && e.key !== "Home" && e.key !== "End") return;
    else if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight") && col) setPulled({ ...held(pulled), [col.key]: clamp(widths[at.c]! + (e.key === "ArrowRight" ? 12 : -12), least(col), 640) });
    else if (e.key === "ArrowDown") move(cmd ? n - 1 : at.r + 1, at.c, e.shiftKey);
    else if (e.key === "ArrowUp") move(cmd ? 0 : at.r - 1, at.c, e.shiftKey && at.r > 0);
    else if (e.key === "ArrowRight") move(at.r, cmd ? columns.length - 1 : at.c + 1, e.shiftKey);
    else if (e.key === "ArrowLeft") move(at.r, cmd ? low : at.c - 1, e.shiftKey);
    else if (e.key === "PageDown") move(at.r + page, at.c, e.shiftKey);
    else if (e.key === "PageUp") move(Math.max(0, at.r - page), at.c, e.shiftKey);
    else if (e.key === "Home") move(cmd ? 0 : at.r, low, e.shiftKey);
    else if (e.key === "End") move(cmd ? n - 1 : at.r, columns.length - 1, e.shiftKey);
    else if (e.key === "Enter" || e.key === "F2") {
      if (at.r < 0) pressHead(col!);
      else if (at.c < 0) pickRow(at.r, e.shiftKey);
      else open(at.r, at.c);
    } else if (e.key === " " && at.r < 0) pressHead(col!);
    else if (e.key === " " && selectable) pickRow(at.r, e.shiftKey);
    else if ((e.key === "Backspace" || e.key === "Delete") && block) {
      const list: DataGridEdit<number>[] = [];
      for (let r = block.r0; r <= block.r1; r++) for (const c of columns.slice(block.c0, block.c1 + 1)) if (c.editable && !said(c, null, order[r]!)) list.push({ row: order[r]!, key: c.key, was: read(order[r]!, c), value: null });
      apply(list);
    } else if (e.key === "Escape" && on) setOn({ ...on, ar: on.r, ac: on.c });
    else if (e.key.length === 1 && col?.editable && at.r >= 0) open(at.r, at.c, e.key);
    else return;
    e.preventDefault();
  };

  /* ---- by hand: press a cell, drag a block, drag down the boxes ---- */
  const drag = useRef<{ kind: "block" | "pick"; r: number; add: boolean; base: Set<string> } | null>(null);
  const spot = (target: EventTarget | null) => {
    const el = (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-r]");
    return el ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };
  const onBodyDown = (e: React.PointerEvent) => {
    const at = spot(e.target);
    if (!at || e.button !== 0 || (e.target as HTMLElement).closest(".moon-grid-edit")) return;
    if (edit && !close(true)) return e.preventDefault();
    if (at.c < 0) {
      e.preventDefault();
      scroller.current?.focus({ preventScroll: true });
      setOn({ ...at, ar: at.r, ac: at.c });
      const base = new Set(chosen);
      const add = !chosen.has(ids[order[at.r]!]!);
      pickRow(at.r, e.shiftKey);
      if (e.pointerType === "mouse") drag.current = { kind: "pick", r: at.r, add, base };
      return;
    }
    if (e.pointerType !== "mouse") return;
    setOn((was) => (e.shiftKey && was ? { ...was, r: at.r, c: at.c } : { ...at, ar: at.r, ac: at.c }));
    drag.current = { kind: "block", r: at.r, add: true, base: chosen };
  };
  const dragging = useRef<(e: PointerEvent) => void>(() => {});
  dragging.current = (e) => {
    const d = drag.current;
    if (!d) return;
    const at = spot(document.elementFromPoint(e.clientX, e.clientY));
    if (!at || at.r < 0) return;
    if (d.kind === "pick") {
      if (on?.r !== at.r) {
        setOn({ r: at.r, c: -1, ar: at.r, ac: -1 });
        pick(d.r, at.r, d.add, d.base);
      }
    } else if (at.c >= 0) setOn((was) => (was && (was.r !== at.r || was.c !== at.c) ? { ...was, r: at.r, c: at.c } : was));
  };
  useEffect(() => {
    const go = (e: PointerEvent) => dragging.current(e);
    const end = () => (drag.current = null);
    window.addEventListener("pointermove", go);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", go);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, []);

  /* ---- the line under it ---- */
  const added = columns.find((c) => c.key === sum) ?? columns.find((c) => c.type === "number");
  const add = (list: number[], c: DataGridColumn<T>) => list.reduce((s, i) => s + (Number(read(i, c)) || 0), 0);
  const many = (v: number) => v.toLocaleString(locale);
  const status = (() => {
    if (news) return news;
    if (cells > 1 && block) {
      const c = columns.slice(block.c0, block.c1 + 1).find((x) => x.type === "number");
      const list = order.slice(block.r0, block.r1 + 1);
      const say = c && says.get(c.key)!.full;
      return `${many(cells)} cells${c && list.length > 1 ? `. ${c.header} adds up to ${say!(add(list, c))}, ${say!(Math.round((add(list, c) / list.length) * 100) / 100)} on average` : ""}.`;
    }
    if (chosen.size) return `${many(chosen.size)} of ${many(n)} ${noun} chosen${added ? `, ${says.get(added.key)!.full(add(rows.flatMap((_, i) => (chosen.has(ids[i]!) ? [i] : [])), added))} in all` : ""}.`;
    return `${many(n)} ${noun}${by ? `, sorted by ${by.header}` : ""}.`;
  })();
  const touched = [...changes.values()].reduce((s, c) => s + Object.keys(c).length, 0);

  const spots = useSpots(chosen, ids, where, n, railHigh);
  const touches = useSpots(changes, ids, where, n, railHigh);
  const rowsInSight = [];
  const until = Math.min(n, first + inSight + 11);
  for (let r = Math.min(first, Math.max(0, n - inSight)); r < until; r++) rowsInSight.push(r);
  if (on && on.r >= 0 && on.r < n && !rowsInSight.includes(on.r)) rowsInSight.push(on.r);
  const template = `${selectable ? `${TICKS}px ` : ""}${widths.map((v) => `${v}px`).join(" ")} minmax(0,1fr)`;

  return (
    <div data-slot="moon-data-grid" className={cn("moon-grid min-w-0", className)} {...props}>
      <div ref={frame} dir="ltr" className="moon-grid-frame" style={{ height, gridTemplateColumns: railWide ? `minmax(0,1fr) ${railWide}px` : "minmax(0,1fr)" }} data-finger={finger || undefined}>
        <div
          ref={scroller}
          id={`${uid}-grid`}
          className="moon-grid-scroll"
          role="grid"
          tabIndex={0}
          aria-label={label}
          aria-rowcount={n + 1}
          aria-colcount={columns.length + (selectable ? 1 : 0)}
          aria-multiselectable={selectable || undefined}
          aria-activedescendant={on ? `${uid}-${on.r}-${on.c}` : undefined}
          onScroll={seat}
          onKeyDown={onKeyDown}
          onCopy={onCopy}
          onPaste={onPaste}
          onFocus={(e) => {
            if (e.target !== e.currentTarget) return;
            setFocused(true);
            if (!on && !drag.current && e.currentTarget.matches(":focus-visible")) move(Math.floor(e.currentTarget.scrollTop / high), 0);
          }}
          onBlur={() => setFocused(false)}
        >
          <div className="moon-grid-head" role="row" aria-rowindex={1} style={{ gridTemplateColumns: template, minWidth: wide }}>
            {selectable && (
              <span role="columnheader" aria-colindex={1} className="moon-grid-tick" data-pin="">
                <button type="button" tabIndex={-1} className="moon-grid-box" aria-label={every ? "Choose none" : "Choose all"} aria-pressed={every} data-on={chosen.size > 0 || undefined} onClick={() => choose(every || chosen.size ? new Set() : new Set(ids))}>
                  {every ? <Check aria-hidden /> : chosen.size ? <Minus aria-hidden /> : null}
                </button>
              </span>
            )}
            {columns.map((c, k) => {
              const sorted = sort?.key === c.key;
              return (
                <span
                  key={c.key}
                  id={`${uid}--1-${k}`}
                  role="columnheader"
                  aria-colindex={k + (selectable ? 2 : 1)}
                  aria-sort={sorted ? (sort!.desc ? "descending" : "ascending") : undefined}
                  className="moon-grid-name"
                  data-pin={(k === 0 && pin) || undefined}
                  data-end={c.type === "number" || undefined}
                  data-on={(focused && on?.r === -1 && on.c === k) || undefined}
                  style={k === 0 && pin ? { left: tick } : undefined}
                >
                  <button type="button" tabIndex={-1} onClick={() => pressHead(c)}>
                    <span>{c.header}</span>
                    {sorted && (sort!.desc ? <ArrowDown aria-hidden data-loose={moved > 0 || undefined} /> : <ArrowUp aria-hidden data-loose={moved > 0 || undefined} />)}
                  </button>
                  <Pull
                    last={k === columns.length - 1}
                    width={widths[k]!}
                    onPull={(v) => setPulled((was) => ({ ...held(was), [c.key]: clamp(Math.round(v), least(c), 640) }))}
                    onFit={() => setPulled((was) => ({ ...held(was), [c.key]: fitted[c.key]! }))}
                  />
                </span>
              );
            })}
          </div>
          <div className="moon-grid-body" role="rowgroup" style={{ height: n * high, minWidth: wide }} onPointerDown={onBodyDown} onDoubleClick={(e) => {
            const at = spot(e.target);
            if (at && at.c >= 0 && !edit) open(at.r, at.c);
          }} onClick={(e) => {
            // a finger's first press goes to the cell, and its second opens it
            const at = spot(e.target);
            if (!finger || !at || at.c < 0 || edit) return;
            if (on?.r === at.r && on.c === at.c) open(at.r, at.c);
            else setOn({ ...at, ar: at.r, ac: at.c });
          }}>
            {rowsInSight.map((r) => {
              const i = order[r]!;
              const mine = changes.get(ids[i]!);
              const here = on?.r === r;
              const lit = !!block && r >= block.r0 && r <= block.r1;
              return (
                <Row
                  key={ids[i]}
                  uid={uid}
                  r={r}
                  y={r * high}
                  high={high}
                  template={template}
                  chosen={selectable ? chosen.has(ids[i]!) : undefined}
                  name={says.get(columns[0]!.key)!.full(read(i, columns[0]!))}
                  pin={pin ? tick : -1}
                  on={here ? on!.c : -9}
                  ring={focused || !!edit}
                  from={lit ? block!.c0 : -9}
                  to={lit ? block!.c1 : -9}
                  many={cells > 1}
                  words={columns.map((c, k) => says.get(c.key)![shorter[k] ? "short" : "full"](read(i, c))).join("\u0001")}
                  touched={mine ? columns.map((c) => (c.key in mine ? says.get(c.key)!.full(raw(i, c)) || "nothing" : "")).join("\u0001") : ""}
                  ends={columns.map((c) => (c.type === "number" ? "1" : "0")).join("")}
                  draws={columns.some((c) => c.render) ? columns.map((c) => (c.render ? c.render(read(i, c), rows[i]!) : null)) : undefined}
                />
              );
            })}
            {edit && (
              <div className="moon-grid-edit" style={{ left: tick + widths.slice(0, edit.c).reduce((s, v) => s + v, 0), top: edit.r * high, width: Math.max(widths[edit.c]!, 96), height: high }} data-wrong={wrong ? "" : undefined}>
                {columns[edit.c]!.type === "choice" ? (
                  <span className="contents">
                  <select
                    autoFocus
                    aria-label={`${columns[edit.c]!.header}, row ${edit.r + 1}`}
                    value={edit.text}
                    onChange={(e) => setEdit({ ...edit, text: e.target.value })}
                    onBlur={() => close(true)}
                    onKeyDown={(e) => onEditKey(e)}
                  >
                    {columns[edit.c]!.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                  <ChevronsUpDown aria-hidden />
                  </span>
                ) : (
                  <input
                    autoFocus
                    type={columns[edit.c]!.type === "date" ? "date" : "text"}
                    inputMode={columns[edit.c]!.type === "number" ? "decimal" : undefined}
                    aria-label={`${columns[edit.c]!.header}, row ${edit.r + 1}`}
                    aria-invalid={!!wrong}
                    aria-describedby={wrong ? `${uid}-wrong` : undefined}
                    data-end={columns[edit.c]!.type === "number" || undefined}
                    value={edit.text}
                    onFocus={(e) => edit.text.length > 1 && e.target.type === "text" && e.target.select()}
                    onChange={(e) => {
                      setEdit({ ...edit, text: e.target.value });
                      setWrong(null);
                    }}
                    onBlur={() => close(!wrong)}
                    onKeyDown={(e) => onEditKey(e)}
                  />
                )}
                {wrong && (
                  <span id={`${uid}-wrong`} role="alert" className="moon-grid-wrong">
                    {wrong}
                  </span>
                )}
              </div>
            )}
          </div>
          {!n && <p className="moon-grid-none">No {noun} yet</p>}
        </div>
        {railWide > 0 && <div className="moon-grid-side" aria-hidden />}
        {railWide > 0 && w > 0 && (
          <Rail
            id={`${uid}-grid`}
            high={railHigh}
            wide={railWide}
            count={n}
            still={still}
            mark={mark}
            column={by}
            value={(r) => (by ? read(order[r]!, by) : null)}
            say={(v, short) => (by ? says.get(by.key)![short ? "short" : "full"](v) : "")}
            desc={!!sort?.desc}
            stamp={`${by?.key}|${sort?.desc}|${settled}|${n}|${touched}`}
            chosen={spots}
            touched={touches}
            locale={locale}
            now={first}
            onGo={(r) => goTo(r)}
          />
        )}
      </div>
      {!hideStatus && (
        <div className="moon-grid-status">
          <p aria-live="polite">{status}</p>
          {moved > 0 && (
            <button type="button" className="moon-target" onClick={() => sortBy(sort)}>
              Sort again
            </button>
          )}
          {touched > 0 && (
            <span>
              {touched} changed
              {past.current.length > 0 && (
                <button type="button" className="moon-target" onClick={undo}>
                  Undo
                </button>
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );

  function onEditKey(e: React.KeyboardEvent) {
    if (!edit) return;
    if (e.key === "Enter") close(true, [edit.r + (e.shiftKey ? -1 : 1), edit.c]);
    else if (e.key === "Tab") close(true, [edit.r, edit.c + (e.shiftKey ? -1 : 1)]);
    else if (e.key === "Escape") close(false);
    else return void e.stopPropagation();
    e.preventDefault();
    e.stopPropagation();
  }
}

/** Where some rows fall on the side, one mark a pixel however many there are. */
function useSpots(some: Set<string> | Map<string, unknown>, ids: string[], where: Int32Array, n: number, high: number) {
  return useMemo(() => {
    if (!some.size) return [];
    const out = new Set<number>();
    ids.forEach((id, i) => some.has(id) && out.add(Math.round(((where[i]! + 0.5) / n) * high)));
    return [...out];
  }, [some, ids, where, n, high]);
}

/** One row. Everything it is given is plain, so it is drawn again only when it has changed. */
const Row = memo(function Row({ uid, r, y, high, template, chosen, name, pin, on, ring, from, to, many, words, touched, ends, draws }: { uid: string; r: number; y: number; high: number; template: string; chosen?: boolean; name: string; pin: number; on: number; ring: boolean; from: number; to: number; many: boolean; words: string; touched: string; ends: string; draws?: React.ReactNode[] }) {
  const was = touched ? touched.split("\u0001") : [];
  return (
    <div role="row" aria-rowindex={r + 2} aria-selected={chosen} className="moon-grid-row" data-chosen={chosen || undefined} style={{ transform: `translateY(${y}px)`, height: high, gridTemplateColumns: template }}>
      {chosen !== undefined && (
        <span id={`${uid}-${r}--1`} role="gridcell" aria-colindex={1} aria-label={`Choose ${name}`} aria-selected={chosen} className="moon-grid-tick" data-pin="" data-r={r} data-c={-1} data-on={(on === -1 && ring) || undefined}>
          <span className="moon-grid-box" data-on={chosen || undefined}>
            {chosen && <Check aria-hidden />}
          </span>
        </span>
      )}
      {words.split("\u0001").map((text, k) => (
        <span
          key={k}
          id={`${uid}-${r}-${k}`}
          role="gridcell"
          aria-colindex={k + (chosen !== undefined ? 2 : 1)}
          className="moon-grid-cell"
          data-r={r}
          data-c={k}
          data-end={ends[k] === "1" || undefined}
          data-pin={(k === 0 && pin >= 0) || undefined}
          data-on={(on === k && ring) || undefined}
          data-lit={(many && k >= from && k <= to) || undefined}
          data-was={was[k] || undefined}
          title={was[k] ? `It was ${was[k]}` : undefined}
          style={k === 0 && pin >= 0 ? { left: pin } : undefined}
        >
          <span>{draws?.[k] ?? text}</span>
          {was[k] && <span className="sr-only">, changed from {was[k]}</span>}
        </span>
      ))}
    </div>
  );
});

/** The edge of a column. Twice in a row fits it to what is in it. */
function Pull({ width, last, onPull, onFit }: { width: number; last: boolean; onPull: (width: number) => void; onFit: () => void }) {
  const from = useRef<{ x: number; width: number } | null>(null);
  const [held, setHeld] = useState(false);
  return (
    <i
      aria-hidden
      className="moon-grid-pull"
      data-last={last || undefined}
      data-held={held || undefined}
      onDoubleClick={onFit}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, width };
        setHeld(true);
      }}
      onPointerMove={(e) => from.current && onPull(from.current.width + e.clientX - from.current.x)}
      onPointerUp={() => {
        from.current = null;
        setHeld(false);
      }}
      onPointerCancel={() => {
        from.current = null;
        setHeld(false);
      }}
    />
  );
}

/** The column it is sorted by, all of it, drawn down the side. Press or drag to go there. */
function Rail<T>({
  id,
  high,
  wide,
  count,
  still,
  mark,
  column,
  value,
  say,
  desc,
  stamp,
  chosen,
  touched,
  locale,
  now,
  onGo,
}: {
  id: string;
  high: number;
  wide: number;
  count: number;
  still: boolean;
  mark: React.RefObject<HTMLDivElement | null>;
  column?: DataGridColumn<T>;
  value: (row: number) => DataGridValue;
  say: (value: DataGridValue, short?: boolean) => string;
  desc: boolean;
  stamp: string;
  chosen: number[];
  touched: number[];
  locale: string;
  now: number;
  onGo: (row: number) => void;
}) {
  const type = column?.type ?? (column ? "text" : "none");
  const across = wide > 40 ? 36 : 20;
  const drawn = useMemo(() => {
    const at = (p: number) => clamp(Math.floor(p * count), 0, count - 1);
    if (type !== "number") return { shape: Array.from({ length: POINTS }, () => (type === "none" ? 0 : 0.22)), zero: 0 };
    let [lo, hi] = [0, 0];
    for (const v of [value(0), value(count - 1), ...Array.from({ length: POINTS }, (_, k) => value(at((k + 0.5) / POINTS)))]) if (typeof v === "number") [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
    // a few very large figures would flatten all the others, so the scale is bent just enough for the middle one to be seen
    const middle = Math.abs(Number(value(count >> 1)) || 0) / Math.max(-lo, hi, 1e-9);
    const bend = middle > 0 && middle < 0.5 ? Math.max(0.3, Math.log(0.5) / Math.log(middle)) : 1;
    const f = (v: number) => Math.sign(v) * (Math.abs(v) / Math.max(-lo, hi, 1e-9)) ** bend;
    const span = f(hi) - f(lo) || 1;
    return { shape: Array.from({ length: POINTS }, (_, k) => (f(Number(value(k === 0 ? 0 : k === POINTS - 1 ? count - 1 : at((k + 0.5) / POINTS))) || 0) - f(lo)) / span), zero: -f(lo) / span };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, type]);
  const shape = useGlide([...drawn.shape, drawn.zero], { still, spring: TURN });
  const zero = shape[POINTS]!;
  const path = useMemo(() => {
    const y = (k: number) => (k / (POINTS - 1)) * high;
    let d = `M${(zero * across).toFixed(1)} 0`;
    for (let k = 0; k < POINTS; k++) d += `L${(Math.max(shape[k]!, zero === 0 ? 0.03 : shape[k]!) * across).toFixed(1)} ${y(k).toFixed(1)}`;
    return `${d}L${(zero * across).toFixed(1)} ${high}Z`;
  }, [shape, zero, across, high]);

  /* ---- round figures, months or letters, written where they begin ---- */
  const marks = useMemo(() => {
    if (!column) return [];
    const found: { row: number; text: string; weight: number }[] = [];
    if (type === "number") {
      const [a, b] = [Number(value(0)) || 0, Number(value(count - 1)) || 0];
      const top = Math.max(Math.abs(a), Math.abs(b));
      const wanted: [number, number][] = [[0, 3]];
      for (let e = Math.floor(Math.log10(top || 1)); e > Math.log10(top || 1) - 4; e--) for (const [k, weight] of [[1, 3], [5, 2], [2, 1]] as const) for (const sign of [1, -1]) wanted.push([sign * k * 10 ** e, weight]);
      for (const [v, weight] of wanted) {
        if (v <= Math.min(a, b) || v >= Math.max(a, b)) continue;
        // the first row past it, by halves
        let [lo, hi] = [0, count - 1];
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          const m = value(mid);
          if (typeof m === "number" && (desc ? m > v : m < v)) lo = mid + 1;
          else hi = mid;
        }
        found.push({ row: lo, text: say(v, true), weight });
      }
    } else {
      const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
      const head = (v: DataGridValue) => (v === null || v === undefined || v === "" ? "" : type === "date" ? String(v).slice(0, 7) : type === "choice" ? String(v) : String(v).trim().charAt(0).toLocaleUpperCase(locale));
      let last = "";
      const step = Math.max(1, Math.floor(count / 4000));
      for (let r = 0; r < count; r += step) {
        const h = head(value(r));
        if (h && h !== last) found.push({ row: r, text: type === "date" ? (h.endsWith("-01") ? h.slice(0, 4) : month.format(new Date(`${h}-01`))) : h, weight: type === "date" && h.endsWith("-01") ? 3 : 1 });
        last = h || last;
      }
    }
    const kept: typeof found = [];
    for (const f of found.sort((p, q) => q.weight - p.weight || p.row - q.row)) if (kept.every((k) => Math.abs(k.row - f.row) * (high / count) > 17)) kept.push(f);
    return kept;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, type, high]);

  const box = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const rowAt = (clientY: number) => clamp(Math.floor(((clientY - box.current!.getBoundingClientRect().top) / high) * count), 0, count - 1);
  return (
    <div
      ref={box}
      role="scrollbar"
      aria-controls={id}
      aria-orientation="vertical"
      aria-label={column ? `Rows, by ${column.header.toLowerCase()}` : "Rows"}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={now + 1}
      className="moon-grid-rail"
      data-held={held || undefined}
      style={{ top: HEAD + 7, height: high, width: wide }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setHeld(true);
        setPoint(rowAt(e.clientY));
        onGo(rowAt(e.clientY));
      }}
      onPointerMove={(e) => {
        const r = rowAt(e.clientY);
        if (held || e.pointerType === "mouse") setPoint(r);
        if (held) onGo(r);
      }}
      onPointerUp={(e) => {
        setHeld(false);
        if (e.pointerType !== "mouse") setPoint(null);
      }}
      onPointerCancel={() => {
        setHeld(false);
        setPoint(null);
      }}
      onPointerLeave={() => !held && setPoint(null)}
    >
      <svg aria-hidden width={wide} height={high} className="block" focusable="false">
        <g transform="translate(8 0)">
          <path className="moon-grid-shape" d={path} />
          {marks.map((m) => (
            <line key={`${m.row}${m.text}`} className="moon-grid-notch" x1={0} x2={across} y1={(m.row / count) * high} y2={(m.row / count) * high} />
          ))}
          {chosen.map((y) => (
            <line key={y} className="moon-grid-chosen" x1={-7} x2={-2} y1={y} y2={y} />
          ))}
          {touched.map((y) => (
            <circle key={y} className="moon-grid-touched" cx={across + 1} cy={y} r={2.25} />
          ))}
        </g>
      </svg>
      {wide > 40 &&
        marks.map((m) => (
          <span key={`${m.row}${m.text}`} aria-hidden className="moon-grid-figure" style={{ top: clamp((m.row / count) * high, 6, high - 6) }}>
            {m.text}
          </span>
        ))}
      <div ref={mark} aria-hidden className="moon-grid-window">
        <i />
      </div>
      {point !== null && (
        <span aria-hidden className="moon-grid-bubble" style={{ top: clamp((point / count) * high, 10, high - 10) }}>
          {column && <b>{say(value(point)) || "Empty"}</b>}
          {(point + 1).toLocaleString(locale)}
        </span>
      )}
    </div>
  );
}
