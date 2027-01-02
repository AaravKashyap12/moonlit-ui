import { expect, open, sound, test } from "./look";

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

test("each answer is a poster in its own colour, and the label in the list is that colour too", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await open(page, "/preview/questions");
  const seen = new Set<string>();
  const tabs = page.getByRole("tab");
  const many = await tabs.count();
  for (let i = 0; i < many; i++) {
    await tabs.nth(i).click();
    const poster = page.locator(".moon-questions-poster").last();
    await expect(poster.locator(".moon-thing")).toHaveCount(1);
    const colour = await poster.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await tabs.nth(i).locator(".moon-questions-label").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(colour);
    seen.add(colour);
  }
  expect(seen.size).toBe(7);
  // the last one is taken down once the next is over it
  await expect(page.locator(".moon-questions-poster")).toHaveCount(1);
});

test("the why of it never runs into the picture", async ({ page }) => {
  for (const width of [1200, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const state of ["list", "long"]) {
      await open(page, `/preview/questions?state=${state}`);
      const tabs = page.getByRole("tab");
      for (let i = 0; i < (await tabs.count()); i++) {
        await tabs.nth(i).click();
        const [text, word] = await page.locator(".moon-questions-wall").evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el.querySelector(".moon-questions-why:not([hidden]) > p:not(.sr-only)")!);
          return [range.getBoundingClientRect().top, [...el.querySelectorAll(".moon-questions-poster")].at(-1)!.querySelector(".moon-questions-word > span")!.getBoundingClientRect().bottom];
        });
        expect(text, `${width} ${state} ${i}`).toBeGreaterThan(word - 2);
      }
    }
  }
});

sound("questions", ["list", "long"]);
