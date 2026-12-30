import { expect, open, test } from "./watch";

test("numbers: all of them go back together", async ({ page }) => {
  await open(page, "/preview/numbers?state=today");
  const main = page.locator("main");
  await expect(main.getByRole("listitem").filter({ hasText: "4,128" })).toBeVisible();
  const hand = main.getByRole("slider", { name: "The day the numbers are for" });
  await hand.focus();
  await page.keyboard.press("Home");
  await expect(hand).toHaveAttribute("aria-valuetext", /^6 March 2023\. 1 teams use it, 4 minutes to an answer/);
  await expect(main).toContainText("One customer, who was somebody’s sister.");
  await main.getByRole("button", { name: "Back to today" }).click();
  await expect(main.getByRole("listitem").filter({ hasText: "4,128" })).toBeVisible();
  await main.getByRole("button", { name: "Go back to the first day" }).click();
  await expect(main).toContainText("One customer, who was somebody’s sister.");
});
