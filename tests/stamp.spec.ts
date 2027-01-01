import { expect, open, sound, test } from "./look";

test("stamp: it is read in its own words, and goes through when something is paid", async ({ page }) => {
  await open(page, "/preview/stamp?state=invoice");
  const main = page.locator("main");
  await expect(main.getByRole("status")).toHaveCount(0);
  await main.getByRole("button", { name: "Mark as paid" }).click();
  await expect(main.getByRole("status")).toHaveText(/^Paid, 14 Dec 2026, Northfield Studio, INV-2041/);
  // what falls out is gone again soon after
  await expect(main.locator("[data-slot=moon-stamp-bits]")).toHaveCount(1);
  await expect(main.locator("[data-slot=moon-stamp-bits]")).toHaveCount(0);
  await main.getByRole("button", { name: "Reopen invoice" }).click();
  await expect(main.getByRole("status")).toHaveCount(0);
});

test("stamp: with less motion the word is there and nothing falls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/stamp?state=invoice");
  await page.locator("main").getByRole("button", { name: "Mark as paid" }).click();
  await expect(page.locator("main [data-slot=moon-stamp-face]")).toBeVisible();
  await expect(page.locator("main [data-slot=moon-stamp-bits]")).toHaveCount(0);
});

sound("stamp", ["invoice", "inks", "sizes", "words"], async (page, state) => {
  if (state === "invoice") await page.getByRole("button", { name: "Mark as paid" }).click();
});
