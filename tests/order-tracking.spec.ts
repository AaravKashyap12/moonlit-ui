import { expect, open, test } from "./watch";

test("order tracking: everything it said is kept, and another day is one more line", async ({ page }) => {
  await open(page, "/preview/order-tracking?state=coming");
  const main = page.locator("main");
  const said = main.getByRole("listitem");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("Today, between 11:10 and 12:10");
  await expect(said).toHaveCount(4);
  await main.getByRole("button", { name: "Another day" }).click();
  await page.getByRole("menuitem", { name: "Monday 18" }).click();
  await expect(said).toHaveCount(5);
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("Monday 18, during the day");
  await main.getByRole("button", { name: "Not another day after all" }).click();
  await expect(said).toHaveCount(4);
});

test("order tracking: a broken promise is called one, and a kept one is too", async ({ page }) => {
  await open(page, "/preview/order-tracking?state=late");
  const main = page.locator("main");
  await expect(main.getByRole("listitem").filter({ hasText: "Not kept" })).toHaveCount(1);
  await expect(main).toContainText("We told you 12:10 at the latest, and that didn’t happen.");
  await open(page, "/preview/order-tracking?state=overdue");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("It’s later than we said");
  await open(page, "/preview/order-tracking?state=arrived");
  await expect(main.getByRole("listitem").filter({ hasText: "Kept" })).toHaveCount(4);
  await expect(main).toContainText("all four of the times we gave you");
});
