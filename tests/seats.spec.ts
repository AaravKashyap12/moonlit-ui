import { expect, open, test } from "./watch";

const chosen = (page: import("@playwright/test").Page) => page.locator('.moon-seats-seat[aria-pressed="true"]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.seat));

test("finds seats side by side, and says what they come to", async ({ page }) => {
  await open(page, "/preview/seats?state=theatre");
  await page.locator('[data-seat="F14"]').click();
  await expect.poll(() => chosen(page)).toEqual(["F13", "F14"]);
  await expect(page.locator(".moon-seats-total")).toHaveText("F13, F14£116");
  // one more: still together, and still on that side of the aisle
  await page.getByRole("button", { name: "One more" }).click();
  await expect.poll(() => chosen(page)).toEqual(["F13", "F14", "F15"]);
  await page.locator('[data-seat="F14"]').click();
  await expect.poll(() => chosen(page)).toEqual([]);
});

test("won't seat people apart", async ({ page }) => {
  await open(page, "/preview/seats?state=theatre");
  const more = page.getByRole("button", { name: "One more" });
  for (let i = 0; i < 3; i++) await more.click();
  await page.locator('[data-seat="D7"]').click();
  await expect.poll(() => chosen(page)).toEqual([]);
  // it names no row, because there is none, and says how many there still are
  await expect(page.locator(".moon-seats-about")).toHaveText("No 5 together are left4 together at most");
  await page.getByRole("button", { name: "Find 4 together" }).click();
  await expect(page.getByRole("button", { name: "Best left" })).toBeVisible();
  // in a row with no room for them it is that row that is named
  await page.locator('[data-seat="B2"]').hover();
  await expect(page.locator(".moon-seats-about")).toHaveText("Row BNo 4 together here");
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
  await expect.poll(() => chosen(page)).toEqual(["F15", "F16"]);
  // it is really drawn: the picture is not one flat colour
  // the view is still coming up on a slow machine: look until it is there
  const tones = () =>
    page.locator("canvas").evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      const set = new Set<number>();
      for (let i = 0; i < d.length; i += 4004) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      return set.size;
    });
  await expect.poll(tones).toBeGreaterThan(40);
});

test("hangs the owner's own picture, and writes prices their way", async ({ page }) => {
  await open(page, "/preview/seats?state=yours");
  await expect(page.locator(".moon-seats-total")).toContainText(/116\s€/);
  // the middle of the set is grey engraving now, where ours is blue
  await expect
    .poll(() =>
      page.locator("canvas").evaluate((el) => {
        const c = el as HTMLCanvasElement;
        const d = c.getContext("2d")!.getImageData(Math.round(c.width * 0.42), Math.round(c.height * 0.2), 60, 40).data;
        let blue = 0;
        for (let i = 0; i < d.length; i += 4) blue += d[i + 2] - d[i];
        return blue / (d.length / 4);
      }),
    )
    .toBeLessThan(12);
});
