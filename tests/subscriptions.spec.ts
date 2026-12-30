import { expect, open, test } from "./watch";

test("subscriptions: end what isn’t opened, all at once or one at a time", async ({ page }) => {
  await open(page, "/preview/subscriptions?state=all");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("£114.94 a month, for nine things. £34.97 of it is for what you haven’t opened since October.");
  await main.getByRole("button", { name: "End what I don’t open" }).click();
  await expect(told).toHaveAccessibleName("£79.97 a month from now on. £420 less in a year.");
  await expect(main.getByRole("switch", { name: "Keep Spanish lessons" })).not.toBeChecked();
  await main.getByRole("switch", { name: "Keep Gym" }).click();
  await expect(told).toHaveAccessibleName(/^£50\.97/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await expect(told).toHaveAccessibleName(/^£114\.94/);
});

test("subscriptions: the river itself, by key", async ({ page }) => {
  await open(page, "/preview/subscriptions?state=all");
  const main = page.locator("main");
  await main.getByRole("group", { name: /^What you have paid/ }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(main.locator("[aria-live=polite]")).toContainText("Music, £11.99. It was £7.99 when you began.");
  await page.keyboard.press("Enter");
  await expect(main.getByRole("switch", { name: "Keep Music" })).not.toBeChecked();
  await open(page, "/preview/subscriptions?state=used");
  await expect(main.getByRole("status").first()).toHaveAccessibleName(/You have opened every one of them/);
  await expect(main.getByRole("button", { name: "End what I don’t open" })).toHaveCount(0);
});
