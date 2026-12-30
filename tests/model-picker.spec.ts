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
  const run = Number(await slow.locator(".moon-model-wait > span").first().evaluate((el) => el.style.getPropertyValue("--model-run")));
  // 23.5 seconds in all, so about a fifteenth of it by now, on a slow machine or a quick one
  expect(run).toBeGreaterThan(0.04);
  expect(run).toBeLessThan(0.25);
  // and it stands at its full length when it's left alone
  await main.getByText("For this question").hover();
  await expect(slow.locator(".moon-model-wait > span").last()).toHaveText("24 s");
});

test("chosen by keyboard; the one that can't hold it can't be", async ({ page }) => {
  await open(page, "/preview/model-picker");
  const main = page.locator("main");
  await expect(main.getByText("Too long for this one. It can hold 53% of it")).toBeVisible();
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
