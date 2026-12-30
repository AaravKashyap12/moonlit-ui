import { expect, open, test } from "./watch";

test("time off: spread out, never too many away, and put to them", async ({ page }) => {
  await open(page, "/preview/time-off?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("55 days will be lost on 31 March. Two people haven’t had a week off since the summer.");
  await main.getByRole("button", { name: "Spread them out" }).click();
  await expect(told).toHaveAccessibleName(/^0 days would be lost on 31 March\. Never more than two away at once/);
  await expect(main.getByRole("listitem").filter({ hasText: "Noor" })).toContainText("It could be");
  await main.getByRole("button", { name: "Put it to them" }).click();
  await expect(main.getByRole("button", { name: "Put to them" })).toBeDisabled();
  await main.getByRole("button", { name: "Put them back" }).click();
  await expect(told).toHaveAccessibleName(/^55 days/);
  // with only one away at once they don’t all fit, and it says so
  await open(page, "/preview/time-off?state=one");
  await expect(told).toHaveAccessibleName(/^[1-9]\d* days would be lost .* Never more than one away/);
});
