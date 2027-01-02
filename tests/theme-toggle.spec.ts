import { phone } from "./finger";
import { expect, open, test } from "./watch";

const dark = "html.dark";
const at = "/preview/theme-toggle?state=";

test("the site opens in light, even on a computer that is dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/");
  await expect(page.locator(dark)).toHaveCount(0);
});

for (const [name, state, sel] of [["the button", "button", "[data-slot=moon-theme-toggle]"], ["the sky", "sky", ".moon-sky"]] as const)
  test(`${name}: there and back, and nothing left behind`, async ({ page }) => {
    await open(page, at + state);
    const toggle = page.locator("main").locator(sel);
    for (const night of [true, false]) {
      await toggle.click();
      await expect(page.locator(dark)).toHaveCount(night ? 1 : 0);
      // the light has settled: no marks of the change stay on the page or the button
      await expect(page.locator("html.moon-reinking")).toHaveCount(0);
      expect(await toggle.evaluate((e) => [(e as HTMLElement).style.viewTransitionName ?? "", "reinkPressed" in (e as HTMLElement).dataset])).toEqual(["", false]);
    }
    expect(await page.evaluate(() => document.documentElement.getAttribute("style") ?? "")).not.toContain("reink");
  });

test("pressed again and again, it ends on the last choice", async ({ page }) => {
  await open(page, at + "button");
  const toggle = page.locator("main [data-slot=moon-theme-toggle]");
  // the page cannot be pressed while the light moves, so the presses are the keyboard's own way in
  await toggle.evaluate((e) => {
    for (let i = 0; i < 5; i++) (e as HTMLElement).click();
  });
  const chosen = await page.evaluate(() => localStorage.getItem("theme"));
  await page.waitForTimeout(2600);
  await expect(page.locator("html.moon-reinking")).toHaveCount(0);
  await expect(page.locator(dark)).toHaveCount(chosen === "dark" ? 1 : 0);
});

test("with reduced motion it simply changes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, at + "sky");
  await page.locator("main .moon-sky").click();
  await expect(page.locator(dark)).toHaveCount(1, { timeout: 300 });
});

test("under a finger the sky keeps its edge round it, and there are 44 px to press", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, close } = await phone(browser, baseURL, at + "sky");
  const edge = await page.locator("main .moon-sky-view").evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return [s.width, s.height, s.transform];
  });
  expect(edge).toEqual(["72px", "36px", "none"]);
  const sky = (await page.locator("main .moon-sky").boundingBox())!;
  await page.touchscreen.tap(sky.x + sky.width / 2, sky.y - 3); // just over what is seen
  await expect(page.locator(dark)).toHaveCount(1);
  await close();
});

test("the theme changes and is remembered", async ({ page }) => {
  await open(page, "/components");
  await page.locator("[data-slot=moon-theme-toggle]").first().click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
