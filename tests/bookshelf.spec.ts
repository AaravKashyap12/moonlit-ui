import { expect, open, test } from "./watch";

test("bookshelf: when they’d be read, and what giving some away does", async ({ page }) => {
  await open(page, "/preview/bookshelf?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("October 2028 is when you’d have read the 42 you own. But you buy two a month and read 1.9, so in truth it’s never.");
  await main.getByRole("button", { name: "Give away the oldest 16" }).click();
  await expect(told).toHaveAccessibleName("January 2028 is when you’d have read the 26 you own. 16 given away.");
  await expect(main.getByRole("button", { name: /pages\. You’d finish/ })).toHaveCount(26);
  await main.getByRole("button", { name: "Put them back" }).click();
  await expect(told).toHaveAccessibleName(/^October 2028/);
  const pace = main.getByRole("slider", { name: "Pages a night" });
  await pace.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
  await expect(told).toHaveAccessibleName(/^February 2028 .* That is if you buy no more/);
});

test("bookshelf: read one next, or give it away", async ({ page }) => {
  await open(page, "/preview/bookshelf?state=few");
  const main = page.locator("main");
  const books = main.getByRole("button", { name: /pages\. You’d finish/ });
  await expect(books.first()).toHaveAccessibleName(/^Salt and Other Weather/);
  await main.getByRole("button", { name: /^Nine Lighthouses/ }).click();
  await main.getByRole("button", { name: "Read it next" }).click();
  await expect(books.first()).toHaveAccessibleName(/^Nine Lighthouses/);
  await books.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(books.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await main.getByRole("button", { name: "Give it away" }).click();
  await expect(books).toHaveCount(5);
});
