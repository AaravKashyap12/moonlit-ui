import { expect, open, test } from "./watch";

const total = (page: import("@playwright/test").Page) => page.locator(".moon-total");

test("it shows the sum, with the ones carried, and then only the total", async ({ page }) => {
  await open(page, "/preview/running-total?state=raised");
  await expect(total(page).locator(".moon-total-said")).toHaveText("£8,947");
  const before = await total(page).boundingBox();
  await page.getByRole("button", { name: "Give £78" }).click();
  await expect(total(page).locator(".moon-total-under")).toHaveText(["+7", "8"]);
  await expect(total(page).locator(".moon-total-carry")).toHaveCount(3);
  await expect(total(page).locator(".moon-total-said")).toHaveText("£9,025");
  await expect(total(page)).not.toHaveAttribute("data-sum", /./, { timeout: 5000 });
  await expect(total(page).locator(".moon-total-under")).toHaveCount(0);
  await expect(total(page).locator(".moon-total-row")).toHaveText("£9,025");
  const after = await total(page).boundingBox();
  expect(after!.height).toBe(before!.height);
});

test("a basket, more and less, faster than anyone can add", async ({ page }) => {
  await open(page, "/preview/running-total");
  const said = total(page).locator(".moon-total-said");
  await expect(said).toHaveText("£13.25");
  const more = page.getByRole("button", { name: "One more Blackcurrant jam" });
  for (let i = 0; i < 4; i++) await more.click();
  await page.getByRole("button", { name: "One less Rye loaf" }).click();
  await expect(said).toHaveText("£36.25");
  await expect(total(page)).not.toHaveAttribute("data-sum", /./, { timeout: 5000 });
  await expect(total(page).locator(".moon-total-row")).toHaveText("£36.25");
});
