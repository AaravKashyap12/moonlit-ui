import { expect, open, test } from "./watch";

test("trip: the minute it falls down, and what an earlier one buys", async ({ page }) => {
  await open(page, "/preview/trip?state=plan");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("18:40 at the house. The first train can be 26 min late. After that you miss the second train, and it’s 22:40.");
  const late = main.getByRole("slider");
  await late.focus();
  for (let i = 0; i < 26; i++) await page.keyboard.press("ArrowRight");
  await expect(told).toHaveAccessibleName(/^18:40/);
  await page.keyboard.press("ArrowRight");
  await expect(told).toHaveAccessibleName("22:40 at the house. You’d have missed the second train by 1 min, and waited 1 h 7 at Halden for the next.");
  await main.getByRole("button", { name: "Leave at 08:10 instead" }).click();
  await expect(told).toHaveAccessibleName(/^18:40 .* The first train can be 1 h 26 late/);
  await main.getByRole("button", { name: /^Port of Aske/ }).click();
  await expect(told).toHaveAccessibleName(/You’d have missed the bus by 12 min/);
  await open(page, "/preview/trip?state=lost");
  await expect(told).toHaveAccessibleName(/tomorrow, and a night somewhere on the way/);
});
