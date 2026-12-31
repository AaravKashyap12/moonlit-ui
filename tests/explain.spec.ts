import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("the sum is made of the rows that count, and each leads to its place", async ({ page }) => {
  await open(page, "/preview/explain?state=page");
  const figure = page.getByRole("button", { name: /^£174\.15 ?, Not paid yet, in June/ });
  await figure.click();
  const sum = page.getByRole("dialog", { name: "Not paid yet, in June" });
  await expect(sum.locator(".moon-explain-line")).toHaveCount(5);
  await expect(sum).toContainText("Two days on the press");
  await expect(sum).not.toContainText("Rough paper");
  await expect(page.locator("[data-explained]")).toHaveCount(4);
  await sum.getByRole("button", { name: "Post" }).hover();
  await expect(page.locator('[data-explained="this"]')).toHaveText("£8.25");
  await page.keyboard.press("Escape");
  await expect(sum).toBeHidden();
  await expect(page.locator("[data-explained]")).toHaveCount(0);
  await expect(page.locator(".moon-explain-ghost")).toHaveCount(0);
});

test("what the parts leave over is said", async ({ page }) => {
  await open(page, "/preview/explain?state=rest");
  const sum = page.getByRole("dialog");
  await expect(sum.locator("[data-rest]")).toContainText("A line that is not in this list");
  await expect(sum.locator("[data-rest]")).toContainText("0.05");
});
