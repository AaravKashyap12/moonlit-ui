import type { Page } from "@playwright/test";
import { findIn } from "../registry/moonlit/thread-find";
import { middle, phone, pinch } from "./finger";
import { expect, open, sound, test } from "./look";

test("it finds words whatever their accents and capitals, and says a little of what's round them", () => {
  expect(findIn("Where is the Café?", "", "cafe")).toEqual({ before: "Where is the ", hit: "Café", after: "?", asked: true });
  const far = findIn("No", "There was a long time before anything at all was said about the kite catalogue.", "kite")!;
  expect(far.asked).toBe(false);
  expect(far.before.startsWith("…")).toBe(true);
  expect(far.hit + far.after).toBe("kite catalogue.");
  expect(findIn("No", "No", "yes")).toBeNull();
  expect(findIn("No", "No", "  ")).toBeNull();
});

const top = (page: Page, id: string) => page.locator(`[data-turn="${id}"]`).evaluate((el) => el.getBoundingClientRect().top);
const BOX = ".moon-thread-box";

test("standing back keeps your place, and choosing another opens it there", async ({ page }) => {
  await open(page, "/preview/thread");
  const main = page.locator("main");
  // reading the middle of it
  await main.locator(BOX).evaluate((el) => (el.scrollTop = el.scrollHeight * 0.45));
  const id = (await main.locator(BOX).evaluate((el) => {
    const want = el.getBoundingClientRect().top + el.clientHeight * 0.4;
    return [...el.querySelectorAll<HTMLElement>("[data-turn]")].find((t) => t.getBoundingClientRect().bottom >= want)!.dataset.turn;
  }))!;
  const was = await top(page, id);
  await main.getByRole("button", { name: "Stand back" }).click();
  await page.waitForTimeout(800);
  // unless the end of the page comes first, it's where it was
  const scroll = await main.locator(BOX).evaluate((el) => [el.scrollTop, el.scrollHeight - el.clientHeight]);
  if (scroll[0]! > 1 && scroll[0]! < scroll[1]! - 1) expect(Math.abs((await top(page, id)) - was)).toBeLessThan(3);
  const other = main.getByRole("button", { name: /^What interest could we charge/ });
  const there = await top(page, "interest");
  await other.click();
  await page.waitForTimeout(800);
  expect(Math.abs((await top(page, "interest")) - there)).toBeLessThan(3);
  await expect(main.getByText("There’s also a fixed sum of £70")).toBeInViewport();
});

test("found under the questions, and opened from the keyboard", async ({ page }) => {
  await open(page, "/preview/thread");
  const main = page.locator("main");
  await main.getByRole("textbox", { name: "Find in this conversation" }).focus();
  await page.keyboard.type("clause");
  await expect(main.getByText("Found in 2 places")).toBeVisible();
  await expect(main.locator("mark")).toHaveText(["Clause", "clause"]);
  await page.keyboard.press("Enter");
  await expect(main.getByText("If only some of it has been paid for")).toBeInViewport();
  await expect(main.locator("[data-turn]")).toHaveCount(9);
  await main.getByRole("textbox").fill("zebra");
  await expect(main.getByText("Nothing here says “zebra”")).toBeVisible();
  await page.keyboard.press("Escape");
  await main.getByRole("button", { name: /^Have Halden/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(main.getByRole("button", { name: /^Write them a reminder/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(main.locator(BOX)).toBeFocused();
});

test("pinched with two fingers it folds, and spread it opens; with one it scrolls", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/thread");
  const at = await middle(page, BOX);
  const part = () => page.locator(BOX).evaluate((el) => Number(el.style.getPropertyValue("--thread-part")));
  await pinch(page, at, 240, 170, false);
  expect(await part()).toBeGreaterThan(0.3);
  expect(await part()).toBeLessThan(0.7);
  await pinch(page, at, 240, 120);
  await expect.poll(part).toBe(0);
  await expect(page.getByRole("button", { name: "Go back in" })).toBeVisible();
  await pinch(page, at, 120, 260);
  await expect.poll(part).toBe(1);
  await expect(page.getByRole("button", { name: "Stand back" })).toBeVisible();
  const scroll = () => page.locator(BOX).evaluate((el) => el.scrollTop);
  await page.locator(BOX).evaluate((el) => (el.scrollTop = 300));
  await finger.down(at);
  await finger.to([at[0], at[1] - 120]);
  await finger.up();
  await expect.poll(scroll).toBeGreaterThan(330);
  expect(await part()).toBe(1);
  expect(wrong).toEqual([]);
  await close();
});

sound("thread", ["reading", "back", "short", "empty", "long", "rtl"]);
