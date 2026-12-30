import { expect, open, test } from "./watch";

test("it says who somebody is to you, and draws the way", async ({ page }) => {
  await open(page, "/preview/org-chart?state=between");
  const words = page.locator(".moon-org-bar p");
  await expect(words).toHaveText("You and Bea Costa meet at Ada, 2 steps up from you and 3 down to them.");
  await expect(page.locator(".moon-org-tie[data-on]")).toHaveCount(5);
  await page.getByRole("button", { name: /^Kit Marlow/ }).click();
  await expect(words).toHaveText("Kit Marlow is your manager.");
  await page.getByRole("button", { name: /^Priya Nair/ }).click();
  await expect(words).toHaveText("Priya Nair is a teammate. You both report to Kit.");
});

test("somebody can be found by name", async ({ page }) => {
  await open(page, "/preview/org-chart?state=between");
  const box = page.getByRole("combobox", { name: "Find somebody" });
  await box.click();
  await box.fill("hana");
  await page.getByRole("option", { name: /Hana Ito/ }).click();
  await expect(page.locator(".moon-org-bar p")).toHaveText("Hana Ito's manager and yours are teammates. Ines and Kit both report to Ada.");
  await expect(page.getByRole("button", { name: /^Hana Ito/ })).toHaveAttribute("aria-current", "true");
});

test("by keyboard, and unfolding those left out", async ({ page }) => {
  await open(page, "/preview/org-chart?state=between");
  await page.getByRole("button", { name: /^Amira Osei/ }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("button", { name: /^Kit Marlow/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /^Tom Lindqvist/ })).toBeFocused();
  await page.getByRole("button", { name: "+2 more who report to Mei Tanaka" }).click();
  await expect(page.getByRole("button", { name: /^Otto Lange/ })).toBeVisible();
});
