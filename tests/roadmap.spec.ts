import { expect, open, test } from "./watch";

test("roadmap: the plan as it was on another day", async ({ page }) => {
  await open(page, "/preview/roadmap?state=today");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("4 of the 6 that are here came when we first said. Four have slipped, by 8 weeks or so.");
  await expect(main.getByRole("listitem").filter({ hasText: "Sums in tables" })).toContainText("15 February, not 11 May");
  const hand = main.getByRole("slider", { name: "The plan as it was on" });
  await hand.focus();
  await page.keyboard.press("Home");
  await expect(told).toHaveAccessibleName(/^0 had come yet, on 8 January\. Nothing was late/);
  await expect(main.getByRole("listitem").filter({ hasText: "Sums in tables" })).toContainText("For 11 May");
  // nobody can see past today
  await page.keyboard.press("End");
  await expect(told).toHaveAccessibleName(/^4 of the 6/);
  await main.getByRole("button", { name: "What we said in January" }).click();
  await expect(told).toHaveAccessibleName(/^0 had come yet/);
});
