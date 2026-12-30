import { expect, test } from "./watch";

test("it says how long there is, and how much of the picture is cut", async ({ page }) => {
  await page.goto("/preview/countdown");
  await expect(page.getByRole("timer")).toHaveText(/^11days08h\d\dmin\d\ds$/);
  await expect(page.getByRole("img", { name: "A picture being engraved. 52 of 84 lines are cut" })).toBeVisible();
  const first = await page.getByRole("timer").textContent();
  await page.waitForTimeout(1200);
  expect(await page.getByRole("timer").textContent()).not.toBe(first);
});

test("when it comes the picture is there in colour, and it says so once", async ({ page }) => {
  await page.goto("/preview/countdown?state=last");
  await expect(page.getByRole("status")).toHaveText("Up she goes.", { timeout: 24000 });
  await expect(page.getByRole("img", { name: /hot-air balloon/ })).toBeVisible();
  const red = () => page.locator(".moon-countdown-view canvas").evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 90) n++;
    return n / (d.length / 4);
  });
  await expect.poll(red).toBeGreaterThan(0.01);
});
