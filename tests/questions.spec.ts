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

test("each answer has a thing beside it, in ink, and the one part in colour is the answer", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await open(page, "/preview/questions");
  const tabs = page.getByRole("tab");
  const many = await tabs.count();
  for (let i = 0; i < many; i++) {
    await tabs.nth(i).click();
    const thing = page.locator(".moon-questions-poster").last().locator(".moon-thing");
    await expect(thing).toHaveCount(1);
    /** How much of it is in ink, in blue, in the one warm light, and in anything else, in pixels. */
    const inks = () =>
      thing.evaluate((el) => {
        const n = { ink: 0, blue: 0, warm: 0, other: 0 };
        for (const c of el.querySelectorAll("canvas")) {
          if (!c.width) continue; // not drawn yet
          const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
          for (let i = 0; i < data.length; i += 4) {
            // a hair along an edge is never a whole pixel of ink
            if (data[i + 3] < 90) continue;
            const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
            if (Math.max(r, g, b) - Math.min(r, g, b) < 40) n.ink++;
            else if (b > r + 30) n.blue++;
            else if (r > b + 60 && g > b + 40) n.warm++;
            else n.other++;
          }
        }
        return n;
      });
    await expect.poll(async () => (await inks()).blue, { message: `answer ${i}` }).toBeGreaterThan(60);
    const { ink, warm, other } = await inks();
    // a glass is hardly there at all
    expect(ink, `answer ${i}`).toBeGreaterThan(100);
    expect(other, `answer ${i}`).toBeLessThan(200);
    // the sun outside the door is the only other light there is
    if (i) expect(warm, `answer ${i}`).toBe(0);
    else expect(warm).toBeGreaterThan(200);
  }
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
