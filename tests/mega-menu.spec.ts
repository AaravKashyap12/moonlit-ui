import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("pointing at a link shows its page, and one panel serves both headings", async ({ page }) => {
  await open(page, "/preview/mega-menu?state=shut");
  await page.getByRole("button", { name: "Product" }).hover();
  const address = page.locator(".moon-mega-address").last();
  await expect(address).toHaveText("fieldnotes.example/notes");
  await page.getByRole("link", { name: /Readers/ }).hover();
  await expect(address).toHaveText("fieldnotes.example/readers");
  await page.getByRole("button", { name: "Help" }).hover();
  await expect(page.getByRole("link", { name: /Guides/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Readers/ })).toHaveCount(0);
  await expect(page.locator("[data-slot=moon-mega-popup]")).toHaveCount(1);
});

test("by keyboard it opens, moves and shuts", async ({ page }) => {
  await open(page, "/preview/mega-menu?state=shut");
  const help = page.getByRole("button", { name: "Help" });
  await help.focus();
  await page.keyboard.press("Enter");
  const guides = page.getByRole("link", { name: /Guides/ });
  await expect(guides).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(guides).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("link", { name: /Keys/ })).toBeFocused();
  await expect(page.locator(".moon-mega-address")).toHaveText("fieldnotes.example/keys");
  await page.keyboard.press("Escape");
  await expect(guides).toBeHidden();
  await expect(help).toBeFocused();
});

test("on a phone it folds into one button", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 700 });
  await open(page, "/preview/mega-menu");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.click();
  await expect(page.getByRole("link", { name: /Readers/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: /Readers/ })).toBeHidden();
  await expect(menu).toBeFocused();
});
