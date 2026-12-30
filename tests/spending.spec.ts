import { expect, open, test } from "./watch";

test("spending: the same month without some of it", async ({ page }) => {
  await open(page, "/preview/spending?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("£118 was left, of £2,640. £1,272 was gone before you chose anything.");
  await main.getByRole("button", { name: "Leave out the small things" }).click();
  await expect(told).toHaveAccessibleName(/^£279 would have been left, of £2,640\. £161 more, without anything under £10/);
  await main.getByRole("button", { name: /^Eating out/ }).click();
  await expect(told).toHaveAccessibleName(/without anything under £10 and eating out/);
  await expect(main.getByRole("button", { name: /^Eating out/ })).toHaveAttribute("aria-pressed", "false");
  await main.getByRole("button", { name: "Put it back" }).click();
  await expect(told).toHaveAccessibleName(/^£118/);
  await main.getByRole("group", { name: /^Everything you bought/ }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(main.locator("[aria-live=polite]")).toContainText("left after it");
});

test("spending: says when it ran out", async ({ page }) => {
  await open(page, "/preview/spending?state=over");
  await expect(page.locator("main").getByRole("status").first()).toHaveAccessibleName(/on the last day\. It ran out on \d+ December\./);
});
