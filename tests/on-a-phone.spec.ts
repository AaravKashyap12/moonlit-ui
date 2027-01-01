import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

/*
 * What the page asks of a phone's memory. An iPhone closes a tab that takes too
 * much, and the reader sees the page reload under their thumb. The numbers here
 * are counted from the page, so they are the same on every machine.
 */

test.skip(({ browserName }) => browserName === "firefox", "Firefox has no phone to pretend to be");
test.use({ viewport: { width: 393, height: 659 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

/** Counts the graphics contexts that are still open. */
async function countContexts(page: Page) {
  await page.addInitScript(() => {
    const made: WebGL2RenderingContext[] = [];
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      const c = (get as (...a: unknown[]) => unknown).apply(this, a);
      if (/webgl/.test(String(a[0])) && c && !made.includes(c as WebGL2RenderingContext)) made.push(c as WebGL2RenderingContext);
      return c;
    } as typeof get;
    Object.assign(window, { openContexts: () => made.filter((c) => !c.isContextLost()).length });
  });
  return () => page.evaluate(() => (window as unknown as { openContexts: () => number }).openContexts());
}

test("a turning leaf keeps slivers of its pages, not a whole page for every strip", async ({ page }) => {
  await open(page, "/preview/folio?state=catalogue");
  await page.getByRole("button", { name: /next/i }).click();
  await page.waitForSelector(".moon-folio-leaf", { state: "attached" });
  const kept = await page.evaluate(() => {
    const sheet = document.querySelector<HTMLElement>(".moon-folio-sheet")!;
    let area = 0;
    for (const s of document.querySelectorAll<HTMLElement>(".moon-folio-side")) {
      const css = getComputedStyle(s);
      if (css.visibility === "hidden" || css.display === "none") continue;
      area += css.overflow === "hidden" ? s.offsetWidth * s.offsetHeight : sheet.offsetWidth * sheet.offsetHeight;
    }
    return area / (sheet.offsetWidth * sheet.offsetHeight);
  });
  expect(kept).toBeGreaterThan(0);
  expect(kept, "pages' worth of picture held by one leaf").toBeLessThan(16);
});

test("the home page lets go of the graphics the reader has left behind", async ({ page }) => {
  const contexts = await countContexts(page);
  await open(page, "/");
  await page.waitForTimeout(1500); // the globe has been drawn by then, or is about to be
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect.poll(contexts, { timeout: 15_000 }).toBe(0);
});

test.describe("before any script has run", () => {
  for (const width of [320, 360, 390])
    test(`nothing hangs out of the side of the home page at ${width}`, async ({ browser, baseURL }) => {
      // measured by a page that may run scripts, in a frame that may not
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
      await page.goto(`${baseURL}/robots.txt`);
      await page.evaluate((w) => {
        const f = document.createElement("iframe");
        f.setAttribute("sandbox", "allow-same-origin");
        f.style.cssText = `border:0;width:${w}px;height:700px`;
        f.src = "/";
        document.body.append(f);
        return new Promise((done) => (f.onload = done));
      }, width);
      const wide = await page.evaluate(() => document.querySelector("iframe")!.contentDocument!.documentElement.scrollWidth);
      expect(wide).toBe(width);
      await page.close();
    });
});

test("a seal is ready when it comes into view, and puts its press away when it leaves", async ({ page }) => {
  const contexts = await countContexts(page);
  await open(page, "/components/peel");
  const seal = page.locator('[data-slot="moon-peel"]').first();
  // the live seal takes the place of the printed one as the page wakes, so look again if it changes under us
  await expect(async () => {
    await seal.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await expect(seal).toHaveAttribute("data-ready", "", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(contexts, { timeout: 15_000 }).toBe(0);
});

test("the home page keeps still while it is read", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium measures layout shift");
  await page.addInitScript(() => {
    Object.assign(window, { shifted: 0 });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { shifted: number }).shifted += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await open(page, "/");
  await page.waitForTimeout(1500);
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < end; y += 260) {
    await page.evaluate((to) => scrollTo(0, to), y);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(2500); // the names in "Ask … for one" have changed twice by now
  expect(await page.evaluate(() => (window as unknown as { shifted: number }).shifted)).toBeLessThan(0.1);
});

test("the first headline takes the same lines before its typeface arrives", async ({ page }) => {
  test.skip(process.platform !== "darwin", "the stand-in is cut from Arial, which a phone and a Mac have and a Linux machine may not");
  await page.setViewportSize({ width: 390, height: 844 });
  const height = () => page.locator("h1").evaluate((h) => h.getBoundingClientRect().height);
  await open(page, "/");
  await page.evaluate(() => document.fonts.ready);
  const real = await height();
  await page.route(/\.woff2/, (r) => r.fulfill({ status: 200, contentType: "font/woff2", body: "" }));
  await page.goto("/");
  await page.waitForTimeout(300);
  expect(Math.abs((await height()) - real)).toBeLessThan(2);
});
