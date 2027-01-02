import { existsSync, readFileSync } from "node:fs";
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

/** Whether a part draws on a canvas, in its own file or in one it brings along. */
const draws = (file: string, seen = new Set<string>()): boolean => {
  if (seen.has(file) || !existsSync(file)) return false;
  seen.add(file);
  const text = readFileSync(file, "utf8");
  return /<canvas/.test(text) || [...text.matchAll(/from "\.\/([\w-]+)"/g)].some(([, name]) => draws(`registry/moonlit/${name}.tsx`, seen));
};

// most wait with their drawing until they come near, and a canvas that nobody has given a size is 300 px wide. At the top of a page, as above, that is over before it can be seen
for (const part of parts.filter((p) => draws(p.file)))
  test(`${part.name}: further down a phone page nothing sticks out that isn't drawn yet`, async ({ page }) => {
    await page.route("**/preview/**", async (route) => {
      if (route.request().resourceType() !== "document") return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace("</head>", "<style>main { margin-top: 4000px !important }</style></head>") });
    });
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`/preview/${part.id}?state=${part.states[0]!.id}`);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(sideways)).toBeLessThanOrEqual(0);
    const loose = await page.locator("main canvas").evaluateAll((all) =>
      (all as HTMLCanvasElement[]).filter((c) => c.width === 300 && c.height === 150 && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().right > c.parentElement!.getBoundingClientRect().right + 1).map((c) => c.className || c.parentElement!.className),
    );
    expect(loose, "wider than their place").toEqual([]);
  });
