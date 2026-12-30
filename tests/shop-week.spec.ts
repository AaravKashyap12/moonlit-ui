import { expect, open, test } from "./watch";

test("shop week: shutters, all at once and one at a time", async ({ page }) => {
  await open(page, "/preview/shop-week?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("£1,116 was made last week, in 70 hours. 25 of them cost more than they took.");
  await main.getByRole("button", { name: "Close the slow ends" }).click();
  await expect(told).toHaveAccessibleName(/^£1,1\d\d it would have made, open \d\d hours instead of 70\. £\d\d more/);
  await main.getByRole("button", { name: "Open them again" }).click();
  const late = main.getByRole("slider", { name: "Friday, open until" });
  await late.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(late).toHaveAttribute("aria-valuetext", "19:00");
  await expect(told).toHaveAccessibleName(/open 69 hours instead of 70/);
  // it can’t be open later than it ever was
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(late).toHaveAttribute("aria-valuetext", "20:00");
});
