import { addDays, addMonths, addWeeks, addYears, endOfMonth, getDay, isBefore, startOfDay, startOfMonth, startOfWeek } from "date-fns";

/*
 * Reads a date the way it is said: “fri”, “next friday”, “in 2 weeks”, “the 15th”, “end of march”.
 *
 * English. A date with no year is the next one there is, never one already gone. “Friday” is the first
 * Friday after today; “next Friday” is the one in next week. People differ on that, so show the day it
 * was read as while it is being typed.
 */

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const FEASTS: [RegExp, number, number][] = [
  [/^(christmas|xmas) eve$/, 11, 24],
  [/^(christmas|xmas)( day)?$/, 11, 25],
  [/^boxing day$/, 11, 26],
  [/^new year'?s eve$/, 11, 31],
  [/^new year('?s)?( day)?$/, 0, 1],
  [/^valentine'?s?( day)?$/, 1, 14],
  [/^halloween$/, 9, 31],
];

/** The one word in `list` that `s` begins, given at least `least` letters of it. */
function begun(list: string[], s: string, least: number) {
  const found = s.length >= least ? list.flatMap((w, i) => (w.startsWith(s) || (s === "sept" && w === "september") ? [i] : [])) : [];
  return found.length === 1 ? found[0] : -1;
}
const dayOf = (s: string) => begun(DAYS, s.replace(/^(tues|thurs|thur|weds)$/, (m) => m.slice(0, m === "weds" ? 3 : m === "tues" ? 4 : 5)), 2);
const monthOf = (s: string) => begun(MONTHS, s, 3);
const count = (s: string) => (/^\d{1,3}$/.test(s) ? Number(s) : s === "a" || s === "an" ? 1 : NUMBERS.indexOf(s));

/** A real day of that month, or nothing: there is no 31 April. */
function make(year: number, month: number, day: number) {
  const d = new Date(year, month, day);
  return d.getMonth() === month && d.getDate() === day ? d : undefined;
}
/** The first such day that isn't over. 29 February may be a few years off. */
function coming(today: Date, month: number, day: number) {
  for (let y = 0; y < 9; y++) {
    const d = make(today.getFullYear() + y, month, day);
    if (d && !isBefore(d, today)) return d;
  }
  return undefined;
}

export type DateWordsOptions = {
  /** What “today” is. */
  today?: Date;
  /** What “in 3 days” counts from, if not today: the start of a range, say. */
  from?: Date;
  /** The first day of the week: 0 is Sunday. Default 1. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

export function readDateWords(text: string, { today: now = new Date(), from, weekStartsOn = 1 }: DateWordsOptions = {}): Date | undefined {
  const today = startOfDay(now);
  const base = startOfDay(from ?? today);
  const t = text
    .toLowerCase()
    .replace(/[.,’]/g, (c) => (c === "’" ? "'" : " "))
    .replace(/\b(the|on|of|by|at)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return undefined;

  if (/^(today|now|tod)$/.test(t)) return today;
  if (/^(tomorrow|tomorow|tommorow|tomorro|tmrw|tmr|tom|tmw)$/.test(t)) return addDays(today, 1);
  if (/^yesterday$/.test(t)) return addDays(today, -1);
  if (/^day after tomorrow$/.test(t)) return addDays(today, 2);
  for (const [word, m, d] of FEASTS) if (word.test(t)) return coming(today, m, d);

  /* friday · this friday · next friday · last friday · friday week · a week friday */
  const first = (day: number) => addDays(today, ((day - getDay(today) + 6) % 7) + 1);
  const named = /^(?:(this|next|last|coming) )?([a-z]+)( week)?$/.exec(t);
  if (named) {
    const [, which, word, later] = named;
    const day = dayOf(word);
    if (day >= 0) {
      if (which === "next") return addDays(startOfWeek(addWeeks(today, 1), { weekStartsOn }), (day - weekStartsOn + 7) % 7);
      if (which === "last") return addDays(today, -(((getDay(today) - day + 6) % 7) + 1));
      return addWeeks(first(day), later ? 1 : 0);
    }
  }
  const weekOn = /^(a|one|two|\d) weeks? ([a-z]+)$/.exec(t);
  if (weekOn && dayOf(weekOn[2]) >= 0) return addWeeks(first(dayOf(weekOn[2])), count(weekOn[1]));

  /* in 3 days · 2w · a fortnight · 3 days ago */
  const span = /^(?:in )?\+?(\d{1,3}|[a-z]+) ?(days?|d|weeks?|wks?|w|fortnights?|months?|mos?|m|years?|yrs?|y)( ago| before| earlier)?(?: later| from now| time| after)?$/.exec(t.replace(/'s? time$/, ""));
  if (span) {
    const n = count(span[1]) * (span[3] ? -1 : 1);
    if (count(span[1]) >= 0) {
      const unit = span[2][0];
      if (unit === "d") return addDays(base, n);
      if (unit === "w") return addWeeks(base, n);
      if (unit === "f") return addWeeks(base, n * 2);
      return unit === "m" ? addMonths(base, n) : addYears(base, n);
    }
  }
  if (/^(in )?fortnight$/.test(t)) return addWeeks(base, 2);

  /* next week · this weekend · end of month · start of march */
  if (/^next week$/.test(t)) return startOfWeek(addWeeks(today, 1), { weekStartsOn });
  if (/^(this )?weekend$/.test(t)) return getDay(today) === 6 ? today : first(6);
  if (/^next month$/.test(t)) return startOfMonth(addMonths(today, 1));
  if (/^next year$/.test(t)) return new Date(today.getFullYear() + 1, 0, 1);
  if (/^(eom|month end|end( this)? month)$/.test(t)) return endOfMonthDay(today);
  if (/^end next month$/.test(t)) return endOfMonthDay(addMonths(today, 1));
  if (/^(eoy|year end|end( this)? year)$/.test(t)) return new Date(today.getFullYear(), 11, 31);
  if (/^end( this)? week$/.test(t)) return getDay(today) === 5 ? today : first(5);
  const edge = /^(start|beginning|end|middle|mid) ?([a-z]+)$/.exec(t);
  if (edge && monthOf(edge[2]) >= 0) {
    const m = monthOf(edge[2]);
    if (edge[1] === "end") {
      const last = endOfMonthDay(new Date(today.getFullYear(), m, 1));
      return isBefore(last, today) ? endOfMonthDay(new Date(today.getFullYear() + 1, m, 1)) : last;
    }
    return coming(today, m, edge[1].startsWith("mid") ? 15 : 1);
  }

  /* 15th · 15 jan · jan 15 · fri 15 jan · 15 jan 2027 */
  const words = t.split(" ").filter((w, _, all) => !(all.length > 1 && dayOf(w) >= 0 && monthOf(w) < 0));
  const nth = (w: string | undefined) => (w && /^\d{1,2}(st|nd|rd|th)?$/.test(w) ? parseInt(w, 10) : 0);
  if (words.length === 1 && /^\d{1,2}(st|nd|rd|th)$/.test(words[0])) {
    for (let i = 0; i < 12; i++) {
      const m = addMonths(startOfMonth(today), i);
      const d = make(m.getFullYear(), m.getMonth(), nth(words[0]));
      if (d && !isBefore(d, today)) return d;
    }
  }
  if (words.length === 2 || words.length === 3) {
    const flip = monthOf(words[0]) >= 0;
    const month = monthOf(flip ? words[0] : words[1]);
    const day = nth(flip ? words[1] : words[0]);
    if (month >= 0 && day) {
      if (words.length === 2) return coming(today, month, day);
      if (/^\d{4}$/.test(words[2])) return make(Number(words[2]), month, day);
    }
  }
  return undefined;
}

const endOfMonthDay = (d: Date) => startOfDay(endOfMonth(d));

/** How far off it is, said plainly: “tomorrow”, “in 10 days”, “3 days ago”. */
export function awayInWords(d: Date, now = new Date()) {
  const n = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  if (n < 0) return `${-n} days ago`;
  if (n > 27 && n < 335) return `in ${Math.round(n / 30.4)} ${Math.round(n / 30.4) === 1 ? "month" : "months"}`;
  return n >= 335 ? "in a year or more" : `in ${n} days`;
}
