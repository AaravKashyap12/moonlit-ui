import { expect, open, test } from "./watch";

test("the one with somebody missing is marked, and moved to the nearest day that suits", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  const words = page.locator(".moon-events-foot p");
  await expect(words).toHaveText("Print review on Tue 12 Jan has somebody missing: Priya is away.");
  await page.getByRole("button", { name: "Move it to Thu 14 Jan" }).click();
  await expect(words).toHaveText("Print review is now Thu 14 Jan.");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Print review ?, Tuesday,? 12 January/ })).toBeVisible();
});

test("dragging one, the days answer", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  await page.waitForTimeout(400);
  const event = page.getByRole("button", { name: /^Print review/ });
  const box = (await event.boundingBox())!;
  const col = (await page.locator(".moon-events-grid").boundingBox())!.width / 7;
  await page.mouse.move(box.x + 30, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 30 + col, box.y + 20, { steps: 5 });
  await expect(page.locator(".moon-events-foot p")).toHaveText("Wed 13 Jan: Priya is away.");
  await page.mouse.move(box.x + 30 + col * 3, box.y + 20, { steps: 5 });
  await expect(page.locator(".moon-events-foot p")).toHaveText("Fri 15 Jan suits everybody.");
  await page.mouse.up();
  await expect(page.getByRole("button", { name: /^Print review ?, Friday,? 15 January/ })).toBeVisible();
});

test("by keyboard: picked up, asked about, put down, or left", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  const event = page.getByRole("button", { name: /^Print review/ });
  await event.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Tuesday,? 12 January: Priya is away/ })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("button", { name: /Thursday,? 14 January: suits everybody/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(event).toBeFocused();
  await expect(event).toHaveAccessibleName(/12 January/);
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(event).toHaveAccessibleName(/Monday,? 18 January/);
  await expect(event).toBeFocused();
});

test("on a phone, from the list under the month", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await open(page, "/preview/event-calendar?state=month");
  await page.getByRole("button", { name: /Print review/ }).click();
  await page.getByRole("button", { name: /Monday,? 18 January: suits everybody/ }).click();
  await expect(page.locator(".moon-events-foot p")).toHaveText("Print review is now Mon 18 Jan.");
});
