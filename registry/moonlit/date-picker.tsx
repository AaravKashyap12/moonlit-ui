"use client";

import { Popover } from "@base-ui/react/popover";
import { addDays, differenceInCalendarDays, endOfMonth, format, isAfter, isBefore, isSameDay, isValid, parse, startOfDay, startOfMonth } from "date-fns";
import { enUS } from "date-fns/locale";
import type { Locale } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { Children, createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  DayPicker,
  dateMatchModifiers,
  useDayPicker,
  type CaptionLabelProps,
  type ChevronProps,
  type DateRange,
  type DayButtonProps,
  type DayPickerProps,
  type DayProps,
  type MonthGridProps,
} from "react-day-picker";
import { cn } from "@/lib/utils";
import { awayInWords, readDateWords } from "./date-words";
import { PencilRing } from "./pencil";
import "./moonlit.css";
import "./field.css";
import "./date-picker.css";

/*
 * A calendar printed on leaves.
 *
 * Paging months turns a leaf: the outgoing month lifts a few pixels and
 * fades while the next settles in from the side it came from, on a spring.
 * The grid is always six weeks, so nothing around it moves. Keyboard paging
 * only crossfades, and reduced motion is a short fade.
 *
 * In range mode one fine rule runs through the chosen days, with the
 * endpoints set as ink slips labelled Start and End. While the end is still
 * open the rule follows the pointer as a faint preview; on commit it is
 * drawn once, start to end. The chosen-day mark is one object that glides
 * between days rather than one that blinks per cell.
 *
 * Type a date the way you'd say it: “next friday”, “in 2 weeks”, “the 15th”.
 * The calendar turns to it as you type and a pencil ring is drawn round the
 * day, with the full date underneath, so nothing is taken on trust. Enter
 * inks it. The arrow keys move the ring a day at a time, Shift and an arrow a week.
 *
 * Built on react-day-picker 10 (MIT) and date-fns 4; the popover is Base UI.
 */

export type { DateRange };

type Via = "pointer" | "keyboard";

type RangeLabels = { start: string; end: string };

type Ctx = {
  /** Scopes the gliding marks to one calendar. */
  uid: string;
  /** +1 when the last page went forward, -1 back. */
  dir: number;
  via: Via;
  reduced: boolean;
  mode: "single" | "range" | "other";
  range?: DateRange;
  /** A day under the pointer or focus while the end is still open. */
  preview?: Date;
  /** The previous complete range, kept for a moment so its rule can fade. */
  ghost?: DateRange;
  /** True for the moment after a range is completed: its rule draws once. */
  drawing: boolean;
  /** A day being considered, ringed in pencil. */
  pencil?: Date;
  labels: RangeLabels;
};

const CalendarContext = createContext<Ctx>({
  uid: "",
  dir: 1,
  via: "pointer",
  reduced: false,
  mode: "other",
  drawing: false,
  labels: { start: "Start", end: "End" },
});

/* ---------- motion ---------- */

/** --moon-ease-quiet, for motion: most of the change at once, then a long settle. Enters and exits both use it. */
const quiet = [0.2, 0.8, 0.12, 1] as const;
/** --moon-tempo-swap, as a spring. */
const settle: Transition = { type: "spring", bounce: 0, visualDuration: 0.4 };
/** --moon-tempo-mark, as a spring. */
const glide: Transition = { type: "spring", bounce: 0, visualDuration: 0.36 };
const instant: Transition = { duration: 0 };

/** The rule is drawn through a new range in one stroke, cell by cell: 40 ms a day, at most DRAW_MAX in all. */
const DRAW_MAX = 440;
const drawStep = (days: number) => Math.min(40, DRAW_MAX / Math.max(1, days));

/*
 * The leaf. Pointer paging: the new month settles in from the side it came
 * from (8 px, spring ~400 ms) while the old one lifts 4 px, shrinks to .985
 * and blurs away in 220 ms. Keyboard paging is frequent and must not move:
 * it swaps instantly. Reduced motion: opacity only, 120 ms.
 */
const leaf = {
  enter: ({ dir, via, reduced }: Ctx) =>
    via === "keyboard" ? { opacity: 1 } : reduced ? { opacity: 0 } : { opacity: 0, x: 8 * dir, filter: "blur(2px)" },
  center: ({ via, reduced }: Ctx) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transitionEnd: { filter: "none" },
    transition:
      via === "keyboard"
        ? instant
        : reduced
          ? { duration: 0.12, ease: quiet }
          : { x: settle, opacity: { duration: 0.4, ease: quiet }, filter: { duration: 0.4, ease: quiet } },
  }),
  exit: ({ dir, via, reduced }: Ctx) =>
    via === "keyboard"
      ? { opacity: 0, transition: instant }
      : reduced
        ? { opacity: 0, transition: { duration: 0.08, ease: quiet } }
        : { opacity: 0, y: -4, x: -3 * dir, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: quiet } },
};

/* ---------- pieces handed to DayPicker ---------- */

/** One month as a leaf. The leaving copy is inert and hidden from assistive tech. */
function Leaf(props: MonthGridProps) {
  const ctx = useContext(CalendarContext);
  const present = useIsPresent();
  const { children, className, style, role, "aria-label": label, "aria-multiselectable": multi } = props;
  return (
    <motion.table
      role={role}
      aria-label={label}
      aria-multiselectable={multi}
      aria-hidden={present ? undefined : true}
      inert={!present}
      className={className}
      style={style}
      custom={ctx}
      variants={leaf}
      initial="enter"
      animate="center"
      exit="exit"
    >
      <LayoutGroup id={`${ctx.uid}-${label}`}>{children}</LayoutGroup>
    </motion.table>
  );
}

/**
 * The weekday row (aria-hidden in react-day-picker 10) is printed once and
 * stays still; only the weeks turn.
 */
function MonthGrid({ children, ...props }: MonthGridProps) {
  const ctx = useContext(CalendarContext);
  const parts = Children.toArray(children);
  const head = parts.length > 1 ? parts[0] : null;
  const weeks = parts.length > 1 ? parts.slice(1) : parts;
  return (
    <div data-slot="moon-calendar-sheet">
      {head && (
        <table aria-hidden role="presentation" className={props.className}>
          {head}
        </table>
      )}
      <div data-slot="moon-calendar-leaf" className="relative">
        <AnimatePresence initial={false} mode="popLayout" custom={ctx}>
          <Leaf key={props["aria-label"]} {...props}>
            {weeks}
          </Leaf>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** The month name turns with the leaf. A hidden copy carries the live announcement. */
function CaptionLabel({ children, className, role: _role, "aria-live": _live, ...props }: CaptionLabelProps) {
  const ctx = useContext(CalendarContext);
  const text = String(children);
  return (
    <span className={cn(className, "relative grid")} {...props}>
      <span role="status" aria-live="polite" className="sr-only">
        {text}
      </span>
      <AnimatePresence initial={false} mode="popLayout" custom={ctx}>
        <motion.span key={text} aria-hidden custom={ctx} variants={leaf} initial="enter" animate="center" exit="exit" className="whitespace-nowrap">
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Chevron({ orientation, className }: ChevronProps) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return <Icon aria-hidden className={className} />;
}

type Segment = { kind: "start" | "mid" | "end"; preview: boolean; leaving: boolean; i: number; n: number };

function between(a: Date, b: Date): [Date, Date] {
  return isBefore(b, a) ? [b, a] : [a, b];
}

/** Where the range rule runs through this cell, if it does. */
function segmentFor(date: Date, ctx: Ctx, gridStart: Date): Segment | null {
  let span: [Date, Date] | null = null;
  let preview = false;
  let leaving = false;
  const { range, ghost } = ctx;
  if (range?.from && range.to) span = [range.from, range.to];
  else if (range?.from && ctx.preview && !isSameDay(range.from, ctx.preview)) {
    span = between(range.from, ctx.preview);
    preview = true;
  } else if (ghost?.from && ghost.to) {
    span = [ghost.from, ghost.to];
    leaving = true;
  }
  if (!span) return null;
  const [a, b] = span;
  if (isSameDay(a, b) || isBefore(date, startOfDay(a)) || isAfter(startOfDay(date), b)) return null;
  const kind = isSameDay(date, a) ? "start" : isSameDay(date, b) ? "end" : "mid";
  const first = isBefore(a, gridStart) ? gridStart : a;
  return { kind, preview, leaving, i: Math.max(0, differenceInCalendarDays(date, first)), n: Math.max(1, differenceInCalendarDays(b, first)) };
}

/** The grid cell: carries one segment of the range rule behind the day. */
function Day({ day, modifiers: _m, children, ...props }: DayProps) {
  const ctx = useContext(CalendarContext);
  const { months } = useDayPicker();
  const gridStart = months[0]?.weeks[0]?.days[0]?.date ?? day.date;
  const seg = ctx.mode === "range" ? segmentFor(day.date, ctx, gridStart) : null;
  const step = seg ? drawStep(seg.n) : 0;
  return (
    <td {...props}>
      {seg && (
        <span
          aria-hidden
          data-slot="moon-calendar-rule"
          data-kind={seg.kind}
          data-preview={seg.preview ? "" : undefined}
          data-leaving={seg.leaving ? "" : undefined}
          data-draw={ctx.drawing && !seg.preview && !seg.leaving ? "" : undefined}
          style={{ "--rule-delay": `${Math.round(seg.i * step - (seg.kind === "start" ? 0 : step / 2))}ms`, "--rule-step": `${Math.round(seg.kind === "mid" ? step : step / 2)}ms` } as React.CSSProperties}
        />
      )}
      {children}
    </td>
  );
}

/** The day button: numeral, the gliding mark, and the Start / End slip in range mode. */
function DayButton({ day, modifiers, className, children, ...props }: DayButtonProps) {
  const ctx = useContext(CalendarContext);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  const { range } = ctx;
  let mark: "single" | "start" | null = null;
  let end = false;
  if (ctx.mode === "range") {
    if (range?.from && isSameDay(day.date, range.from)) mark = "start";
    end = !!(range?.from && range.to && isSameDay(day.date, range.to) && !isSameDay(range.from, range.to));
  } else if (modifiers.selected) mark = "single";

  // from the keyboard and under reduced motion the marks never move or grow: they fade in place
  const still = ctx.reduced || ctx.via === "keyboard";
  const markMotion = still ? instant : glide;
  const enter = still ? { opacity: 0 } : { opacity: 0, scale: 0.96 };
  const appear = still ? { duration: 0.12, ease: quiet } : settle;

  return (
    <button ref={ref} className={className} data-mark={mark ?? (end ? "end" : undefined)} data-still={still ? "" : undefined} {...props}>
      {mark && (
        <motion.span
          aria-hidden
          layoutId={mark === "single" ? "calendar-mark" : "calendar-start"}
          data-slot="moon-calendar-mark"
          initial={enter}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ layout: markMotion, default: appear }}
        />
      )}
      <AnimatePresence initial={false}>
        {end && (
          <motion.span
            aria-hidden
            data-slot="moon-calendar-mark"
            initial={enter}
            animate={{ opacity: 1, scale: 1, transition: appear }}
            exit={{ opacity: 0, transition: { duration: still ? 0.1 : 0.22, ease: quiet } }}
          />
        )}
      </AnimatePresence>
      {ctx.pencil && !mark && !end && isSameDay(day.date, ctx.pencil) && <PencilRing key={ctx.pencil.getTime()} className="moon-calendar-ring" />}
      <span data-slot="moon-calendar-num">{children}</span>
      {ctx.mode === "range" && (mark === "start" || end) && (
        // printed by the style sheet: words of its own here would be words the day's name doesn't have
        <span aria-hidden data-slot="moon-calendar-slip" data-word={mark === "start" ? ctx.labels.start : ctx.labels.end} />
      )}
    </button>
  );
}

const components = { MonthGrid, CaptionLabel, Chevron, Day, DayButton };

const classNames = {
  root: "moon-calendar",
  months: "calendar-months",
  month: "moon-calendar-month",
  month_caption: "moon-calendar-caption",
  caption_label: "moon-calendar-caption-label",
  nav: "moon-calendar-nav",
  button_previous: "moon-calendar-nav-button moon-target",
  button_next: "moon-calendar-nav-button moon-target",
  chevron: "moon-calendar-chevron",
  month_grid: "moon-calendar-grid",
  weekdays: "calendar-weekdays",
  weekday: "moon-calendar-weekday",
  weeks: "calendar-weeks",
  week: "calendar-week",
  day: "moon-calendar-day",
  day_button: "moon-calendar-day-button",
  outside: "moon-calendar-outside",
  today: "moon-calendar-today",
  selected: "calendar-selected",
  disabled: "moon-calendar-disabled",
  hidden: "moon-calendar-hidden",
  focused: "calendar-focused",
  range_start: "calendar-range-start",
  range_middle: "calendar-range-middle",
  range_end: "calendar-range-end",
  footer: "moon-calendar-footer",
};

/* ---------- Calendar ---------- */

function useVia() {
  const via = useRef<Via>("pointer");
  return {
    via,
    handlers: {
      onPointerDownCapture: () => (via.current = "pointer"),
      onKeyDownCapture: (e: React.KeyboardEvent) => {
        if (e.key !== "Tab") via.current = "keyboard";
      },
    },
  };
}

const never = () => () => {};
const midnight = () => startOfDay(new Date()).getTime();
/** Today, as the reader's browser has it. Undefined while a page is made ahead of time, which can't know. */
const useToday = () => useSyncExternalStore(never, midnight, () => undefined);
const SOME_DAY = new Date(2000, 0, 1);
/** A day's whole name, its number written as it is printed: "Monday 30 November 2026", not "November 30th", so that it can be asked for by what is seen. */
const dayName = (date: Date, locale?: Partial<Locale>, timeZone?: string) => new Intl.DateTimeFormat(locale?.code ?? "en-US", { dateStyle: "full", timeZone }).format(date);

function rangeKey(r?: DateRange) {
  return r?.from && r.to ? `${r.from.toDateString()}|${r.to.toDateString()}` : "";
}

export type CalendarProps = DayPickerProps & {
  /** Size of the grid. `sm` is a compact, label-free specimen. */
  size?: "sm" | "md";
  /** Words on the endpoint slips in range mode. */
  rangeLabels?: Partial<RangeLabels>;
  /** A day being considered but not chosen. It is ringed in pencil, and the calendar turns to it. */
  pencil?: Date;
};

/**
 * A month grid on react-day-picker. Paging turns a leaf; in range mode one
 * fine rule runs through the chosen days with Start and End slips at its
 * ends. Accepts every DayPicker prop (mode, selected, onSelect, locale,
 * disabled, startMonth, endMonth…). Always six weeks tall.
 */
export function Calendar({ className, size = "md", rangeLabels, pencil, month: monthProp, defaultMonth, onMonthChange, onDayMouseEnter, onDayMouseLeave, onDayFocus, onDayBlur, ...props }: CalendarProps) {
  const reduced = !!useReducedMotion();
  const uid = useId();
  const { via, handlers } = useVia();
  const selectedRange = props.mode === "range" ? props.selected : undefined;
  const selectedDay = props.mode === "single" ? props.selected : undefined;
  const today = useToday();
  const [own, setOwn] = useState(() => defaultMonth ?? selectedDay ?? selectedRange?.from);
  // with no month asked for it opens on this one; until that is known the leaf keeps its place, unseen
  const waiting = !monthProp && !own && today === undefined;
  const month = monthProp ?? startOfMonth(own ?? (today === undefined ? SOME_DAY : new Date(today)));
  const [dir, setDir] = useState(1);
  const [preview, setPreview] = useState<Date | undefined>();

  // the calendar follows the pencil
  const [seen, setSeen] = useState<number | undefined>();
  if (pencil && pencil.getTime() !== seen) {
    setSeen(pencil.getTime());
    const there = startOfMonth(pencil);
    if (there.getTime() !== month.getTime() && monthProp === undefined) {
      setDir(there > month ? 1 : -1);
      setOwn(there);
    }
  }

  // the rule draws once when a range is completed, and fades when replaced
  const key = rangeKey(selectedRange);
  const last = useRef({ key, range: selectedRange });
  const latest = useRef(selectedRange);
  latest.current = selectedRange;
  const [drawing, setDrawing] = useState(false);
  const [ghost, setGhost] = useState<DateRange | undefined>();
  useEffect(() => {
    const prev = last.current;
    if (key === prev.key) return;
    last.current = { key, range: latest.current };
    if (key) {
      setGhost(undefined);
      if (reduced) return;
      setDrawing(true);
      const t = setTimeout(() => setDrawing(false), DRAW_MAX + 100);
      return () => clearTimeout(t);
    }
    if (prev.key) {
      setGhost(prev.range);
      const t = setTimeout(() => setGhost(undefined), 240); // outlasts --moon-tempo-close
      return () => clearTimeout(t);
    }
  }, [key, reduced]);

  const picking = props.mode === "range" && !!selectedRange?.from && !selectedRange.to;
  const hover = useCallback((d?: Date) => setPreview(d), []);

  const ctx: Ctx = {
    uid,
    dir,
    via: via.current,
    reduced,
    mode: props.mode === "range" ? "range" : props.mode === "single" ? "single" : "other",
    range: selectedRange,
    preview: picking ? preview : undefined,
    ghost,
    drawing,
    pencil,
    labels: { start: rangeLabels?.start ?? "Start", end: rangeLabels?.end ?? "End" },
  };

  return (
    <CalendarContext.Provider value={ctx}>
      <div data-slot="moon-calendar" data-size={size} data-mode={ctx.mode} style={waiting ? { visibility: "hidden" } : undefined} {...handlers}>
        <DayPicker
          key={waiting ? "waiting" : "set"}
          // in a time zone of its own it is asked what day it is there now, not what day this midnight was
          today={today === undefined ? SOME_DAY : props.timeZone ? new Date() : new Date(today)}
          fixedWeeks
          showOutsideDays
          navLayout="after"
          {...(props as DayPickerProps)}
          month={month}
          onMonthChange={(next) => {
            setDir(next > month ? 1 : -1);
            if (monthProp === undefined) setOwn(next);
            onMonthChange?.(next);
          }}
          labels={{
            labelDayButton: (date, m) => `${m.today ? "Today, " : ""}${dayName(date, props.locale, props.timeZone)}${m.selected ? ", selected" : ""}`,
            ...props.labels,
          }}
          onDayMouseEnter={(d, m, e) => {
            hover(d);
            onDayMouseEnter?.(d, m, e);
          }}
          onDayMouseLeave={(d, m, e) => {
            hover(undefined);
            onDayMouseLeave?.(d, m, e);
          }}
          onDayFocus={(d, m, e) => {
            hover(d);
            onDayFocus?.(d, m, e);
          }}
          onDayBlur={(d, m, e) => {
            hover(undefined);
            onDayBlur?.(d, m, e);
          }}
          className={cn(className)}
          classNames={classNames}
          components={components}
        />
      </div>
    </CalendarContext.Provider>
  );
}

/* ---------- typed entry ---------- */

/** The locale's short pattern as a placeholder: “mm/dd/yyyy”, “dd/mm/yyyy”… */
function shortPattern(locale: Locale) {
  return (locale.formatLong?.date({ width: "short" }) ?? "MM/dd/yyyy").replace(/y+/i, "yyyy");
}
function patternOf(locale: Locale) {
  return shortPattern(locale).toLowerCase();
}

/** Reads what people type: the locale's short and long forms, and ISO. */
function parseTyped(text: string, locale: Locale, ref: Date): Date | undefined {
  const t = text.trim().replace(/\s+/g, " ");
  if (!t) return undefined;
  const short = locale.formatLong?.date({ width: "short" }) ?? "MM/dd/yyyy";
  const patterns = [short, short.replace(/y+/i, "yy"), "P", "PP", "PPP", "PPPP", "yyyy-MM-dd", "d MMM yyyy", "MMM d yyyy", "MMM d, yyyy", "d MMMM yyyy", "MMMM d, yyyy"];
  for (const p of patterns) {
    const d = parse(t, p, ref, { locale });
    if (isValid(d) && d.getFullYear() > 999) return d;
  }
  return undefined;
}

function display(d: Date | undefined, locale: Locale) {
  return d ? format(d, "PP", { locale }) : "";
}

/** What the field reads: a written date in any form the locale has, or words. */
export type ReadDate = (text: string, from?: Date) => Date | undefined;
/** Words are English, so they are read where the language is. Pass `read` for another. */
const wordsFor = (locale: Locale): ReadDate | undefined =>
  locale.code.startsWith("en") ? (text, from) => readDateWords(text, { from, weekStartsOn: locale.options?.weekStartsOn }) : undefined;

/** What is wrong with a typed date: it can't be read, or it is a day the calendar won't let you choose. */
type Problem = { text: string; why: "unread" | "closed" };

/** The same limits for typing as for the grid. */
function limits({ disabledDays, startMonth, endMonth }: Pick<Shared, "disabledDays" | "startMonth" | "endMonth">) {
  const open = (d: Date) =>
    !(disabledDays && dateMatchModifiers(d, disabledDays)) && (!startMonth || !isBefore(d, startOfMonth(startMonth))) && (!endMonth || !isAfter(d, endOfMonth(endMonth)));
  /** A day to suggest: the first one from `from` that can be chosen. */
  const next = (from: Date) => {
    let d = startMonth && isBefore(from, startOfMonth(startMonth)) ? startOfMonth(startMonth) : startOfDay(from);
    for (let i = 0; i < 400; i++, d = addDays(d, 1)) if (open(d)) return d;
    return undefined;
  };
  return { open, next };
}

type EntryProps = {
  value: Date | undefined;
  locale: Locale;
  label?: string;
  onCommit: (d: Date | undefined) => void;
  disabled?: boolean;
  className?: string;
  describedBy?: string;
  /** Whether a typed day may be chosen. */
  isOpen: (d: Date) => boolean;
  onInvalid: (problem: Problem | null) => void;
  /** The day read from what is typed so far, before it is chosen. */
  onPencil: (d: Date | undefined) => void;
  /** The typing is over, whatever came of it. */
  onDone: () => void;
  pencil?: Date;
  read?: ReadDate;
  /** What “3 days” counts from. */
  from?: Date;
  placeholder?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  name?: string;
  id?: string;
};

/** A typed date. Commits on Enter or blur; unreadable text stays put and is flagged. */
function DateEntry({ value, locale, label, onCommit, disabled, className, describedBy, isOpen, onInvalid, onPencil, onDone, pencil, read, from, placeholder, inputRef, name, id }: EntryProps) {
  const [text, setText] = useState(() => display(value, locale));
  const [bad, setBad] = useState(false);
  const shown = useRef(value);
  // when the value changes from the calendar, the text follows
  useEffect(() => {
    if (value?.getTime() === shown.current?.getTime() && text) return;
    shown.current = value;
    setText(display(value, locale));
    setBad(false);
    onInvalid(null);
  }, [value, locale]);

  const understand = (t: string) => parseTyped(t, locale, value ?? new Date()) ?? read?.(t, from);
  const type = (t: string) => {
    setText(t);
    setBad(false);
    onInvalid(null);
    // 1/2/20 may be on its way to 1/2/2027: wait for the whole year
    const half = /^\D*\d{1,4}\D\d{1,2}\D\d{1,3}$/.test(t.trim());
    onPencil(half || !t.trim() ? undefined : understand(t));
  };
  /** Moves the ring by some days, past any that can't be chosen. */
  const nudge = (by: number) => {
    let d = addDays(pencil ?? value ?? new Date(), by);
    for (let i = 0; i < 400 && !isOpen(d); i++) d = addDays(d, Math.sign(by));
    if (!isOpen(d)) return;
    setText(display(d, locale));
    setBad(false);
    onInvalid(null);
    onPencil(startOfDay(d));
  };

  const commit = () => {
    onPencil(undefined);
    onDone();
    if (!text.trim()) {
      setBad(false);
      onInvalid(null);
      if (value) onCommit(undefined);
      return;
    }
    const d = understand(text);
    const same = !!(d && value && isSameDay(d, value));
    if (!d || (!same && !isOpen(d))) {
      setBad(true);
      onInvalid(d ? { text: display(d, locale), why: "closed" } : { text: text.trim(), why: "unread" });
      return;
    }
    setBad(false);
    onInvalid(null);
    shown.current = d;
    setText(display(d, locale));
    if (!value || !isSameDay(d, value)) onCommit(d);
  };

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      name={name}
      autoComplete="off"
      spellCheck={false}
      aria-label={label}
      aria-invalid={bad || undefined}
      aria-describedby={describedBy}
      placeholder={placeholder ?? patternOf(locale)}
      disabled={disabled}
      value={text}
      onChange={(e) => type(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          nudge((e.key === "ArrowUp" ? -1 : 1) * (e.shiftKey ? 7 : 1));
        } else if (e.key === "Escape" && pencil) {
          setText(display(value, locale));
          onPencil(undefined);
        }
      }}
      data-slot="moon-date-entry"
      className={cn("h-full w-full min-w-0 bg-transparent px-3 text-inherit tabular-nums outline-none disabled:cursor-not-allowed", className)}
    />
  );
}

/* ---------- popover shell ---------- */

function CalendarButton({ label, disabled }: { label: string; disabled?: boolean }) {
  return (
    <Popover.Trigger data-slot="moon-date-picker-trigger" aria-label={label} disabled={disabled} className="moon-date-trigger moon-target">
      <CalendarDays aria-hidden className="size-4" />
    </Popover.Trigger>
  );
}

type PopupContainer = React.ComponentProps<typeof Popover.Portal>["container"];

function CalendarPopup({ label, anchor, container, typing, children }: { label: string; anchor: React.RefObject<HTMLDivElement | null>; container?: PopupContainer; typing: React.RefObject<boolean>; children: React.ReactNode }) {
  return (
    <Popover.Portal container={container}>
      <Popover.Positioner anchor={anchor} side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-50 outline-none">
        <Popover.Popup data-slot="moon-date-picker-popup" aria-label={label} initialFocus={false} finalFocus={() => !typing.current} className="moon-date-popup">
          {children}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  );
}

/** A suggested day, written the way the field reads it. */
function suggest(d: Date | undefined, locale: Locale) {
  return d && format(d, shortPattern(locale), { locale });
}

/** The pencil shared by a field and its calendar: typing opens the one and rings a day in the other. */
function usePencil(setOpen: (open: boolean) => void) {
  const [pencil, setPencil] = useState<Date | undefined>();
  /** The calendar was opened by typing, so the keyboard stays in the field. */
  const typing = useRef(false);
  const close = useRef(0);
  useEffect(() => () => clearTimeout(close.current), []);
  return {
    pencil,
    typing,
    onPencil: (d: Date | undefined) => {
      setPencil(d);
      if (!d) return;
      clearTimeout(close.current);
      typing.current = true;
      setOpen(true);
    },
    /** The ink is seen going down before the calendar leaves. */
    onInk: () => {
      if (!typing.current) return;
      clearTimeout(close.current);
      close.current = window.setTimeout(() => setOpen(false), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 620);
    },
  };
}

/** The day in pencil, in full: “Friday 8 January 2027, in 10 days”. */
function reading(d: Date, locale: Locale) {
  return locale.code.startsWith("en") ? `${format(d, "PPPP", { locale })}, ${awayInWords(d)}.` : format(d, "PPPP", { locale });
}

/** The line under the field: the hint, the day being typed, or what went wrong and a day that works. */
function Note({ id, problem, pencil, open, locale, example, hint }: { id: string; problem: Problem | null; pencil?: Date; open: (d: Date) => boolean; locale: Locale; example: () => string | undefined; hint?: React.ReactNode }) {
  if (!problem && !hint && !pencil) return null;
  const day = problem && example();
  return (
    <p id={id} data-slot="moon-date-picker-note" aria-live="polite" className={cn("min-h-[18px] text-[13px]/[18px]", problem ? "font-medium text-(--moon-destructive-text)" : "text-muted-foreground")}>
      {problem ? (
        <span className="moon-proof-note block">
          {problem.why === "closed" ? <>{problem.text} isn&rsquo;t available.</> : <>Can&rsquo;t read &ldquo;{problem.text}&rdquo;.</>}
          {day && ` Try ${day}.`}
        </span>
      ) : pencil ? (
        <span className="text-foreground">{open(pencil) ? reading(pencil, locale) : `${format(pencil, "PPPP", { locale })} isn’t available.`}</span>
      ) : (
        hint
      )}
    </p>
  );
}

type Shared = {
  /** date-fns locale for formats, parsing, week start and labels. Default en-US. */
  locale?: Locale;
  disabled?: boolean;
  /** Days that can't be chosen (any react-day-picker matcher). */
  disabledDays?: DayPickerProps["disabled"];
  /** A line under the field. If something typed can't be used, the reason takes its place, so nothing below moves. */
  hint?: React.ReactNode;
  /** Limit paging. */
  startMonth?: Date;
  endMonth?: Date;
  /** Reads words such as “next friday”. English locales have this already; pass your own for another language, or null for none. */
  read?: ReadDate | null;
  placeholder?: string;
  /** Where the calendar is put, if not at the end of the page. */
  container?: PopupContainer;
  className?: string;
  /** Accessible name of the whole control. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

export type DatePickerProps = Shared & {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  name?: string;
  id?: string;
};

/**
 * One date: type it in the locale's format, or open the calendar. The value
 * commits the moment a day is chosen and the calendar closes; typed text
 * commits on Enter or blur, and text it can't read is flagged, not lost.
 */
export function DatePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  locale = enUS,
  disabled,
  disabledDays,
  hint,
  startMonth,
  endMonth,
  read = wordsFor(locale),
  placeholder,
  container,
  className,
  name,
  id,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : own;
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState<Problem | null>(null);
  // the calendar hangs below the line that says how the words were read, never over it
  const whole = useRef<HTMLDivElement>(null);
  const errId = useId();
  const set = (d: Date | undefined) => {
    if (valueProp === undefined) setOwn(d);
    onValueChange?.(d);
  };
  const days = limits({ disabledDays, startMonth, endMonth });
  const example = () => suggest(days.next(value ?? new Date()), locale);
  const { pencil, typing, onPencil, onInk } = usePencil(setOpen);
  const change = (next: boolean) => {
    if (next) typing.current = false;
    setOpen(next);
  };

  return (
    <div ref={whole} data-slot="moon-date-picker" className={cn("flex w-full min-w-0 flex-col gap-1", className)}>
      <Popover.Root open={open} onOpenChange={change}>
        <div className="moon-proof-field moon-date-field h-9 pointer-coarse:h-11" data-open={open ? "" : undefined}>
          <DateEntry
            value={value}
            locale={locale}
            label={ariaLabel ?? (id ? undefined : "Date")}
            onCommit={set}
            onDone={onInk}
            onPencil={onPencil}
            pencil={pencil}
            read={read ?? undefined}
            placeholder={placeholder}
            disabled={disabled}
            describedBy={bad !== null || hint ? errId : undefined}
            isOpen={days.open}
            onInvalid={setBad}
            name={name}
            id={id}
          />
          <CalendarButton disabled={disabled} label={value ? `Choose date, ${format(value, "PPPP", { locale })} selected` : "Choose date"} />
          <span aria-hidden data-slot="moon-input-rule" />
        </div>
        <CalendarPopup label="Choose a date" anchor={whole} container={container} typing={typing}>
          <Calendar
            mode="single"
            autoFocus={!typing.current}
            pencil={pencil && days.open(pencil) ? pencil : undefined}
            locale={locale}
            selected={value}
            onSelect={(d) => {
              set(d);
              if (d) setOpen(false);
            }}
            disabled={disabledDays}
            startMonth={startMonth}
            endMonth={endMonth}
          />
        </CalendarPopup>
      </Popover.Root>
      <Note id={errId} problem={bad} pencil={pencil} open={days.open} locale={locale} example={example} hint={hint} />
    </div>
  );
}

export type DateRangePickerProps = Shared & {
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange | undefined) => void;
  /** Words for the two ends, on the slips and the fields. */
  labels?: Partial<RangeLabels>;
};

/**
 * A start and an end in one line. Type either date, or open the calendar:
 * the first day you choose is the start, the second the end, and the rule
 * is drawn between them. Choosing a third starts again.
 */
export function DateRangePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  locale = enUS,
  disabled,
  disabledDays,
  hint,
  startMonth,
  endMonth,
  read = wordsFor(locale),
  container,
  className,
  labels,
  "aria-label": ariaLabel = "Dates",
  "aria-labelledby": labelledBy,
}: DateRangePickerProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp !== undefined ? valueProp : own;
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState<Problem | null>(null);
  // the calendar hangs below the line that says how the words were read, never over it
  const whole = useRef<HTMLDivElement>(null);
  const errId = useId();
  const reduced = !!useReducedMotion();
  const start = labels?.start ?? "Start";
  const end = labels?.end ?? "End";
  const set = (r: DateRange | undefined) => {
    if (valueProp === undefined) setOwn(r);
    onValueChange?.(r);
  };
  // typed ends keep their order: an end before the start swaps them
  const setEnd = (which: "from" | "to", d: Date | undefined) => {
    const next = { from: value?.from, to: value?.to, [which]: d } as DateRange;
    if (next.from && next.to && isBefore(next.to, next.from)) set({ from: next.to, to: next.from });
    else set(next.from || next.to ? next : undefined);
  };
  const days = limits({ disabledDays, startMonth, endMonth });
  const example = () => suggest(days.next(value?.from ?? new Date()), locale);
  const { pencil, typing, onPencil, onInk } = usePencil(setOpen);
  const change = (next: boolean) => {
    if (next) typing.current = false;
    setOpen(next);
  };
  const nights = value?.from && value.to ? differenceInCalendarDays(value.to, value.from) + 1 : 0;
  const summary = useMemo(() => {
    if (!value?.from) return `Choose the ${start.toLowerCase()} date`;
    if (!value.to) return `${format(value.from, "PP", { locale })}. Now choose the ${end.toLowerCase()} date`;
    return `${format(value.from, "PP", { locale })} to ${format(value.to, "PP", { locale })}, ${nights} ${nights === 1 ? "day" : "days"}`;
  }, [value, locale, start, end, nights]);

  return (
    <div ref={whole} data-slot="moon-date-range-picker" role="group" aria-label={labelledBy ? undefined : ariaLabel} aria-labelledby={labelledBy} className={cn("flex w-full min-w-0 flex-col gap-1", className)}>
      <Popover.Root open={open} onOpenChange={change}>
        <div className="moon-proof-field moon-date-field h-9 pointer-coarse:h-11" data-open={open ? "" : undefined}>
          <DateEntry
            value={value?.from}
            locale={locale}
            // takes only its own width, so the dash follows the date
            className="supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:min-w-24 supports-[field-sizing:content]:flex-none supports-[field-sizing:content]:field-sizing-content pr-1.5"
            label={`${start} date`}
            onCommit={(d) => setEnd("from", d)}
            onDone={onInk}
            onPencil={onPencil}
            pencil={pencil}
            read={read ?? undefined}
            disabled={disabled}
            describedBy={bad !== null || hint ? errId : undefined}
            isOpen={days.open}
            onInvalid={setBad}
          />
          <span aria-hidden className="shrink-0 text-(--moon-subtle-foreground)">
            &ndash;
          </span>
          <DateEntry
            value={value?.to}
            locale={locale}
            className="pr-0.5 pl-1.5"
            label={`${end} date`}
            onCommit={(d) => setEnd("to", d)}
            onDone={onInk}
            onPencil={onPencil}
            pencil={pencil}
            read={read ?? undefined}
            // “3 days” here is three days from the start
            from={value?.from}
            disabled={disabled}
            describedBy={bad !== null || hint ? errId : undefined}
            isOpen={days.open}
            onInvalid={setBad}
          />
          <CalendarButton disabled={disabled} label={`Choose dates. ${summary}`} />
          <span aria-hidden data-slot="moon-input-rule" />
        </div>
        <CalendarPopup label="Choose dates" anchor={whole} container={container} typing={typing}>
          <Calendar
            mode="range"
            resetOnSelect
            autoFocus={!typing.current}
            pencil={pencil && days.open(pencil) ? pencil : undefined}
            locale={locale}
            selected={value}
            rangeLabels={{ start, end }}
            labels={{
              labelDayButton: (date, m) => {
                let label = dayName(date, locale);
                if (m.today) label = `Today, ${label}`;
                if (value?.from && isSameDay(date, value.from)) label += `, ${start.toLowerCase()}`;
                else if (value?.to && isSameDay(date, value.to)) label += `, ${end.toLowerCase()}`;
                else if (m.selected) label += ", selected";
                return label;
              },
            }}
            onSelect={(r, _day) => {
              set(r);
              // hold a beat so the rule is seen drawing; with no draw under reduced motion, close at once
              if (r?.from && r.to) {
                if (reduced) setOpen(false);
                else {
                  const days = differenceInCalendarDays(r.to, r.from);
                  setTimeout(() => setOpen(false), days * drawStep(days) + 160);
                }
              }
            }}
            disabled={disabledDays}
            startMonth={startMonth}
            endMonth={endMonth}
            footer={summary}
          />
        </CalendarPopup>
      </Popover.Root>
      <Note id={errId} problem={bad} pencil={pencil} open={days.open} locale={locale} example={example} hint={hint} />
    </div>
  );
}
