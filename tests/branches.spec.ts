import { readBranches } from "../registry/moonlit/branch-words";
import { expect, open, sound, test } from "./look";

const show = (texts: string[], now = 0) => readBranches(texts, now)?.map((p) => (p.options ? `[${p.options.join("|")}]` : p.text)).join("");
test("it finds the words that differ", () => {
  expect(show(["Which are late this month?", "Which are late this year?"])).toBe("Which are late this [month|year]?");
  expect(show(["Late invoices", "Late invoices for Halden"], 1)).toBe("Late [invoices|invoices for Halden]");
  expect(show(["Short note to Ines", "Firm note to Tom"])).toBe("[Short|Firm] note to [Ines|Tom]");
  expect(show(["A b c", "x y z q"])).toBeUndefined();
  expect(show(["Same", "Same"])).toBeUndefined();
  // whichever is active, its own text is what stands there
  for (const [i, t] of ["Pay Ann £5 today.", "Pay Bo £5 on Friday, please."].entries()) expect(readBranches(["Pay Ann £5 today.", "Pay Bo £5 on Friday, please."], i)!.map((p) => p.options?.[i] ?? p.text).join("")).toBe(t);
});

test("the changed words go to the other question and its answer, and back", async ({ page }) => {
  await open(page, "/preview/branches");
  await expect(page.getByText("Eleven were late at some point")).toBeVisible();
  await page.getByRole("button", { name: "year. Press for: month" }).press("Enter");
  await expect(page.getByText("for £8,185 in all", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "month. Press for: year" })).toBeFocused();
});

test("changing a question keeps the first, and makes a switch of what changed", async ({ page }) => {
  await open(page, "/preview/branches?state=one");
  await page.getByRole("button", { name: "Change the question" }).click();
  await page.getByLabel("Your question").fill("Which invoices are late this week?");
  await page.keyboard.press("Enter");
  await expect(page.getByText("This is where the answer to", { exact: false })).toBeVisible({ timeout: 6000 });
  await page.getByRole("button", { name: "week. Press for: month" }).click();
  await expect(page.getByText("for £8,185 in all", { exact: false })).toBeVisible();
});

test("three ways open a list; nothing in common has arrows", async ({ page }) => {
  await open(page, "/preview/branches?state=three");
  await page.getByRole("button", { name: /Asked 3 ways/ }).click();
  await page.getByRole("menuitemradio").filter({ hasText: "month" }).click();
  await expect(page.getByText("for £8,185 in all", { exact: false })).toBeVisible();
  await open(page, "/preview/branches?state=apart");
  await page.getByRole("button", { name: "The one before" }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();
});

sound("branches", ["two", "three", "places", "one", "apart", "long", "rtl"]);
