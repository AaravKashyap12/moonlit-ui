import { expect, open, test } from "./watch";

test("a long list is shown as one, and the odd ones are named and opened", async ({ page }) => {
  await open(page, "/preview/json-viewer?state=orders");
  await expect(page.locator(".moon-json-words")).toHaveText("240 orders, alike but for 1 whose state is “Retruned”, 3 with no email and 2 whose total is text.");
  expect(await page.getByRole("treeitem").count()).toBeLessThan(40);
  await page.getByRole("treeitem", { name: "Missing in 3" }).click();
  const those = page.locator('[role="treeitem"][aria-level="6"]');
  await expect(those).toHaveCount(3);
  await expect(those.first()).toContainText("17 id, placed, state, customer");
  await those.first().click();
  await expect(page.locator(".moon-json-foot code")).toHaveText("response.orders[17]");
  await page.getByRole("treeitem", { name: "Text in 2" }).click();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator(".moon-json-foot code")).toHaveText("response.orders[66]");
});

test("found wherever it is, and the way there opened", async ({ page }) => {
  await open(page, "/preview/json-viewer?state=orders");
  const box = page.getByRole("searchbox", { name: "Find a name or a value" });
  await box.fill("48390");
  await expect(page.getByRole("status")).toHaveText("1, press Enter");
  await box.press("Enter");
  await expect(page.getByRole("status")).toHaveText("1 of 1");
  await expect(page.locator(".moon-json-foot code")).toHaveText("response.orders[179].id");
  await expect(page.locator(".moon-json-line[data-on]")).toBeInViewport();
});

test("by keyboard", async ({ page }) => {
  await open(page, "/preview/json-viewer?state=settings");
  await page.getByRole("treeitem", { name: "settings" }).focus();
  await page.keyboard.press("h");
  await expect(page.locator(".moon-json-foot code")).toHaveText("settings.hours");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("treeitem", { name: /^hours/ })).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.type("con");
  await expect(page.locator(".moon-json-foot code")).toHaveText('settings["contact e-mail"]');
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("treeitem", { name: "settings" })).toBeFocused();
});

test("a date is never broken", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "/preview/json-viewer?state=orders");
  const day = page.locator(".moon-json-text", { hasText: /^2026-12-28T/ }).first();
  expect(await day.evaluate((e) => e.getClientRects().length)).toBe(1);
});
