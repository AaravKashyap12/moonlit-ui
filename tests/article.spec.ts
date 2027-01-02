import { expect, open, sound, test } from "./look";

test("article: as long as you have, and opened where it was cut", async ({ page }) => {
  await open(page, "/preview/article?state=all");
  const main = page.locator("main");
  await expect(main).toContainText("There is one taxi in the town");
  await expect(main).toContainText("That is all of it: 509 words.");
  await main.getByRole("button", { name: "Only the point of it" }).click();
  await expect(main).not.toContainText("There is one taxi in the town");
  await expect(main).toContainText("On paper, everybody got home.");
  await main.getByRole("button", { name: "Read the 2 sentences left out here" }).first().click();
  await expect(main).toContainText("There is one taxi in the town");
  await expect(main).not.toContainText("A letter was written.");
  const have = main.getByRole("slider", { name: "How long you have" });
  await have.focus();
  await page.keyboard.press("End");
  await expect(have).toHaveAttribute("aria-valuetext", "2½ minutes");
  await expect(main).toContainText("A letter was written.");
});

test("article: the paper is as far out as there is time, and its handle is on its edge", async ({ page }) => {
  await open(page, "/preview/article?state=all");
  const ends = () =>
    page.evaluate(() => {
      const leaf = [...document.querySelectorAll(".moon-article-leaf")].at(-1)!.getBoundingClientRect();
      const hand = document.querySelector(".moon-article-thumb")!.getBoundingClientRect();
      const first = document.querySelector(".moon-article-leaf")!.getBoundingClientRect();
      return { wide: leaf.right - first.left, off: Math.abs(leaf.right - (hand.left + hand.width / 2)) };
    });
  const out = await ends();
  expect(out.off).toBeLessThan(3);
  const hand = (await page.locator(".moon-article-thumb").boundingBox())!;
  const [x, y] = [hand.x + hand.width / 2 + 6, hand.y + hand.height - 40];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 150, y, { steps: 9 });
  // it follows the hand to the pixel, though the sentences go in steps
  await expect.poll(async () => Math.abs(out.wide - (await ends()).wide - 150)).toBeLessThan(3);
  await page.mouse.up();
  await expect(page.locator("main")).toContainText("I have 2 minutes");
  await page.waitForTimeout(700);
  expect((await ends()).off).toBeLessThan(3);
});

test("article: only what has come back is marked", async ({ page }) => {
  await open(page, "/preview/article?state=all");
  const marked = page.locator(".moon-article-new");
  const have = page.getByRole("slider", { name: "How long you have" });
  await have.focus();
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowLeft");
  await expect(marked).toHaveCount(0);
  await page.keyboard.press("End");
  const many = await marked.count();
  expect(many).toBeGreaterThan(2);
  expect(many).toBeLessThan(21);
});

test("article: a piece of your own has nothing of the sample in it", async ({ page }) => {
  await open(page, "/preview/article?state=plain");
  const main = page.locator("main");
  await expect(main).toContainText("One pot in twelve");
  for (const word of ["ferry", "Sample Writer", "Changed on"]) await expect(main).not.toContainText(word);
});

sound("article", ["all", "short", "plain"]);
