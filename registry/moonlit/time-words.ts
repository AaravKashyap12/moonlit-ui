/*
 * Reads a time the way it is said, and says it back in words.
 *
 * "half nine", "quarter to three", "930", "9.30pm", "noon", "in 20 minutes", "an hour later", "after lunch".
 * English, as it is spoken in Britain: "half nine" is 9:30. A bare "3" is taken as the afternoon and a bare "9"
 * as the morning, because that is what people nearly always mean; "03" or "3am" is the night. Times are minutes
 * after midnight.
 */

export type TimeEvent = { from: string; to: string; label: string };

const DAY = 1440;
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50 };

/** "9", "nine", "twenty five", "twenty-five", "a", "quarter". */
function count(s: string): number {
  const t = s.trim();
  if (/^\d{1,3}$/.test(t)) return Number(t);
  if (t === "a" || t === "an") return 1;
  if (/^(a )?quarter$/.test(t)) return 15;
  const n = NUMBERS.indexOf(t);
  if (n >= 0) return n;
  const [ten, one] = t.split(/[\s-]+/);
  if (!(ten in TENS)) return NaN;
  const o = one ? NUMBERS.indexOf(one) : 0;
  return o < 0 || o > 9 ? NaN : TENS[ten] + o;
}

export const wrap = (m: number) => ((m % DAY) + DAY) % DAY;
export const toMinutes = (s: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(s);
  return m ? Math.min(DAY, Number(m[1]) * 60 + Number(m[2])) : NaN;
};
export const fromMinutes = (m: number) => {
  const w = wrap(Math.round(m));
  return `${String(Math.floor(w / 60)).padStart(2, "0")}:${String(w % 60).padStart(2, "0")}`;
};
/** As it is printed: "09:30", or "9:30 am". */
export function printTime(m: number, hour12 = false) {
  if (!hour12) return fromMinutes(m);
  const w = wrap(Math.round(m));
  const h = Math.floor(w / 60);
  return `${h % 12 || 12}:${String(w % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

type Half = "am" | "pm" | "night" | null;

/** Puts an hour in the half of the day that was meant. `exact` is an hour written as on a 24-hour clock. */
function place(hour: number, half: Half, exact: boolean) {
  if (hour > 24) return NaN;
  if (hour > 12 || hour === 0) return hour % 24;
  if (half === "am") return hour % 12;
  if (half === "pm") return (hour % 12) + 12;
  if (half === "night") return hour >= 6 && hour < 12 ? hour + 12 : hour % 12;
  if (exact) return hour;
  return hour < 7 ? hour + 12 : hour;
}

export type SayTime = { from?: number; now?: number; events?: TimeEvent[] };

/** The time that was said, in minutes after midnight, or null. `from` is the time already there. */
export function sayTime(text: string, { from = 540, now, events = [] }: SayTime = {}): number | null {
  let s = text
    .toLowerCase()
    .replace(/[“”"!?]/g, "")
    .replace(/\bo['’]?\s?clock\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(at|around|about|say|make it|let's say|by) /, "");
  if (!s) return null;

  // something in the day: "after lunch", "before the review", "10 minutes after standup"
  const by = /^(?:(.+?) (?:minutes?|mins?) )?(before|after) (?:the |my )?(.+)$/.exec(s);
  if (by && events.length) {
    const found = events.find((e) => e.label.toLowerCase() === by[3]) ?? events.find((e) => e.label.toLowerCase().split(/\s+/).some((w) => by[3].length > 2 && w.startsWith(by[3]))) ?? events.find((e) => by[3].length > 3 && e.label.toLowerCase().includes(by[3]));
    const gap = by[1] ? count(by[1]) : 0;
    if (found && !Number.isNaN(gap)) return by[2] === "after" ? wrap(toMinutes(found.to) + gap) : wrap(toMinutes(found.from) - gap);
  }

  if (/^(noon|midday)$/.test(s)) return 720;
  if (s === "midnight") return 0;
  if (s === "now") return now ?? null;

  // from now, or from the time already there
  const amount = (t: string): number => {
    if (/^half an hour$/.test(t)) return 30;
    const both = /^(.+?) ?(?:hours?|hrs?|h)(?: (?:and )?(.+?)(?: ?(?:minutes?|mins?|m))?)?$/.exec(t);
    if (both) {
      const rest = both[2] ? (both[2] === "a half" || both[2] === "half" ? 30 : count(both[2])) : 0;
      return (both[1] === "half an" ? 0.5 : count(both[1])) * 60 + rest;
    }
    const m = /^(.+?) ?(?:minutes?|mins?|m)?$/.exec(t);
    return m ? count(m[1]) : NaN;
  };
  const later = /^in (.+)$/.exec(s);
  if (later) {
    const n = amount(later[1]);
    if (!Number.isNaN(n)) return now === undefined ? null : wrap(now + n);
  }
  const moved = /^(.+) (later|earlier|sooner)$/.exec(s) ?? (/^[+-]/.test(s) ? [s, s.slice(1).trim(), s[0] === "+" ? "later" : "earlier"] : null);
  if (moved) {
    const n = amount(moved[1]);
    return Number.isNaN(n) ? null : wrap(from + (moved[2] === "later" ? n : -n));
  }

  let half: Half = null;
  const part = /\s?(?:in the |at |this )?(morning|afternoon|evening|night|tonight)$/.exec(s);
  if (part) {
    half = part[1] === "morning" ? "am" : part[1] === "night" ? "night" : "pm";
    s = s.slice(0, part.index).trim();
  }
  const ap = /\s?(a|p)\.?(m)?\.?$/.exec(s);
  if (ap && /\d\s?(a|p)\.?m?\.?$|(\w) (am|pm)$/.test(s)) {
    half = ap[1] === "a" ? "am" : "pm";
    s = s.slice(0, ap.index).trim();
  }

  const at = (hour: number, minutes: number, exact = false) => {
    const h = place(hour, half, exact);
    return Number.isNaN(h) || Number.isNaN(minutes) || minutes >= 60 ? null : wrap(h * 60 + minutes);
  };
  // digits: 9, 09, 930, 2130, 9:30, 9.30, 9h30, 9 30
  const digits = /^(\d{1,2})(?:\s?[:.h ]\s?(\d{1,2})?)?$/.exec(s) ?? /^(\d{1,2})(\d{2})$/.exec(s);
  if (digits) {
    const typed = digits[2] ?? "0";
    return at(Number(digits[1]), Number(typed.length === 1 && digits[2] ? typed + "0" : typed), digits[1][0] === "0");
  }
  // words: half past nine, half nine, quarter to three, twenty five past 4, nine thirty
  const past = /^(half|.+?)(?: minutes?)? (past|to|after|before) (.+)$/.exec(s);
  if (past) {
    const m = past[1] === "half" ? 30 : count(past[1]);
    const named = { noon: 720, midday: 720, midnight: 0 }[past[3]];
    if (named !== undefined && m < 60) return wrap(/past|after/.test(past[2]) ? named + m : named - m);
    const h = count(past[3]);
    if (Number.isNaN(m) || Number.isNaN(h) || m > 59 || h > 24) return null;
    const hour = at(h, 0);
    if (hour === null) return null;
    return wrap(/past|after/.test(past[2]) ? hour + m : hour - m);
  }
  const halfPast = /^half (.+)$/.exec(s);
  if (halfPast) return at(count(halfPast[1]), 30);
  if (/quarter|^an?$/.test(s)) return null;
  const whole = count(s);
  if (!Number.isNaN(whole)) return at(whole, 0);
  const [h, ...m] = s.split(" ");
  return m.length ? at(count(h), count(m.join(" ").replace(/^(oh|o) /, ""))) : null;
}

/** The time in two short pieces: ["Half past nine", "in the morning"]. */
export function timeInWords(minutes: number): [string, string] {
  const t = wrap(Math.round(minutes));
  if (t === 0) return ["Midnight", ""];
  if (t === 720) return ["Noon", ""];
  const h = Math.floor(t / 60);
  const m = t % 60;
  const part = m > 30 && m % 5 === 0 && (h === 11 || h === 23) ? "" : h < 5 || h >= 22 ? "at night" : h < 12 ? "in the morning" : h < 18 ? "in the afternoon" : "in the evening";
  const hour = (n: number) => NUMBERS[n % 12 || 12];
  const said = (n: number) => (n === 15 ? "quarter" : n === 25 ? "twenty-five" : n === 20 ? "twenty" : NUMBERS[n]);
  let words = hour(h);
  if (m % 5) words = m < 10 ? `${words} oh ${NUMBERS[m]}` : `${words} ${m < 20 ? NUMBERS[m] : `${Object.keys(TENS)[Math.floor(m / 10) - 2]}${m % 10 ? `-${NUMBERS[m % 10]}` : ""}`}`;
  else if (m === 30) words = `half past ${words}`;
  else if (m > 30) words = `${said(60 - m)} to ${h === 23 ? "midnight" : h === 11 ? "noon" : hour(h + 1)}`;
  else if (m) words = `${said(m)} past ${words}`;
  return [words[0].toUpperCase() + words.slice(1), part];
}

/** "3 h 40 min". */
export function lasting(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}
