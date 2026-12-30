import { paceWith, runsOut, toLast, usageStops } from "../registry/moonlit/usage-rules";
import { middle, phone } from "./finger";
import { expect, open, sound, test } from "./look";

const DAY = 86_400_000;
const usage = { used: 50, limit: 100, rate: 10 / DAY, now: 0 };
const changes = [
  { id: "a", label: "a", saves: 0.5 },
  { id: "b", label: "b", saves: 0.2 },
  { id: "c", label: "c", saves: 0.1 },
];

test("it runs out when the pace says, and the fewest changes that reach are chosen", () => {
  expect(runsOut(usage)).toBe(5 * DAY);
  expect(runsOut(usage, paceWith(changes, ["a"]))).toBe(10 * DAY);
  expect(runsOut({ ...usage, rate: 0 })).toBe(Infinity);
  expect(runsOut({ ...usage, used: 100 })).toBe(0);
  const stops = usageStops(usage, changes);
  expect(toLast(stops, 5 * DAY).on).toEqual([]);
  // the smallest one that's enough, and not the largest
  expect(toLast(stops, 6 * DAY).on).toEqual(["b"]);
  expect(toLast(stops, 9 * DAY).on).toEqual(["a"]);
  expect(toLast(stops, 12 * DAY).on).toEqual(["a", "b"]);
  expect(toLast(stops, 99 * DAY).on).toEqual(["a", "b", "c"]);
});

const END = ".moon-usage-end";
test("the end is pulled to when it has to last, and the changes that do it go on", async ({ page }) => {
  await open(page, "/preview/usage-line");
  const main = page.locator("main");
  await expect(main.getByText(/^Runs out on Saturday at/)).toBeVisible();
  await expect(main.getByRole("switch", { checked: true })).toHaveCount(0);
  const from = await middle(page, END);
  const plot = (await main.locator(".moon-usage-plot").boundingBox())!;
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0] + 30, from[1], { steps: 4 });
  await expect(main.getByRole("switch", { checked: true })).toHaveCount(1);
  await page.mouse.move(plot.x + plot.width, from[1], { steps: 6 });
  await page.mouse.up();
  await expect(main.getByText(/^Lasts until Monday at 9\sam/)).toBeVisible();
  // two of the three are enough, so two is what it asks for
  await expect(main.getByRole("switch", { checked: true })).toHaveCount(2);
});

test("by keyboard, and by the switches", async ({ page }) => {
  await open(page, "/preview/usage-line");
  const main = page.locator("main");
  const end = main.getByRole("slider", { name: "Make it last until" });
  await end.focus();
  const before = await end.getAttribute("aria-valuetext");
  await page.keyboard.press("ArrowRight");
  await expect(main.getByRole("switch", { checked: true })).toHaveCount(1);
  expect(await end.getAttribute("aria-valuetext")).not.toBe(before);
  await page.keyboard.press("ArrowLeft");
  await expect(end).toHaveAttribute("aria-valuetext", before!);
  await main.getByRole("switch", { name: /Look at the inbox hourly/ }).click();
  await expect(end).not.toHaveAttribute("aria-valuetext", before!);
});

test("with a finger", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/usage-line");
  const from = await middle(page, END);
  await finger.down(from);
  await finger.to([from[0] + 120, from[1] + 30]);
  await finger.up();
  await expect(page.getByText(/^Lasts until Monday/)).toBeVisible();
  expect(wrong).toEqual([]);
  await close();
});

sound("usage-line", ["short", "lasts", "gone", "plain", "new", "long", "rtl"]);
