import { daysIn, fromParts, mondayOf, partsOf, sayDay, weekdayName, weekdayOf, type Day } from "./day-sums";

/*
 * Reads a rule as people say it, says it back, and works out the days. English only.
 *
 * It owns up to two things. "Every second Thursday" means two different things, and both are given. And some rules
 * have holes in them: there is no 31st in half the months, and a fifth Friday comes four times a year.
 */

export type RepeatRule = {
  every: number;
  unit: "day" | "week" | "month" | "year";
  /** For weeks: 0 is Monday. */
  on?: number[];
  /** For months and years: the date, or -1 for the last day. */
  date?: number;
  /** For months: "the second Thursday" is { week: 2, day: 3 }. -1 is the last. */
  nth?: { week: number; day: number };
  /** For years: 0 is January. */
  month?: number;
  /** "09:30" */
  time?: string;
  until?: Day;
  times?: number;
};
export type Reading = { rule: RepeatRule; /** What else it could have meant. */ or?: RepeatRule };

const NUMBER: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const ORDER: Record<string, number> = { first: 1, second: 2, other: 2, third: 3, fourth: 4, fifth: 5, last: -1, alternate: 2 };
const DAYS = /\b(mon|tue|wed|thu|fri|sat|sun)(?:s|nes|rs|ur|r)?(?:day)?s?\b/g;
const SHORT = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/;
/** Every word it understands. One it doesn't is a reason to say so, and not to guess. */
const KNOWN = /^(?:every|each|on|the|of|in|and|&|a|once|per|other|alternate|first|second|third|fourth|fifth|last|days?|daily|weeks?|weekly|fortnight|fortnightly|biweekly|months?|monthly|quarters?|quarterly|years?|yearly|annually|weekdays?|weekends?|work|working|workdays?|end|monthend|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,3}(?:st|nd|rd|th)?|(?:mon|tue|wed|thu|fri|sat|sun)(?:s|nes|rs|ur|r)?(?:day)?s?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*)$/;
const numberOf = (w: string) => NUMBER[w] ?? (/^\d+$/.test(w) ? Number(w) : NaN);
const orderOf = (w: string) => ORDER[w] ?? (/^\d+(?:st|nd|rd|th)$/.test(w) ? parseInt(w) : NaN);

export function readRule(text: string, start: Day): Reading | null {
  let t = ` ${text.toLowerCase().replace(/,|\.(?!\d)/g, " ").replace(/\s+/g, " ").trim()} `;
  if (!t.trim()) return null;
  const extra: Partial<RepeatRule> = {};
  // at what time
  t = t.replace(/ (?:at |@ ?)(\d{1,2})(?:[:.](\d{2}))? ?(am|pm)?(?= )/, (_, h, m, half) => {
    const hour = (Number(h) % (half ? 12 : 24)) + (half === "pm" ? 12 : 0);
    extra.time = `${String(hour).padStart(2, "0")}:${m ?? "00"}`;
    return " ";
  });
  t = t.replace(/ at (noon|midday|midnight)(?= )/, (_, w) => ((extra.time = w === "midnight" ? "00:00" : "12:00"), " "));
  // for how long
  t = t.replace(/ (\w+) times(?= )/, (all, w) => (Number.isNaN(numberOf(w)) ? all : ((extra.times = numberOf(w)), " ")));
  t = t.replace(/ (?:until|till|to|up to) (?:the )?(?:end of )?(?:(\d{1,2})(?:st|nd|rd|th)? (?:of )?)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: (\d{4}))?(?= )/, (_, d, m, y) => {
    const now = partsOf(start);
    const month = MONTHS.indexOf(m);
    const year = y ? Number(y) : month < now.m ? now.y + 1 : now.y;
    extra.until = fromParts(year, month, d ? Number(d) : daysIn(year, month));
    return " ";
  });
  t = t.replace(/ for (\w+) (day|week|month|year)s?(?= )/, (all, w, u) => {
    const n = numberOf(w);
    if (Number.isNaN(n)) return all;
    const p = partsOf(start);
    extra.until = (u === "day" ? start + n : u === "week" ? start + n * 7 : u === "month" ? fromParts(p.y, p.m + n, p.d) : fromParts(p.y + n, p.m, p.d)) - 1;
    return " ";
  });
  const give = (rule: RepeatRule, or?: RepeatRule): Reading => ({ rule: { ...rule, ...extra }, or: or && { ...or, ...extra } });

  if (!t.trim().split(" ").every((w) => KNOWN.test(w))) return null;
  // "the 2nd and 4th Tuesday" is two rules
  if (/ (?:first|second|third|fourth|\d{1,2}(?:st|nd|rd|th)) (?:and|&) (?:the )?(?:first|second|third|fourth|fifth|last|\d{1,2}(?:st|nd|rd|th)) /.test(t)) return null;
  // days of the week that are named
  let on = [...t.matchAll(DAYS)].map((m) => SHORT.indexOf(m[1]));
  if (/ (?:week ?days?|working days?|work ?days?) /.test(t)) on = [0, 1, 2, 3, 4];
  if (/ week ?ends? /.test(t)) on = [5, 6];
  on = [...new Set(on)].sort((a, b) => a - b);
  const monthly = / month(?:s|ly)? /.test(t) || / (?:each|every) quarter /.test(t);
  const every = (() => {
    const m = / (?:every|each) (\w+) (?:day|week|month|year)s? /.exec(t);
    const n = m ? (Number.isNaN(numberOf(m[1])) ? orderOf(m[1]) : numberOf(m[1])) : NaN;
    if (n > 0) return n;
    const of = / of (?:every|each) (\w+) months? /.exec(t);
    const k = of ? (Number.isNaN(numberOf(of[1])) ? orderOf(of[1]) : numberOf(of[1])) : NaN;
    return k > 0 ? k : 1;
  })();

  // "the last Friday of the month"
  const nth = / (first|second|third|fourth|fifth|last|\d(?:st|nd|rd|th)) (mon|tue|wed|thu|fri|sat|sun)(?:s|nes|rs|ur|r)?(?:day)?s? /.exec(t); // whole names of days: "month" begins with "mon"
  if (nth && monthly) return give({ every: / quarter /.test(t) ? 3 : every, unit: "month", nth: { week: orderOf(nth[1]), day: SHORT.indexOf(nth[2]) } });
  if (/ (?:last (?:day )?|end )(?:of|in) (?:the |every |each )?(?:\w+ )?months? | last day (?:of|in) | month ?end /.test(t)) return give({ every, unit: "month", date: -1 });
  // "every second Thursday": every two weeks, or the second one of the month
  const gap = / (?:every|each) (other|alternate|second|third|fourth|\d(?:nd|rd|th)) (?:mon|tue|wed|thu|fri|sat|sun)/.exec(t);
  if (gap && on.length) {
    const n = orderOf(gap[1]);
    return give({ every: n, unit: "week", on }, /other|alternate/.test(gap[1]) || on.length > 1 ? undefined : { every: 1, unit: "month", nth: { week: n, day: on[0] } });
  }
  // "every 5 May"
  const m = MONTH.exec(t);
  const day = / (?:the )?(\d{1,2})(?:st|nd|rd|th)? /.exec(t.replace(/ (?:every|each) \d+ (?:day|week|month|year)s? /, " "));
  if (m && day) return give({ every, unit: "year", month: MONTHS.indexOf(m[1]), date: Number(day[1]) });
  const dated = / (?:the )?(\d{1,2})(?:st|nd|rd|th) /.exec(t);
  if (dated && Number(dated[1]) > 0 && Number(dated[1]) < 32) return give({ every: / quarter/.test(t) ? 3 : every, unit: "month", date: Number(dated[1]) });
  // "the first of every month", "the third day of the month", "every month on the first"
  const named = / (first|second|third|fourth|fifth) (?:day )?(?:of|in) | on (?:the )?(first|second|third|fourth|fifth) $/.exec(t);
  const order = named && orderOf(named[1] ?? named[2]);
  if (order && m) return give({ every, unit: "year", month: MONTHS.indexOf(m[1]), date: order });
  if (order && monthly && !on.length) return give({ every: / quarter/.test(t) ? 3 : every, unit: "month", date: order });
  if (on.length) return give({ every: / (?:fortnight|fortnightly|biweekly) /.test(t) ? 2 : every, unit: "week", on });
  // something was said that none of these heard: better to say so than to leave it out
  if (/ (?:first|second|third|fourth|fifth|last|end) /.test(t.replace(/ (?:every|each) (?:second|third|fourth|fifth) (?:day|week|month|quarter|year)s? /g, " "))) return null;
  const p = partsOf(start);
  if (/ (?:fortnight|fortnightly|biweekly) /.test(t)) return give({ every: 2, unit: "week", on: [weekdayOf(start)] });
  if (/ (?:daily|(?:every|each) (?:\w+ )?days?) /.test(t)) return give({ every, unit: "day" });
  if (/ (?:weekly|(?:every|each) (?:\w+ )?weeks?) /.test(t)) return give({ every, unit: "week", on: [weekdayOf(start)] });
  if (/ quarter(?:ly)? /.test(t)) return give({ every: 3, unit: "month", date: p.d });
  if (monthly) return give({ every, unit: "month", date: p.d });
  if (/ (?:yearly|annually|(?:every|each) (?:\w+ )?years?) /.test(t)) return give({ every, unit: "year", month: p.m, date: p.d });
  return null;
}

const nthName = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
const WORDS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NTH: Record<string, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", "-1": "last" };
const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);

/** Says it back so that it can mean only one thing. */
export function sayRule(r: RepeatRule, locale = "en-GB"): string {
  const n = r.every;
  const many = (u: string) => (n === 1 ? `every ${u}` : `every ${WORDS[n] ?? n} ${u}s`);
  let s = "";
  if (r.unit === "day") s = many("day");
  if (r.unit === "week") {
    const on = r.on ?? [];
    const named = on.join() === "0,1,2,3,4" ? "weekday" : on.join() === "5,6" ? "weekend" : and(on.map((d) => weekdayName(d, locale)));
    s = n === 1 ? `every ${named}` : `${many("week")}, on ${named === "weekday" ? "weekdays" : named}`;
  }
  if (r.unit === "month") s = r.nth ? `on the ${NTH[r.nth.week]} ${weekdayName(r.nth.day, locale)} of ${many("month")}` : `on the ${r.date === -1 ? "last day" : nthName(r.date!)} of ${many("month")}`;
  if (r.unit === "year") s = `${many("year")}, on ${sayDay(fromParts(2028, r.month!, r.date!), locale)}`;
  if (r.unit === "month" && n > 1) s = s.replace(" of every", ", every");
  s += r.time ? ` at ${r.time}` : "";
  s += r.until !== undefined ? `, until ${sayDay(r.until, locale)}` : r.times ? `, ${WORDS[r.times] ?? r.times} times` : "";
  return s[0].toUpperCase() + s.slice(1);
}

export type Hit = { day: Day; lost?: undefined } | { /** The first of a month that hasn't got one. */ lost: Day; day?: undefined };
/** The next days, and the months it misses on the way. */
export function daysOf(r: RepeatRule, start: Day, want: number): Hit[] {
  const out: Hit[] = [];
  let n = 0;
  const most = Math.min(want, r.times ?? Infinity);
  const add = (d: Day) => {
    if (d < start || n >= most || (r.until !== undefined && d > r.until)) return;
    out.push({ day: d });
    n++;
  };
  const p = partsOf(start);
  if (r.unit === "day") for (let i = 0; i < want; i++) add(start + i * r.every);
  if (r.unit === "week") {
    const on = r.on ?? [weekdayOf(start)];
    // counted from the first week that has one
    let week = mondayOf(start);
    if (!on.some((d) => week + d >= start)) week += 7;
    for (let i = 0; i <= want; i++) for (const d of on) add(week + i * r.every * 7 + d);
  }
  if (r.unit === "month")
    for (let i = 0; i < want * 13 && n < most; i++) {
      const first = fromParts(p.y, p.m + i, 1);
      const { y, m } = partsOf(first);
      const long = daysIn(y, m);
      let d: number;
      if (r.nth) {
        const lead = (r.nth.day - weekdayOf(first) + 7) % 7;
        d = r.nth.week > 0 ? 1 + lead + (r.nth.week - 1) * 7 : long - ((weekdayOf(first + long - 1) - r.nth.day + 7) % 7);
      } else d = r.date === -1 ? long : r.date!;
      // the gap is counted from the first month that isn't already over
      if (i === 0 && first + d - 1 < start && d <= long) {
        p.m += 1;
        i = -1;
        continue;
      }
      if (i % r.every) continue;
      if (r.until !== undefined && first > r.until) break;
      if (d > long) out.push({ lost: first });
      else add(first + d - 1);
    }
  if (r.unit === "year")
    for (let i = 0; i < want * 9 && n < most; i++) {
      const y = p.y + i * r.every;
      if (r.date! > daysIn(y, r.month!)) out.push({ lost: fromParts(y, r.month!, 1) });
      else add(fromParts(y, r.month!, r.date!));
    }
  return out;
}

const CODE = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
/** As calendars write it: "FREQ=WEEKLY;INTERVAL=2;BYDAY=TH". */
export function toRRule(r: RepeatRule) {
  return [
    `FREQ=${{ day: "DAILY", week: "WEEKLY", month: "MONTHLY", year: "YEARLY" }[r.unit]}`,
    r.every > 1 && `INTERVAL=${r.every}`,
    r.unit === "week" && r.on?.length && `BYDAY=${r.on.map((d) => CODE[d]).join()}`,
    r.nth && `BYDAY=${r.nth.week}${CODE[r.nth.day]}`,
    r.month !== undefined && `BYMONTH=${r.month + 1}`,
    r.date !== undefined && `BYMONTHDAY=${r.date}`,
    r.until !== undefined && `UNTIL=${new Date(r.until * 864e5).toISOString().slice(0, 10).replace(/-/g, "")}`,
    r.times && `COUNT=${r.times}`,
  ]
    .filter(Boolean)
    .join(";");
}
