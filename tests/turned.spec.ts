import { expect, test } from "./look";

// What is placed by measuring is still as wide as before in the first moment after a phone is turned. If that reaches
// the page, the browser zooms out to fit it in, and stays there.
for (const id of ["prints", "notification-settings", "turntable", "hours", "sampler", "countdown", "fitted"])
  test(`${id}: a phone turned on its side and back isn't left zoomed out`, async ({ browser, baseURL, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium can be made to turn a phone");
    const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, baseURL });
    const page = await context.newPage();
    await page.goto(`/preview/${id}`);
    await page.waitForTimeout(500);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(300);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => [visualViewport!.scale, document.documentElement.scrollWidth])).toEqual([1, 390]);
    await context.close();
  });
