import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

const cell = (page: Page, row: number, column: number) => page.locator(`[data-r="${row}"][data-c="${column}"]`);

test("the side is the sorted column, and pulling it goes there", async ({ page }) => {
  await open(page, "/preview/data-grid?state=orders");
  await expect(cell(page, 0, 4)).toHaveText("£1,239.73");
  const rail = page.getByRole("scrollbar");
  const box = (await rail.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 4 });
  await expect(page.locator(".moon-grid-bubble")).toHaveText(/£33\.\d\d[45],\d{3}/);
  await page.mouse.up();
  await expect.poll(() => page.locator('[data-c="4"]').first().textContent()).toMatch(/^£33\./);
  // thousands of rows, and only those in sight are in the page
  expect(await page.getByRole("row").count()).toBeLessThan(40);
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "10001");
  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page.getByRole("columnheader", { name: "Customer" })).toHaveAttribute("aria-sort", "ascending");
  await expect(page.locator(".moon-grid-status")).toContainText("sorted by Customer");
});

test("a changed row stays where it is until it is sorted again, and can be put back", async ({ page }) => {
  await open(page, "/preview/data-grid?state=orders");
  const status = page.locator(".moon-grid-status");
  const who = await cell(page, 2, 0).textContent();
  await cell(page, 2, 4).dblclick();
  const field = page.getByRole("textbox", { name: "Total, row 3" });
  await field.fill("lots");
  await field.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "number" })).toHaveText("That isn't a number.");
  await field.fill("12.5");
  await field.press("Enter");
  await expect(cell(page, 2, 4)).toContainText("£12.50");
  await expect(cell(page, 2, 0)).toHaveText(who!);
  await expect(cell(page, 3, 4)).toHaveAttribute("data-on", "true");
  await page.getByRole("button", { name: "Sort again" }).click();
  await expect(cell(page, 2, 0)).not.toHaveText(who!);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(status).toContainText("Put back.");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
});

test("by keyboard: choose a run, add up a block, and never cut a figure", async ({ page }) => {
  await open(page, "/preview/data-grid?state=orders");
  const grid = page.getByRole("grid");
  await cell(page, 1, 4).click();
  await page.keyboard.press("Space");
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+Space");
  await expect(page.locator(".moon-grid-status")).toContainText("4 of 10,000 orders chosen");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.locator(".moon-grid-status")).toContainText("2 cells. Total adds up to £");
  for (let i = 0; i < 14; i++) await page.keyboard.press("Alt+ArrowLeft");
  await expect(cell(page, 0, 4)).toHaveText(/^£1\.2k$/i);
  expect(await cell(page, 0, 4).locator("span").first().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("ControlOrMeta+ArrowDown");
  await expect(grid).toHaveAttribute("aria-activedescendant", /-9999-4$/);
  await expect(cell(page, 9999, 4)).toBeInViewport();
});
