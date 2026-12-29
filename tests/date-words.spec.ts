import { expect, test } from "@playwright/test";
import { format } from "date-fns";
import { awayInWords, readDateWords } from "../registry/moonlit/date-words";

/** No browser needed: one engine is enough. */
test.skip(({ browserName }) => browserName !== "chromium", "the same in every browser");

// a Tuesday
const today = new Date(2026, 11, 29);
const said: [string, string | undefined][] = [
  ["today", "2026-12-29"],
  ["tomorrow", "2026-12-30"],
  ["Fri", "2027-01-01"],
  ["this friday", "2027-01-01"],
  ["next friday", "2027-01-08"],
  ["Next fr", "2027-01-08"],
  ["last friday", "2026-12-25"],
  ["tuesday", "2027-01-05"],
  ["last tuesday", "2026-12-22"],
  ["friday week", "2027-01-08"],
  ["a week on friday", "2027-01-08"],
  ["in 2 weeks", "2027-01-12"],
  ["two weeks", "2027-01-12"],
  ["2w", "2027-01-12"],
  ["+3d", "2027-01-01"],
  ["in a month", "2027-01-29"],
  ["a fortnight", "2027-01-12"],
  ["3 days ago", "2026-12-26"],
  ["next week", "2027-01-04"],
  ["weekend", "2027-01-02"],
  ["end of month", "2026-12-31"],
  ["end of february", "2027-02-28"],
  ["start of march", "2027-03-01"],
  ["the 15th", "2027-01-15"],
  ["15 jan", "2027-01-15"],
  ["Jan 15", "2027-01-15"],
  ["Fri 15 January", "2027-01-15"],
  ["15 Jan 2028", "2028-01-15"],
  ["29 feb", "2028-02-29"],
  ["31 dec", "2026-12-31"],
  ["christmas", "2027-12-25"],
  ["new year’s eve", "2026-12-31"],
  // half a word, or no such day: say nothing rather than guess
  ["t", undefined],
  ["next", undefined],
  ["j", undefined],
  ["ma", undefined],
  ["31 april", undefined],
  ["soon", undefined],
  ["2", undefined],
];

test("a date is read the way it is said", () => {
  const read = said.map(([text]) => [text, readDateWords(text, { today })] as const).map(([text, d]) => [text, d && format(d, "yyyy-MM-dd")]);
  expect(read).toEqual(said);
});

test("a length of time counts from the start of a range", () => {
  expect(format(readDateWords("3 days", { today, from: new Date(2027, 2, 1) })!, "yyyy-MM-dd")).toBe("2027-03-04");
  expect(awayInWords(new Date(2027, 0, 8), today)).toBe("in 10 days");
});
