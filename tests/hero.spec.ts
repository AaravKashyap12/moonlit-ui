import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

/*
 * Behind the pamphlet the picture on its cover carries on into the page. That only works
 * while the two meet: the drawing has to know where the cover is, at every width.
 */
const edges = (page: Page) =>
  page.evaluate(() => {
    const seen = (sel: string) => [...document.querySelectorAll<HTMLImageElement>(sel)].find((i) => i.getBoundingClientRect().width > 0)!;
    const cover = seen('#folio img[src*="folio-cover"]').getBoundingClientRect();
    const plate = seen('#folio img[src*="/moonlight"]');
    const r = plate.getBoundingClientRect();
    const [x0, x1, y0] = ["--x0", "--x1", "--y0"].map((n) => +getComputedStyle(plate).getPropertyValue(n));
    const unit = r.width / (x1 - x0);
    return { left: r.left - x0 * unit - cover.left, right: r.left + (800 - x0) * unit - cover.right, top: r.top - y0 * unit - cover.top, loaded: plate.complete && plate.naturalWidth > 0, over: document.documentElement.scrollWidth - innerWidth };
  });

for (const [w, h] of [[1920, 1080], [1470, 804], [1024, 768], [820, 1180], [390, 844]]) {
  test(`the drawing meets the cover at ${w} by ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, "/winter");
    await expect.poll(async () => (await edges(page)).loaded).toBe(true);
    await page.waitForTimeout(300);
    const e = await edges(page);
    for (const side of [e.left, e.right, e.top]) expect(Math.abs(side)).toBeLessThan(2);
    expect(e.over, "nothing hangs out of the side of the page").toBe(0);
  });
}

test("the light leaves the moon when the cover opens, and comes back when it shuts", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 804 });
  await open(page, "/winter");
  const light = page.locator('#folio img[src="/art/moonlight.avif"]');
  await expect(light).toHaveCSS("opacity", "0.6");
  await page.evaluate(() => scrollTo({ top: 520, behavior: "instant" }));
  await expect(light).toHaveCSS("opacity", "0");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(light).toHaveCSS("opacity", "0.6");
});
