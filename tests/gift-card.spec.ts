import { graphicsCard } from "./cards";
import { expect, open, test } from "./watch";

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
  test.skip(!(await graphicsCard(page)), "without a graphics card there is no pattern, and the amount is printed");
  // the hint has been, and has gone again
  await page.waitForTimeout(3200);
  await expect.poll(() => page.locator("[style*='--moon-gift-x']").first().evaluate((el) => ["x", "y"].map((way) => (el as HTMLElement).style.getPropertyValue(`--moon-gift-${way}`)))).toEqual(["0.000", "0.000"]);
  const card = page.getByRole("group", { name: "Gift card from Northfield Studio" });
  await expect(card).toHaveAccessibleDescription(/^£50\. Number 4821 7730 0516\./);
  const flat = await contrast(page);
  await card.focus();
  await page.keyboard.down("ArrowDown");
  await expect.poll(() => contrast(page)).toBeGreaterThan(flat * 2.5);
  await page.keyboard.up("ArrowDown");
  await expect.poll(() => contrast(page)).toBeLessThan(flat * 1.4);
});

test("two numbers make two patterns", async ({ page }) => {
  await open(page, "/preview/gift-card?state=pair");
  test.skip(!(await graphicsCard(page)), "without a graphics card there is no pattern");
  await page.waitForTimeout(800);
  const lace = (i: number) => page.locator(".moon-gift-card canvas").nth(i).evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, Math.round(c.width * 0.5), c.height).data;
    let n = 0;
    for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] < 420) n++;
    return n;
  });
  expect(await lace(0)).not.toBe(await lace(1));
});
