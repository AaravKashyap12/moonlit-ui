import { expect, open, test } from "./watch";

test("faint letters are counted and marked, and one press moves the words clear", async ({ page }) => {
  await open(page, "/preview/gradient?state=poster");
  const words = page.getByRole("button", { name: /^Slow mornings/ });
  await expect(page.getByRole("status")).toHaveText(/\d+ of 12 letters are too faint/);
  expect(await words.locator("i").count()).toBeGreaterThan(0);
  const before = (await words.boundingBox())!;
  await page.getByRole("button", { name: "Move them clear" }).click();
  await expect(page.getByRole("status")).toHaveText("Every letter can be read");
  await expect(words.locator("i")).toHaveCount(0);
  await expect.poll(async () => Math.abs((await words.boundingBox())!.x - before.x)).toBeGreaterThan(20);
});

test("a colour is added on the line, moved, and pulled off", async ({ page }) => {
  await open(page, "/preview/gradient?state=poster");
  const pic = (await page.locator(".moon-gradient-picture").boundingBox())!;
  const at = (t: number) => ({ x: pic.x + pic.width * (0.12 + 0.74 * t), y: pic.y + pic.height * (0.16 + 0.68 * t) });
  await page.mouse.click(at(0.25).x, at(0.25).y);
  await expect(page.locator("[data-knob]")).toHaveCount(4);
  const mine = page.getByRole("button", { name: /^Colour at 25%/ });
  await expect(mine).toBeVisible();
  // pulled well away from the line, it goes
  await page.mouse.move(at(0.25).x, at(0.25).y);
  await page.mouse.down();
  await page.mouse.move(at(0.25).x + 60, at(0.25).y - 70, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("[data-knob]")).toHaveCount(3);
});

test("by keyboard: a colour moved, opened and taken off", async ({ page }) => {
  await open(page, "/preview/gradient?state=round");
  const mid = page.locator('[data-knob="1"]');
  await mid.focus();
  await page.keyboard.press("ArrowRight");
  await expect(mid).toHaveAccessibleName(/^Colour at 47%/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Colour" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(mid).toBeFocused();
  await page.keyboard.press("Delete");
  await expect(page.locator("[data-knob]")).toHaveCount(2);
});

test("the CSS paints what is drawn", async ({ page }) => {
  await open(page, "/preview/gradient?state=poster");
  const css = (await page.getByRole("button", { name: "Copy CSS" }).getAttribute("title"))!;
  // corner to corner on a 430 by 270 box: the line runs down to the right
  expect(css).toMatch(/^linear-gradient\(120deg in oklab, #15264b [\d.]+%, #b86b7b [\d.]+%, #f8deb4 [\d.]+%\)$/);
});
test("it says it has copied only when it has", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("no")) } }));
  await open(page, "/preview/gradient?state=poster");
  await page.getByRole("button", { name: "Copy CSS" }).click();
  await expect(page.getByRole("button", { name: "Couldn’t copy" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copied" })).toHaveCount(0);
});
