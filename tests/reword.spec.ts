import { expect, open, test } from "./watch";

test("the word changes, and is ordinary text when it is still", async ({ page }) => {
  await open(page, "/preview/reword?state=yours");
  const line = page.getByText(/We meet on/);
  await expect(line).toHaveText("We meet on Wednesday, at ten.");
  await page.getByRole("button", { name: "Friday" }).click();
  await expect(page.locator(".moon-reword")).toHaveAttribute("data-lines", "");
  await expect(line).toHaveText("We meet on Friday, at ten.");
  await expect(page.locator(".moon-reword")).not.toHaveAttribute("data-lines", "");
  // changed twice in quick succession, it ends on the last
  await page.getByRole("button", { name: "Monday" }).click();
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Tuesday" }).click();
  await expect(line).toHaveText("We meet on Tuesday, at ten.");
});

test("it goes on by itself, and waits under a pointer", async ({ page }) => {
  await page.goto("/preview/reword");
  const word = page.locator(".moon-reword-text");
  await expect(word).toHaveText("letters");
  await expect(word).toHaveText("photographs", { timeout: 8000 });
  await word.hover();
  await page.waitForTimeout(3300);
  await expect(word).toHaveText("photographs");
});
