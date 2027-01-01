import { expect, open, test } from "./watch";

const heard = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Needle" });

/**
 * GitHub's Linux machines have no sound device, and in some browsers there the clock a sound goes by stands still or
 * limps: the record turns, and nothing can be heard to pass. The turntable's own clock is asked, and only there, so that
 * anywhere else a turntable that doesn't play is a fault.
 */
const silent = async (page: import("@playwright/test").Page) => {
  if (process.platform !== "linux") return false;
  return page.evaluate(async () => {
    const own = (window as unknown as { sounds: AudioContext[] }).sounds.at(-1);
    if (!own) return true;
    const from = own.currentTime;
    await new Promise((r) => setTimeout(r, 1500));
    return own.currentTime - from < 1.2;
  });
};
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const sounds: AudioContext[] = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        sounds.push(this);
      }
    };
    Object.assign(window, { sounds });
  }),
);

test("Start puts the needle on the first song, and Stop keeps its place", async ({ page }) => {
  await open(page, "/preview/turntable");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", "On its rest");
  await page.getByRole("button", { name: "Start" }).click();
  test.skip(await silent(page), "no sound card");
  await expect(heard(page)).toHaveAttribute("aria-valuetext", /^Low water, 0:0[1-9]/, { timeout: 15000 });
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
  test.skip(await silent(page), "no sound card");
  await expect(page.getByRole("status").filter({ hasText: "Playing Lanterns" })).toBeAttached({ timeout: 15000 });
  await page.getByRole("button", { name: "Side B", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Playing Window seat" })).toBeAttached({ timeout: 15000 });
  await expect(page.getByRole("button", { name: /^B2/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Side A", exact: true })).toBeVisible();
});
