import { hearing, silent } from "./cards";
import { expect, open, test } from "./watch";

const heard = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Needle" });

/** The songs are made in the browser the moment one is asked for, and the needle waits for it. GitHub's machines have taken more than fifteen seconds over one. */
const SUNG = { timeout: process.env.CI ? 45_000 : 15_000 };
test.describe.configure({ timeout: process.env.CI ? 180_000 : 30_000 });

test.beforeEach(({ page }) => hearing(page));

test("Start puts the needle on the first song, and Stop keeps its place", async ({ page }) => {
  await open(page, "/preview/turntable");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", "On its rest");
  await page.getByRole("button", { name: "Start" }).click();
  test.skip(await silent(page), "no sound card");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^Low water, 0:0[1-9]/, SUNG);
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForTimeout(1300);
  // it slows down to a stop, and stays there
  let kept = "";
  // on a slow machine a second of music can take two: it has stopped when nothing has changed for three
  await expect.poll(async () => { const was = kept; kept = (await heard(page).getAttribute("aria-valuetext"))!; return kept === was; }, { intervals: [3000], timeout: 30_000 }).toBe(true);
  await page.waitForTimeout(700);
  await expect(heard(page)).toHaveAttribute("aria-valuetext", kept);
});

test("a song in the list, then the keys, then back on the rest", async ({ page }) => {
  await open(page, "/preview/turntable");
  await page.getByRole("button", { name: /Lanterns/ }).click();
  test.skip(await silent(page), "no sound card");
  await expect(page.getByRole("status").filter({ hasText: "Playing Lanterns" })).toBeAttached(SUNG);
  await heard(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^Lanterns, 0:(0[5-9]|1)/, SUNG);
  await page.keyboard.press("Home");
  await expect(page.getByRole("status").filter({ hasText: "Playing Low water" })).toBeAttached(SUNG);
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
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^The long table, 0:/, SUNG);
});

test("turned over while it plays, it plays the other side", async ({ page }) => {
  await open(page, "/preview/turntable");
  await page.getByRole("button", { name: /Lanterns/ }).click();
  test.skip(await silent(page), "no sound card");
  await expect(page.getByRole("status").filter({ hasText: "Playing Lanterns" })).toBeAttached(SUNG);
  await page.getByRole("button", { name: "Side B", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Playing Window seat" })).toBeAttached(SUNG);
  await expect(page.getByRole("button", { name: /^B2/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Side A", exact: true })).toBeVisible();
});
