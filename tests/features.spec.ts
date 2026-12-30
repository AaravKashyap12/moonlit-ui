import { expect, open, test } from "./watch";

test("a feature taken away undoes only its own work", async ({ page }) => {
  await open(page, "/preview/features?state=all");
  const rows = page.getByRole("row");
  await expect(rows.first()).toContainText("Beeswax candle");
  await expect(page.getByText("£4,589.50")).toBeInViewport();
  await page.getByRole("switch", { name: /Puts it in order/ }).click();
  await expect(rows.first()).toContainText("Reading lamp");
  await expect(rows.first().getByRole("cell").last()).toHaveText(/£512\.00/);
  await page.getByRole("switch", { name: /Writes it properly/ }).click();
  await expect(rows.first().locator("[data-off]").first()).toHaveText("Reading lamp");
});

test("it plays once, and stops for a hand", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/features");
  await page.locator(".moon-features-table").scrollIntoViewIfNeeded();
  const first = page.getByRole("switch", { name: /Writes it properly/ });
  await expect(first).toBeChecked({ timeout: 5000 });
  await page.getByRole("switch", { name: /Adds it up/ }).click();
  // from the press on nothing moves by itself, however far it had got
  const all = () => page.getByRole("switch").evaluateAll((l) => l.map((s) => s.getAttribute("aria-checked")).join());
  const left = await all();
  await page.waitForTimeout(2600);
  expect(await all()).toBe(left);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
