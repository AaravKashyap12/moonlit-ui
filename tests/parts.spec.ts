import { partList } from "@/site/parts";
import { expect, test } from "./watch";

/* Every state of every part: it shows, nothing fails, and it fits a phone. */

/** How far the page can be pulled sideways. Safari's engine goes on reporting the old width when a window with something open in it is made narrow, so it is pulled, and not only asked. */
const sideways = () => {
  const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (over <= 0) return over;
  scrollTo(over, 0);
  const x = scrollX;
  scrollTo(0, 0);
  return x;
};

for (const part of partList)
  test(part.name, async ({ page }) => {
    for (const state of part.states) {
      await page.setViewportSize({ width: 1100, height: 800 });
      await page.goto(`/preview/${part.id}?state=${state.id}`);
      const shown = page.locator("main > div").first();
      await expect(shown).toBeVisible();
      expect((await shown.boundingBox())!.height, state.label).toBeGreaterThan(24);
      await page.setViewportSize({ width: 360, height: 740 });
      await expect.poll(() => page.evaluate(sideways), { message: `${state.label} on a phone` }).toBeLessThanOrEqual(0);
    }
  });
