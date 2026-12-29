import { expect, open, test } from "./watch";

/*
 * The picture at the foot of every page is pale ink, so it needs a dark ground whatever the theme.
 * On a light page night comes just before it, and the bar at the top goes dark over it.
 */
const PAPER = "rgb(247, 246, 243)";
const INK = "rgb(16, 15, 14)";

for (const url of ["/components/measure", "/components", "/agents", "/theming", "/installation"]) {
  test(`the picture is on a dark ground: ${url}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page, url);
    await expect(page.locator("body")).toHaveCSS("background-color", PAPER);
    await expect(page.locator("footer > .dark")).toHaveCSS("background-color", INK);
    await expect(page.locator("footer > [data-night-edge]")).toBeVisible();
  });
}

test("the theme can be turned over in the footer without it moving", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await open(page, "/components/measure");
  // the bar, or whatever holds it, on ink
  const bar = page.locator(".dark .nav-capsule, .dark.nav-capsule");
  await expect(bar).toHaveCount(0);
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(bar).toHaveCount(1);
  const button = page.locator("footer button").last();
  await expect(button).toBeInViewport();
  await page.waitForTimeout(400);
  const y = (await button.boundingBox())!.y;
  await button.click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.locator("footer > [data-night-edge]")).toBeHidden();
  expect((await button.boundingBox())!.y).toBeCloseTo(y, 0);
});
