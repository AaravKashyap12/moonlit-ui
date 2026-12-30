import { expect, open, test } from "./watch";

/** Whether there is a graphics card to draw with. Without one these are plain, on purpose. */
const card = (page: import("@playwright/test").Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));

test("each clock says its own time, in figures and out loud", async ({ page }) => {
  await page.goto("/preview/clock?state=june");
  // ten past five in Greenwich, on 20 June 2027
  await expect(page.getByRole("img", { name: "Lisbon, 18:10" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Osaka, 0?2:10$/ })).toBeVisible();
  await expect(page.locator("time").first()).toHaveAttribute("datetime", "13:10");
  // without a graphics card there are two plain hands
  if (!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2")))) return void (await expect(page.locator(".moon-clock-face svg")).toHaveCount(4));
  if (!(await card(page))) return;
  // the face by day and the face by night are not the same colour
  const blue = (i: number) => page.locator(".moon-clock-face canvas").nth(i).evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(c.width * 0.3, c.height * 0.24, 1, 1).data[2] + c.getContext("2d")!.getImageData(c.width * 0.3, c.height * 0.26, 1, 1).data[2]);
  await expect.poll(async () => (await blue(0)) - (await blue(3))).toBeGreaterThan(120);
});

test("the present keeps up", async ({ page }) => {
  await page.goto("/preview/clock?state=one");
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "no graphics card");
  const shot = () => page.locator(".moon-clock-face canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL().length + c.toDataURL().slice(-400));
  await expect(page.getByRole("img", { name: /^Lisbon, \d+:\d\d$/ })).toBeVisible();
  if (!(await card(page))) return;
  const first = await shot();
  await page.waitForTimeout(1400);
  expect(await shot()).not.toBe(first);
});
