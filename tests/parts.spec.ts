import { parts } from "@/site/parts";
import { expect, test } from "./watch";

/* Every state of every part: it shows, nothing fails, and it fits a phone. */

/** Short words and sums of money that are cut in two at the end of a line. A long word, an address or the name of a file may be; "£2,570.4" and "0" may not. */
const broken = () => {
  const cut = new Set<string>();
  const walk = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode as Text;
    const el = text.parentElement!;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("[aria-hidden=true], svg, textarea, .sr-only")) continue;
    // a line may end after a hyphen: "twenty-" and "five"
    for (const word of text.data.matchAll(/[^\s\u2010-\u2015-]+/g)) {
      if (word[0].length < 2 || word[0].length > 16) continue;
      const range = document.createRange();
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      if (new Set([...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top / 4))).size > 1) cut.add(word[0]);
    }
  }
  return [...cut];
};

/** How far the page can be pulled sideways. Safari's engine goes on reporting the old width when a window with something open in it is made narrow, so it is pulled, and not only asked. */
const sideways = () => {
  const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (over <= 0) return over;
  scrollTo(over, 0);
  const x = scrollX;
  scrollTo(0, 0);
  return x;
};

for (const part of parts)
  test(part.name, async ({ page }) => {
    for (const state of part.states) {
      await page.setViewportSize({ width: 1100, height: 800 });
      await page.goto(`/preview/${part.id}?state=${state.id}`);
      const shown = page.locator("main > div").first();
      await expect(shown).toBeVisible();
      expect((await shown.boundingBox())!.height, state.label).toBeGreaterThan(24);
      await page.setViewportSize({ width: 360, height: 740 });
      await expect.poll(() => page.evaluate(sideways), { message: `${state.label} on a phone` }).toBeLessThanOrEqual(0);
      await page.setViewportSize({ width: 320, height: 740 });
      await expect.poll(() => page.evaluate(sideways), { message: `${state.label} on a small phone` }).toBeLessThanOrEqual(0);
      await expect.poll(() => page.evaluate(broken), { message: `${state.label}: words broken in two on a small phone` }).toEqual([]);
    }
  });
