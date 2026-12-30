import { expect, open, test } from "./watch";

test.beforeEach(async ({ page }) => {
  // counts the notes, since a test has no ears
  await page.addInitScript(() => {
    const w = window as unknown as { plucks: number };
    w.plucks = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a: Parameters<typeof start>) {
      w.plucks++;
      return start.apply(this, a);
    };
  });
});
const plucks = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { plucks: number }).plucks);
const crank = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Crank" });

test("silent until asked, then it plays the words and stops", async ({ page }) => {
  await open(page, "/preview/music-box");
  await page.waitForTimeout(400);
  expect(await plucks(page)).toBe(0);
  await page.getByLabel("Punch some words").fill("Ada");
  await expect(page.getByRole("img", { name: 'A strip of paper with "Ada" punched in it' })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => plucks(page), { timeout: 8000 }).toBeGreaterThan(8);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("the crank: a hand turns it on, back is silent, and so are the keys", async ({ page }) => {
  await open(page, "/preview/music-box");
  const box = (await crank(page).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const turn = async (way: number) => {
    await page.mouse.move(x + 36, y);
    await page.mouse.down();
    for (let i = 1; i <= 32; i++) await page.mouse.move(x + 36 * Math.cos(way * i * 0.2), y + 36 * Math.sin(way * i * 0.2));
    await page.waitForTimeout(150);
    await page.mouse.up();
  };
  await turn(1);
  const after = await plucks(page);
  expect(after).toBeGreaterThan(5);
  await page.waitForTimeout(900);
  const rest = await plucks(page);
  await turn(-1);
  await page.waitForTimeout(700);
  expect(await plucks(page)).toBe(rest);
  await crank(page).focus();
  await page.keyboard.press("PageUp");
  await expect.poll(() => plucks(page)).toBeGreaterThan(rest);
});
