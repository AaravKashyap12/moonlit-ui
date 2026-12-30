import { expect, open, test } from "./watch";

test("a reaction dragged onto a phrase stays with its words", async ({ page }) => {
  await open(page, "/preview/reactions?state=none");
  const phrase = page.locator(".moon-reactions-phrase", { hasText: "The hare in the margin is perfect" });
  const before = await page.locator(".moon-reactions-text").boundingBox();
  const heart = (await page.getByRole("button", { name: "Love", exact: true }).boundingBox())!;
  // it runs over two lines, so its box also holds its neighbours: aim at its own first line
  const to = await phrase.evaluate((el) => el.getClientRects()[0].toJSON() as DOMRect);
  await page.mouse.move(heart.x + 19, heart.y + 19);
  await page.mouse.down();
  await page.mouse.move(to.x + 40, to.y + 9, { steps: 12 });
  await expect(phrase).toHaveAttribute("data-over", "");
  await page.mouse.up();
  const mark = page.getByRole("button", { name: "Love on “The hare in the margin is perfect”: You" });
  await expect(mark).toBeVisible();
  // nothing moved to make room for it
  expect(await page.locator(".moon-reactions-text").boundingBox()).toEqual(before);
  await mark.click();
  await expect(mark).toHaveCount(0);
});

test("a press is for the whole message, and counts with the others", async ({ page }) => {
  await open(page, "/preview/reactions?state=message");
  await page.getByRole("button", { name: "Well done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Well done, 2: You and Theo" })).toBeVisible();
  await page.getByRole("button", { name: "Well done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Well done, 1: Theo" })).toBeVisible();
});

test("by keyboard: picked up, carried to the words, and set down", async ({ page }) => {
  await open(page, "/preview/reactions?state=none");
  await page.getByRole("button", { name: "Agree", exact: true }).focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".moon-reactions-phrase[data-over]")).toHaveText("but page twelve is a shade too dark");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Agree on “but page twelve is a shade too dark”: You" })).toBeVisible();
});

test("a time is not cut in half", async ({ page }) => {
  await open(page, "/preview/reactions?state=long");
  await expect(page.locator(".moon-reactions-phrase", { hasText: "10:30" })).toHaveText("I ring them at 10:30 to press for sooner");
});
