import { expect, open, test } from "./watch";

test("home energy: turn off what can be, and the week comes down", async ({ page }) => {
  await open(page, "/preview/home-energy?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName(/^£538 a year, for what is never turned off\. 236 watts, day and night\./);
  // what nobody has named is found, and has no switch
  await expect(main.getByRole("listitem").filter({ hasText: "Something else" }).getByRole("switch")).toHaveCount(0);
  await main.getByRole("switch", { name: "Heated towel rail on" }).click();
  await expect(told).toHaveAccessibleName(/^£405 .* £132 less/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await main.getByRole("button", { name: "Turn off what can be" }).click();
  await expect(told).toHaveAccessibleName(/^£157/);
  await main.getByRole("group", { name: /^What was used/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(main.locator("[aria-live=polite]")).toContainText("Monday, 00:00. 23");
});
