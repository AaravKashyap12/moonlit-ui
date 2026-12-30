import { expect, open, test } from "./watch";

const heard = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Needle" });

/** A machine with no sound card has a clock for sound that stands still, in Safari's engine: the record turns, and nothing can be heard to pass. */
const silent = (page: import("@playwright/test").Page) =>
  page.evaluate(async () => {
    const c = new AudioContext();
    await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 1500))]);
    const from = c.currentTime;
    await new Promise((r) => setTimeout(r, 800));
    const still = c.currentTime - from < 0.05;
    void c.close();
    return still;
  });

test("Start puts the needle on the first song, and Stop keeps its place", async ({ page }) => {
  await open(page, "/preview/turntable");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", "On its rest");
  await page.getByRole("button", { name: "Start" }).click();
  test.skip(await silent(page), "no sound card");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^Low water, 0:0[1-9]/, { timeout: 15000 });
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForTimeout(1300);
  const kept = await heard(page).getAttribute("aria-valuetext");
  await page.waitForTimeout(700);
  await expect(heard(page)).toHaveAttribute("aria-valuetext", kept!);
});

test("a song in the list, then the keys, then back on the rest", async ({ page }) => {
  await open(page, "/preview/turntable");
  await page.getByRole("button", { name: /Lanterns/ }).click();
  test.skip(await silent(page), "no sound card");
  await expect(page.getByRole("status").filter({ hasText: "Playing Lanterns" })).toBeAttached({ timeout: 15000 });
  await heard(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^Lanterns, 0:(0[5-9]|1)/, { timeout: 15000 });
  await page.keyboard.press("Home");
  await expect(page.getByRole("status").filter({ hasText: "Playing Low water" })).toBeAttached({ timeout: 15000 });
  await page.keyboard.press("Escape");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", "On its rest");
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("the arm goes where it is put down", async ({ page }) => {
  await open(page, "/preview/turntable");
  const at = await page.locator(".moon-turntable-grip").evaluate((el: SVGPathElement) => {
    const m = el.getScreenCTM()!;
    const p = new DOMPoint(214, -6).matrixTransform(m);
    return { x: p.x, y: p.y };
  });
  const deck = (await page.locator(".moon-turntable-deck").boundingBox())!;
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  // over the second song, about two thirds of the way in
  await page.mouse.move(deck.x + deck.width * 0.53, deck.y + deck.height * 0.76, { steps: 10 });
  await expect(page.getByText(/^The long table {2}0:/)).toBeVisible();
  await page.mouse.up();
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^The long table, 0:/, { timeout: 15000 });
});

test("turned over while it plays, it plays the other side", async ({ page }) => {
  await open(page, "/preview/turntable");
  await page.getByRole("button", { name: /Lanterns/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Playing Lanterns" })).toBeAttached({ timeout: 15000 });
  await page.getByRole("button", { name: "Side B", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Playing Window seat" })).toBeAttached({ timeout: 15000 });
  await expect(page.getByRole("button", { name: /^B2/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Side A", exact: true })).toBeVisible();
});
