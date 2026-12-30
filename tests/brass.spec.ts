import { expect, open, test } from "./watch";

test("each says how often it has been pressed, and yours counts", async ({ page }) => {
  await open(page, "/preview/brass");
  await expect(page.getByRole("group", { name: "Which floor?" })).toBeVisible();
  const books = page.getByRole("button", { name: /^Books/ });
  await expect(books).toHaveAccessibleName("Books pressed 5,210 times");
  await books.click();
  await books.press("Enter");
  await expect(books).toHaveAccessibleName("Books pressed 5,212 times");
});

test("the favourite is brighter than the one nobody wants", async ({ page }) => {
  await open(page, "/preview/brass");
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "no graphics card");
  // how yellow the middle of a button is, away from its figure
  const yellow = (name: RegExp) => page.getByRole("button", { name }).evaluate((el) => {
    const pad = el.querySelector("[data-moon-pad]")!.getBoundingClientRect();
    const c = document.querySelector<HTMLCanvasElement>(".moon-brass canvas")!;
    const o = c.getBoundingClientRect();
    const k = c.width / o.width;
    const d = c.getContext("2d")!.getImageData((pad.left - o.left + 8) * k, (pad.top - o.top + pad.height / 2 - 6) * k, 6 * k, 12 * k).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) n += d[i] - d[i + 2];
    return n / (d.length / 4);
  });
  await page.waitForTimeout(400);
  expect(await yellow(/^Café/)).toBeGreaterThan((await yellow(/^Carpets/)) + 12);
});
