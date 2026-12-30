import { expect, open, test } from "./watch";

test("pressed, it finds what moved before it and after, and not what only looks alike", async ({ page }) => {
  await open(page, "/preview/small-multiples?state=all");
  await page.getByRole("button", { name: /^Late parcels/ }).click();
  await expect(page.locator(".moon-many-words")).toHaveText("Moved before it: Packers off ill (3 days). After it: Calls (1 day), Refunds (5 days) and Score out of 5 (7 days, the other way).");
  await expect(page.getByRole("button", { name: /^Outside, °C/ })).toHaveAccessibleName(/Not with it$/);
  await expect(page.getByRole("button", { name: /^Score out of 5/ })).toHaveAccessibleName(/7 days after the other way$/);
  // the one held up comes first, and what moved with it next
  const x = async (name: RegExp) => (await page.getByRole("button", { name }).boundingBox())!;
  await expect.poll(async () => (await x(/^Packers off ill/)).y - (await x(/^Late parcels/)).y).toBeLessThan(1);
  await expect.poll(async () => (await x(/^Orders/)).y - (await x(/^Late parcels/)).y).toBeGreaterThan(100);
  await page.getByRole("button", { name: /^Late parcels/ }).click();
  await expect(page.locator(".moon-many-words")).toHaveText("Press one to see what moved with it.");
});

test("a day is read in all of them, and by keyboard", async ({ page }) => {
  await open(page, "/preview/small-multiples?state=orders");
  await expect(page.locator(".moon-many-words")).toHaveText("Nothing else moved with Orders.");
  const orders = page.getByRole("button", { name: /^Orders/ });
  await orders.hover();
  const days = page.locator(".moon-many-value small");
  await expect(days).toHaveCount(8);
  expect(new Set(await days.allTextContents()).size).toBe(1);
  await page.mouse.move(2, 2);
  await orders.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /^Late parcels/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Late parcels/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator(".moon-many-words")).toHaveText("Press one to see what moved with it.");
});
