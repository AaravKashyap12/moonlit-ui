import { expect, open, test } from "./watch";

const chosen = (page: import("@playwright/test").Page) => page.locator('.moon-seats-seat[aria-pressed="true"]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.seat));

test("finds seats side by side, and says what they come to", async ({ page }) => {
  await open(page, "/preview/seats?state=theatre");
  await page.locator('[data-seat="F14"]').click();
  expect(await chosen(page)).toEqual(["F13", "F14"]);
  await expect(page.locator(".moon-seats-total")).toHaveText("F13, F14£116");
  // one more: still together, and still on that side of the aisle
  await page.getByRole("button", { name: "One more" }).click();
  expect(await chosen(page)).toEqual(["F13", "F14", "F15"]);
  await page.locator('[data-seat="F14"]').click();
  expect(await chosen(page)).toEqual([]);
});

test("won't seat people apart", async ({ page }) => {
  await open(page, "/preview/seats?state=theatre");
  const more = page.getByRole("button", { name: "One more" });
  for (let i = 0; i < 3; i++) await more.click();
  await page.locator('[data-seat="D7"]').click();
  expect(await chosen(page)).toEqual([]);
  await expect(page.locator(".moon-seats-about")).toContainText("No 5 together here");
});

test("walks the house by keyboard, and the view goes with it", async ({ page }) => {
  await open(page, "/preview/seats?state=theatre");
  await page.locator('.moon-seats-seat[tabindex="0"]').focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  const view = page.getByRole("img");
  await expect(view).toHaveAttribute("aria-label", /The stage from row F/);
  await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Row F, seat 1, taken");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  expect(await chosen(page)).toEqual(["F15", "F16"]);
  // it is really drawn: the picture is not one flat colour
  const tones = await page.locator("canvas").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    const set = new Set<number>();
    for (let i = 0; i < d.length; i += 4004) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return set.size;
  });
  expect(tones).toBeGreaterThan(40);
});
