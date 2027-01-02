import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

const front = "/";
/** Down to the night at the foot of the page. */
const toNight = async (page: Page, up = 120) => {
  const app = page.getByRole("heading", { name: "Release 4.2" }).last();
  // the parts above are still arriving on the way down, so go again if the page has grown
  await expect(async () => {
    await app.evaluate((e, by) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - by, behavior: "instant" }), up);
    await page.waitForTimeout(150);
    expect(Math.abs((await app.evaluate((e) => e.getBoundingClientRect().top)) - up)).toBeLessThan(4);
  }).toPass();
};

test("it opens in daylight, and night comes to the window and the header at the foot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, front);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Try it before you copy it.");
  const hour = page.locator("main .dark, main .light").filter({ has: page.getByRole("heading", { name: "Release 4.2" }) }).last();
  const header = page.locator("header.site-nav");
  await expect(header).not.toHaveClass(/\bdark\b/);
  await expect(hour).toHaveClass(/\blight\b/);
  await toNight(page);
  await expect(hour).toHaveClass(/\bdark\b/);
  await expect(header).toHaveClass(/\bdark\b/);
  // and it is day again for someone who goes back up
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(hour).toHaveClass(/\blight\b/);
  await expect(header).not.toHaveClass(/\bdark\b/);
});

/** The scene at the foot takes its time, and on GitHub's machines up to twice as long. */
const PLAYED = { timeout: process.env.CI ? 45_000 : 20_000 };

test("the hand sends the email and asks for one thing more, and never takes the keyboard", async ({ page }) => {
  test.setTimeout(process.env.CI ? 150_000 : 60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, front);
  await toNight(page);
  const at = await page.evaluate(() => scrollY);
  await page.evaluate(() => {
    const w = window as unknown as { taken: string[] };
    w.taken = [];
    addEventListener("focusin", (e) => w.taken.push((e.target as Element).tagName));
  });
  await expect(page.getByText("Sent to 2,310 people").first()).toBeVisible(PLAYED);
  await expect(page.getByText("4.2 is out:")).toBeVisible(PLAYED);
  expect(await page.evaluate(() => [(window as unknown as { taken: string[] }).taken, scrollY])).toEqual([[], at]);
});

test("reach in, and the window is the reader's", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, front);
  await toNight(page);
  await page.mouse.move(640, 500);
  const box = page.getByLabel("Ask a question").last();
  await box.fill("Make the email shorter");
  await page.waitForTimeout(3500);
  await expect(box).toHaveValue("Make the email shorter");
  await expect(page.getByText("Sent to 2,310 people")).toHaveCount(0);
  await box.press("Enter");
  await expect(page.getByText("Make the email shorter")).toBeVisible();
});

for (const width of [320, 390, 820, 1100])
  test(`nothing runs off the side at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, front);
    for (let y = 0; y < 12_000; y += 1500) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(60);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // the words and the two buttons are all on the screen
    const edges = await page.locator("main h1, main h1 ~ p, main h1 ~ div a, main h2, main h2 ~ div a").evaluateAll((all) => all.map((e) => e.getBoundingClientRect().right));
    expect(Math.max(...edges)).toBeLessThanOrEqual(width);
  });

test("copying a part's command from the table: its name says so, whole, and no word lies on another", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/");
  for (const id of ["theme-toggle", "dial"]) {
    const cell = page.locator(`[data-cell="${id}"]`);
    await cell.hover({ position: { x: 20, y: 14 } });
    const copy = cell.getByRole("button", { name: /^Copy the command that adds/ });
    const said = cell.locator("a .moon-turn");
    const resting = (await said.boundingBox())!.width;
    expect(resting, "the name has all the room it needs").toBeGreaterThan(38);
    await copy.click();
    await expect(said).toHaveAttribute("data-turned", "true");
    await expect(copy).toHaveText("");
    await expect(said).not.toHaveAttribute("data-turned", "true", { timeout: 15_000 });
  }
});
