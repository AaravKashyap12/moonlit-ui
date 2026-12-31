import { phone } from "./finger";
import { expect, open, test } from "./watch";

/* A mouse can stay over a mark and read what it says. A finger covers it, so what it touched has to stay said once it is lifted. */
const CHARTS: [page: string, chart: string, along: number][] = [
  ["home-energy", ".moon-power", 0.6],
  ["shop-week", ".moon-shop-day", 0.5],
  ["time-off", ".moon-off", 0.3],
  ["meetings", ".moon-rooms", 0.5],
  ["owed", ".moon-owed", 0.5],
  ["replies", ".moon-replies", 0.5],
  ["keep-in-touch", ".moon-kept-line", 0.4],
];

test.describe("a finger", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "only Chromium can be given real touches");
  for (const [id, chart, along] of CHARTS)
    test(`${id}: what was touched is still said when the finger is lifted, until something else is pressed`, async ({ browser, baseURL }) => {
      const { page, finger, close } = await phone(browser, baseURL, `/preview/${id}`);
      const el = page.locator(chart).first();
      await el.scrollIntoViewIfNeeded();
      const b = (await el.boundingBox())!;
      const said = page.locator("main .moon-say");
      await finger.down([b.x + b.width * along, b.y + b.height / 2]);
      await finger.up();
      await expect(said).toHaveCount(1);
      const at = (await said.boundingBox())!;
      expect(at.x, "nothing of it is cut off").toBeGreaterThanOrEqual(b.x - 1);
      expect(at.x + at.width, "nothing of it is cut off").toBeLessThanOrEqual(b.x + b.width + 1);
      await finger.down([4, 4]);
      await finger.up();
      await expect(said).toHaveCount(0);
      await close();
    });
});

test("home energy: the note stands whole beside the place it is about, at either end", async ({ page }) => {
  await open(page, "/preview/home-energy");
  const b = (await page.locator(".moon-power").boundingBox())!;
  for (const along of [0.01, 0.49, 0.51, 0.99]) {
    const x = b.x + b.width * along;
    await page.mouse.move(x, b.y + 90);
    const at = (await page.locator(".moon-power-say").boundingBox())!;
    expect(at.x).toBeGreaterThanOrEqual(b.x);
    expect(at.x + at.width).toBeLessThanOrEqual(b.x + b.width + 0.5);
    expect(at.x > x || at.x + at.width < x, "it doesn’t cover what it is about").toBe(true);
  }
});
