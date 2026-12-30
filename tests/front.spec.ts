import { expect, open, test } from "./watch";

const front = "/front";

test("it opens at night, and morning comes to the window and the header on the way down", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, front);
  const hour = page.locator("main .dark, main .light").filter({ has: page.getByRole("heading", { name: "Release 4.2" }) }).first();
  const header = page.locator("header.site-nav");
  await expect(hour).toHaveClass(/\bdark\b/);
  await expect(header).toHaveClass(/\bdark\b/);
  await page.evaluate(() => scrollTo(0, 720));
  await expect(hour).toHaveClass(/\blight\b/);
  await page.evaluate(() => scrollTo(0, 1500));
  await expect(header).not.toHaveClass(/\bdark\b/);
  // and it is night again for someone who goes back up
  await page.evaluate(() => scrollTo(0, 0));
  await expect(hour).toHaveClass(/\bdark\b/);
  await expect(header).toHaveClass(/\bdark\b/);
});

test("on an ink page it stays night", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, front);
  await page.evaluate(() => scrollTo(0, 720));
  await page.waitForTimeout(300);
  await expect(page.locator("main .light")).toHaveCount(0);
});

test("the hand sends the email and asks for one thing more, and never takes the keyboard", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, front);
  await page.evaluate(() => {
    const w = window as unknown as { taken: string[] };
    w.taken = [];
    addEventListener("focusin", (e) => w.taken.push((e.target as Element).tagName));
  });
  await expect(page.getByText("Sent to 2,310 people").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("4.2 is out:")).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => [(window as unknown as { taken: string[] }).taken, scrollY])).toEqual([[], 0]);
});

test("reach in, and the window is the reader's", async ({ page, isMobile }) => {
  test.skip(!!isMobile);
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, front);
  await page.mouse.move(640, 600);
  const box = page.getByLabel("Ask a question").first();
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
    const edges = await page.locator("main section").first().locator("h1, h1 ~ p, h1 ~ div a").evaluateAll((all) => all.map((e) => e.getBoundingClientRect().right));
    expect(Math.max(...edges)).toBeLessThanOrEqual(width);
  });
