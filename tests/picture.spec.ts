import { expect, open, test } from "./watch";

test("it waits as dots, then becomes the photograph, and nothing moves", async ({ page }) => {
  await open(page, "/preview/picture");
  const pic = page.locator("[data-slot=moon-picture]");
  await expect(pic).toHaveAttribute("data-look", "waiting");
  const before = await pic.boundingBox();
  // the dots are drawn by the graphics card; without one the picture fades in by itself
  if (await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))) {
    // the dots are in the picture's colours: some of them are yellow
    const yellow = await pic.locator("canvas").evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] > 150 && d[i + 2] < 110) n++;
      return n / (d.length / 4);
    });
    expect(yellow).toBeGreaterThan(0.03);
  }
  await expect(pic).toHaveAttribute("data-look", "here", { timeout: 10000 });
  await expect(page.getByRole("img", { name: /Four lemons/ })).toBeVisible();
  await expect(pic.locator("canvas")).toHaveCount(0);
  expect(await pic.boundingBox()).toEqual(before);
});

test("several, one after another", async ({ page }) => {
  await open(page, "/preview/picture?state=wall");
  await expect(page.locator("[data-slot=moon-picture][data-look=here]")).toHaveCount(4, { timeout: 15000 });
});

test("one that can't be loaded says so", async ({ page }) => {
  await page.goto("/preview/picture?state=failed");
  await expect(page.getByText("The picture didn't load")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});
