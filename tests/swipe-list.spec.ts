import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const row = (page: Page, id: string) => page.locator(`[data-swipe="${id}"]`);
const status = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

test("pull one, move down, and its neighbours come too", async ({ page }) => {
  await open(page, "/preview/swipe-list");
  const a = (await row(page, "tide").boundingBox())!;
  const c = (await row(page, "news").boundingBox())!;
  await page.mouse.move(a.x + 40, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + 220, a.y + 22, { steps: 6 });
  await expect(row(page, "tide").locator(".moon-swipe-under")).toHaveText("Archive");
  await page.mouse.move(a.x + 220, c.y + 20, { steps: 6 });
  await expect(row(page, "tide").locator(".moon-swipe-under")).toHaveText("Archive3");
  // back up one, and the last lets go
  await page.mouse.move(a.x + 220, c.y - 20, { steps: 4 });
  await expect(row(page, "tide").locator(".moon-swipe-under")).toHaveText("Archive2");
  await page.mouse.up();
  await expect(status(page, "Archived 2")).toBeAttached();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /Tide tables/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Harbour Press/ })).toBeVisible();
});

test("not far enough, and nothing happens", async ({ page }) => {
  await open(page, "/preview/swipe-list");
  const a = (await row(page, "bus").boundingBox())!;
  await page.mouse.move(a.x + 200, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + 150, a.y + 20, { steps: 5 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect.poll(async () => Math.round((await row(page, "bus").locator(".moon-swipe-face").boundingBox())!.x - a.x)).toBe(0);
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
});

test("by keyboard: gather three, and do it", async ({ page }) => {
  await open(page, "/preview/swipe-list");
  await page.getByRole("button", { name: /Priya/ }).focus();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(status(page, "3 gathered")).toBeAttached();
  await page.keyboard.press("e");
  await expect(status(page, "Archived 3")).toBeAttached();
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await expect(page.getByText("4 letters")).toBeVisible({ timeout: 9000 });
});
