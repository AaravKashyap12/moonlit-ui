import { expect, open, test } from "./watch";

test("the answer follows the question, by key and by pointer", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await open(page, "/preview/questions");
  const word = page.locator(".moon-questions-word:not([data-leaving])");
  await expect(word).toHaveText("Yes");
  await page.getByRole("tab", { name: /What does it cost/ }).hover();
  await expect(word).toHaveText("£8");
  await page.mouse.move(1190, 890);
  await expect(word).toHaveText("Yes");
  await page.getByRole("tab", { name: /Can I leave/ }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(word).toHaveText("Never");
  await expect(page.getByRole("tabpanel")).toContainText("locked with a key");
  // the leaving word goes, and leaves nothing behind it
  await page.waitForTimeout(600);
  await expect(page.locator(".moon-questions-word")).toHaveCount(1);
});

test("the word fits, on the smallest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/questions");
  for (const name of [/How long/, /take my work/, /an app for/]) {
    await page.getByRole("tab", { name }).click();
    await page.waitForTimeout(500);
    const [word, box] = await page.locator(".moon-questions-word:not([data-leaving])").evaluate((e) => [Math.max(...[...e.querySelectorAll(".moon-questions-letter")].map((l) => l.getBoundingClientRect().right)), e.getBoundingClientRect().right]);
    expect(word).toBeLessThanOrEqual(box + 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a longer answer is set smaller, on more lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "/preview/questions?state=long");
  const word = page.locator(".moon-questions-word:not([data-leaving])");
  await expect(word.locator(":scope > span > span")).not.toHaveCount(1);
  const [ends, room] = await word.evaluate((e) => [Math.max(...[...e.querySelectorAll(":scope > span > span > span")].map((l) => l.getBoundingClientRect().right)), e.getBoundingClientRect().right]);
  expect(ends).toBeLessThanOrEqual(room + 1);
  await page.getByRole("tab", { name: /When do I pay/ }).click();
  await expect(word).toHaveText(/On the\s*first/);
});
