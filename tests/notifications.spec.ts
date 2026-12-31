import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

const row = (page: Page, id: string) => page.locator(`[data-note=${id}]`);

test("how far it is pulled is how long it waits, and it can be taken back", async ({ page }) => {
  await open(page, "/preview/notifications");
  const b = (await row(page, "ready").boundingBox())!;
  await page.mouse.move(b.x + 30, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + 30 + b.width * 0.3, b.y + 30, { steps: 6 });
  await expect(row(page, "ready").locator(".moon-note-will")).toHaveText("Back at 16:20");
  await page.mouse.move(b.x + 30 + b.width * 0.62, b.y + 30, { steps: 6 });
  await expect(row(page, "ready").locator(".moon-note-far")).toHaveText("Back tomorrow, at 09:00");
  await expect(row(page, "ready").locator(".moon-note-far")).toHaveCSS("opacity", "1");
  await page.mouse.up();
  const undo = row(page, "ready").getByRole("button", { name: "Undo" });
  await undo.click();
  await expect(page.getByRole("button", { name: /Release 4.2 is ready to send/ })).toBeVisible();
  await expect(undo).toBeHidden();
});

test("on a phone, a pull does not make the page wider", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 680 });
  await open(page, "/preview/notifications");
  const b = (await row(page, "tom").boundingBox())!;
  await page.mouse.move(b.x + 30, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + 230, b.y + 30, { steps: 6 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.mouse.up();
});

test("a small pull puts it back where it was", async ({ page }) => {
  await open(page, "/preview/notifications");
  const face = row(page, "tom").locator(".moon-note-face");
  const b = (await face.boundingBox())!;
  await page.mouse.move(b.x + 100, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + 135, b.y + 30, { steps: 5 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect.poll(async () => Math.round((await face.boundingBox())!.x)).toBe(Math.round(b.x));
});

test("by keyboard: put one off, take it back, clear another and it goes for good", async ({ page }) => {
  await open(page, "/preview/notifications");
  const priya = page.getByRole("button", { name: /Priya asked you/ });
  await priya.focus();
  await page.keyboard.press("l");
  await expect(page.getByRole("button", { name: "Back at 16:20" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const undo = row(page, "priya").getByRole("button", { name: "Undo" });
  await expect(undo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(priya).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Delete");
  await expect(row(page, "ready").getByText("Cleared")).toBeVisible();
  await expect(row(page, "ready")).toHaveCount(0, { timeout: 8000 });
  await expect(page.getByText("Cleared.")).toBeVisible();
});

test("from Undo the arrows go on to the next, and on a small phone the time stands clear of it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await open(page, "/preview/notifications");
  await page.getByRole("button", { name: /Priya asked you/ }).focus();
  await page.keyboard.press("l");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const undo = row(page, "priya").getByRole("button", { name: "Undo" });
  await expect(undo).toBeFocused();
  const says = row(page, "priya").locator(".moon-note-says:not(.moon-note-far)");
  await expect(says).toHaveText("Back this evening, at 18:00");
  expect((await says.boundingBox())!.x + (await says.boundingBox())!.width).toBeLessThan((await undo.boundingBox())!.x);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: /Release 4\.2 is ready/ })).toBeFocused();
});
