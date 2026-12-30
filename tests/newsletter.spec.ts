import { expect, open, test } from "./watch";

test("newsletter: what you’d have had, and one of them opened", async ({ page }) => {
  await open(page, "/preview/newsletter?state=all");
  const main = page.locator("main");
  await expect(main.getByRole("button", { name: "Send me about 19 a year" })).toBeVisible();
  await main.getByRole("button", { name: /^A table for fourteen/ }).click();
  await expect(main).toContainText("It had to go up a spiral stair.");
  await main.getByRole("button", { name: /^Open days/ }).click();
  await main.getByRole("button", { name: /^Things for sale/ }).click();
  await expect(main).toContainText("You’d have had 13 of the 19 we sent last year.");
  await expect(main.getByRole("button", { name: "Send me about 13 a year" })).toBeVisible();
});

test("newsletter: an address, right and wrong", async ({ page }) => {
  await open(page, "/preview/newsletter?state=all");
  const main = page.locator("main");
  await main.getByRole("button", { name: /^Send me/ }).click();
  await expect(main.getByLabel("Your email")).toBeFocused();
  await expect(main).toContainText("Write it in full");
  await main.getByLabel("Your email").fill("name@example.com");
  await main.getByRole("button", { name: /^Send me/ }).click();
  await expect(main).toContainText("The next one goes on Thursday 14 January.");
});
