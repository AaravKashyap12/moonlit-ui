import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("in, choose, and straight back by a spine", async ({ page }) => {
  await open(page, "/preview/nested-menu?state=page");
  await page.getByRole("button", { name: "Make-up" }).click();
  await expect(page.getByRole("menuitem", { name: /^Ink/ })).toContainText("Blue");
  await page.getByRole("menuitem", { name: /^Paper/ }).click();
  await page.getByRole("menuitem", { name: /^Size/ }).click();
  await page.getByRole("menuitemradio", { name: "Square" }).click();
  // one of several: it stays open, and the tick moves
  await expect(page.getByRole("menuitemradio", { name: "Square" })).toBeChecked();
  await page.getByRole("button", { name: "Back to Make-up" }).click();
  await expect(page.getByRole("menuitem", { name: /^Paper/ })).toContainText("Square, cream");
  await expect(page.getByRole("button", { name: /^Back to/ })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Start again" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("by keyboard, all the way in and out", async ({ page }) => {
  await open(page, "/preview/nested-menu?state=page");
  await page.getByRole("button", { name: "Make-up" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: /^Paper/ })).toBeFocused();
  await page.keyboard.press("b");
  await expect(page.getByRole("menuitem", { name: /^Binding/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: /^Held with/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitemradio", { name: "Thread" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "Staples" })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: /^Held with/ })).toBeFocused();
  await expect(page.getByRole("menuitem", { name: /^Thread/ })).toBeDisabled();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("menuitem", { name: /^Binding/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Make-up" })).toBeFocused();
});
