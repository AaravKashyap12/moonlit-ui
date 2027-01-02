import { costOf, holdsOf, waitOf, type ModelChoice } from "../registry/moonlit/model-cost";
import { expect, open, sound, test } from "./look";

const m: ModelChoice = { id: "m", name: "M", note: "", price: { in: 2, out: 8 }, first: 1, speed: 100, room: 1000 };
test("prices and waits are for the question, and it says how much it can hold", () => {
  expect(costOf(m, { in: 500_000, out: 125_000 })).toBe(2);
  expect(waitOf(m, { in: 0, out: 900 })).toBe(10);
  expect(holdsOf(m, { in: 1500, out: 500 })).toBe(0.5);
  expect(holdsOf(m, { in: 10, out: 10 })).toBe(1);
});

test("the waits run at their real speed", async ({ page }) => {
  await open(page, "/preview/model-picker");
  const main = page.locator("main");
  const slow = main.locator(".moon-model-row").filter({ hasText: "Thorough" });
  await main.getByText("For this question").hover();
  await slow.hover();
  await page.waitForTimeout(1500);
  const run = Number(await slow.locator(".moon-model-wait").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--model-run")));
  // 23.5 seconds in all, so about a fifteenth of it by now, on a slow machine or a quick one
  expect(run).toBeGreaterThan(0.04);
  expect(run).toBeLessThan(0.25);
  await expect(slow.locator(".moon-model-time")).toHaveText(/^\d+ of 24 s$/);
});

test("all of them are turned over as it opens, and the quick one is done first", async ({ page }) => {
  await open(page, "/preview/model-picker?state=button");
  await page.locator("main").getByRole("button", { name: "Everyday, Model" }).click();
  const waits = page.locator(".moon-model-wait");
  // the chosen one too
  await expect(page.locator(".moon-model-wait[data-running]")).toHaveCount(3);
  await expect(waits.nth(0).locator(".moon-model-time")).toHaveText("3.9 s", { timeout: 6000 });
  await expect(waits.nth(1)).toHaveAttribute("data-running", "");
  await expect(waits.nth(2)).toHaveAttribute("data-running", "");
  // every grain of it has come down, and most of the slow one's are still to come
  await expect(waits.nth(0).locator(".moon-sand-timer")).toHaveAttribute("data-up", "0");
  expect(Number(await waits.nth(2).locator(".moon-sand-timer").getAttribute("data-up"))).toBeGreaterThan(120);
});

test("a grain is a tenth of a second, how big each is goes by its grains, and how many coins by what it costs", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/model-picker");
  const glass = await page.locator(".moon-model-row .moon-sand").evaluateAll((all) =>
    all.map((el) => {
      const timer = el.querySelector(".moon-sand-timer")!;
      return { grains: Number(timer.getAttribute("data-grains")), tall: timer.getBoundingClientRect().height, coins: Number(el.querySelector(".moon-sand-coins")?.getAttribute("data-coins")), foot: el.getBoundingClientRect().bottom };
    }),
  );
  // 3.9, 8.4 and 23.5 seconds
  expect(glass.slice(0, 3).map((g) => g.grains)).toEqual([39, 84, 235]);
  // as many more grains is as much more glass, which is not as many times as tall. The caps are always as thick
  expect(((glass[2]!.tall - 16.8) / (glass[1]!.tall - 16.8)) ** 2).toBeCloseTo(235 / 84, 0);
  expect(glass.slice(0, 3).map((g) => g.coins)).toEqual([0, 3, 21]);
  // all on one shelf
  expect(new Set(glass.map((g) => Math.round(g.foot))).size).toBe(1);
});

test("chosen by keyboard; the one that can't hold it can't be", async ({ page }) => {
  await open(page, "/preview/model-picker");
  const main = page.locator("main");
  await expect(main.locator(".moon-model-foot").getByText("Too long for this one. It can hold 53% of it")).toBeVisible();
  await expect(main.getByRole("radio", { name: "On this laptop" })).toBeDisabled();
  await main.getByRole("radio", { name: "Everyday" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(main.getByRole("radio", { name: "Thorough" })).toBeChecked();
  await expect(main.getByText("About £142 a month")).toBeVisible();
});

test("from a button, pointed at, it says what changing would do", async ({ page }) => {
  await open(page, "/preview/model-picker?state=button");
  await page.locator("main").getByRole("button", { name: "Everyday, Model" }).click();
  await page.locator(".moon-model-row").filter({ hasText: "Thorough" }).hover();
  await expect(page.getByText("£118 more than now")).toBeVisible();
  await page.getByRole("radio", { name: "Quick" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("main").getByRole("button", { name: "Quick, Model" })).toBeFocused();
});

sound("model-picker", ["choices", "button", "bare", "long", "rtl"], async (page, state) => {
  if (state !== "button") return;
  await page.locator("main").getByRole("button", { name: "Everyday, Model" }).click();
  await page.waitForTimeout(500);
});
