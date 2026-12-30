import { expect, open, test } from "./watch";

test("photographs: one of each, and all of them again", async ({ page }) => {
  await open(page, "/preview/photographs?state=all");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  const all = await told.getAttribute("aria-label");
  expect(all).toMatch(/^[23],\d{3} photographs last year\. You have looked at \d+ of them since\./);
  await main.getByRole("button", { name: "Keep one of each" }).click();
  await expect(told).toHaveAccessibleName(/^\d{3} photographs, and one of each\. 2,\d{3} were the same again, and 1\d GB of them\./);
  await main.getByRole("button", { name: "Put them back" }).click();
  await expect(told).toHaveAccessibleName(all!);
  // a year has as many photographs in it on a phone
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(told).toHaveAccessibleName(all!);
  await main.getByRole("group", { name: /^The year/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(main.locator("[aria-live=polite]")).toContainText("January");
});
