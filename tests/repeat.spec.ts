import { readRule, sayRule } from "../registry/moonlit/repeat-words";
import { expect, open, test } from "./watch";

test("what is ambiguous is said, and the other meaning is one press away", async ({ page }) => {
  await open(page, "/preview/repeat?state=second");
  const said = page.getByRole("status");
  const next = page.getByRole("list", { name: "The next five" });
  await expect(said).toContainText("Every two weeks, on Thursday");
  await expect(next.getByRole("listitem")).toHaveText(["14 Jan", "28 Jan", "11 Feb", "25 Feb", "11 Mar"]);
  await page.getByRole("button", { name: "Or on the second Thursday of every month?" }).click();
  await expect(next.getByRole("listitem")).toHaveText(["14 Jan", "11 Feb", "11 Mar", "8 Apr", "13 May"]);
});

test("the months with no 31st are named, and the last day will do", async ({ page }) => {
  await open(page, "/preview/repeat?state=lost");
  await expect(page.getByText(/^No 31st in/)).toContainText("February, April, June, September and November");
  await page.getByRole("button", { name: "Use the last day" }).click();
  await expect(page.getByRole("status")).toContainText("On the last day of every month");
  await expect(page.getByRole("list").getByRole("listitem")).toHaveText(["31 Jan", "28 Feb", "31 Mar", "30 Apr", "31 May"]);
});

test("one that falls on a holiday is skipped, and the words follow the weekdays", async ({ page }) => {
  await open(page, "/preview/repeat?state=holiday");
  await expect(page.getByText("26 March is Good Friday")).toBeVisible();
  await page.getByRole("button", { name: "Skip it" }).click();
  await expect(page.getByRole("button", { name: "Friday 26 March, Good Friday, skipped" })).toBeVisible();
  await page.getByRole("button", { name: "Monday", exact: true }).click();
  await page.getByRole("button", { name: "Wednesday", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Every Monday and Wednesday at 09:30");
});

const START = Math.floor(Date.UTC(2027, 0, 14) / 864e5);
const means: [said: string, means: string | null][] = [
  ["the first of every month", "On the 1st of every month"],
  ["first of the month", "On the 1st of every month"],
  ["every month on the first", "On the 1st of every month"],
  ["the third day of every month at 9", "On the 3rd of every month at 09:00"],
  ["the end of every month", "On the last day of every month"],
  ["the last of the month", "On the last day of every month"],
  ["the first of every second month", "On the 1st, every two months"],
  ["the first of May", "Every year, on 1 May"],
  ["the last Friday of the month", "On the last Friday of every month"],
  ["every second week", "Every two weeks, on Thursday"],
  ["every month", "On the 14th of every month"],
  ["every second month", "On the 14th, every two months"],
  ["the second Wednesday of every month", "On the second Wednesday of every month"],
  // it says that it hasn't understood, and leaves nothing out
  ["the 1st and 15th of every month", null],
  ["every month in the second week", null],
];
for (const [said, says] of means)
  test(`“${said}” is ${says ? `“${says}”` : "not a rule yet"}`, () => {
    const read = readRule(said, START);
    expect(read && sayRule(read.rule)).toBe(says);
  });
