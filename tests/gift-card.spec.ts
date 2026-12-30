import { expect, open, test } from "./watch";

/** Whether there is a graphics card to draw with. Without one the card is plain, on purpose. */
const drawn = (page: import("@playwright/test").Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));

/** Without a graphics card there is no pattern, and the amount is printed. */
const canPrint = (page: import("@playwright/test").Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));

/** How much the panel's figures stand out from its ground: the spread of its brightness, taken over whole lines. */
const contrast = (page: import("@playwright/test").Page) =>
  page.locator(".moon-gift-card canvas").first().evaluate((c: HTMLCanvasElement) => {
    const [x, y, w, h] = [0.62, 0.42, 0.3, 0.2].map((v, i) => Math.round(v * (i % 2 ? c.height : c.width)));
    const d = c.getContext("2d")!.getImageData(x, y, w, h).data;
    const box = Math.round(w / 14);
    const means: number[] = [];
    for (let by = 0; by + box <= h; by += box)
      for (let bx = 0; bx + box <= w; bx += box) {
        let s = 0;
        for (let j = 0; j < box; j++) for (let i = 0; i < box; i++) s += d[((by + j) * w + bx + i) * 4];
        means.push(s / box / box);
      }
    const m = means.reduce((a, b) => a + b, 0) / means.length;
    return Math.sqrt(means.reduce((a, b) => a + (b - m) ** 2, 0) / means.length);
  });

test("the amount is hidden until the card is tilted, and hidden again after", async ({ page }) => {
  await open(page, "/preview/gift-card");
  test.skip(!(await canPrint(page)), "no graphics card");
  await page.waitForTimeout(3200); // the hint has been and gone
  const card = page.getByRole("group", { name: "Gift card from Northfield Studio" });
  await expect(card).toHaveAccessibleDescription(/^£50\. Number 4821 7730 0516\./);
  test.skip(!(await drawn(page)), "nothing is hidden on a plain card");
  const flat = await contrast(page);
  await card.focus();
  await page.keyboard.down("ArrowDown");
  await expect.poll(() => contrast(page)).toBeGreaterThan(flat * 2.5);
  await page.keyboard.up("ArrowDown");
  await expect.poll(() => contrast(page)).toBeLessThan(flat * 1.4);
});

test("two numbers make two patterns", async ({ page }) => {
  await open(page, "/preview/gift-card?state=pair");
  test.skip(!(await canPrint(page)), "no graphics card");
  test.skip(!(await drawn(page)), "there is no pattern on a plain card");
  await page.waitForTimeout(800);
  const lace = (i: number) => page.locator(".moon-gift-card canvas").nth(i).evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, Math.round(c.width * 0.5), c.height).data;
    let n = 0;
    for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] < 420) n++;
    return n;
  });
  expect(await lace(0)).not.toBe(await lace(1));
});
