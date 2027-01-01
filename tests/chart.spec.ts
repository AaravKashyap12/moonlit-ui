import { expect, open, test } from "./watch";

test("line chart: a dot rests on the latest day, whole, and gives way to the one being read", async ({ page }) => {
  await open(page, "/preview/chart?state=compare");
  const plot = page.locator("[data-slot=moon-line-chart-plot]");
  const latest = page.locator(".moon-line-chart-latest");
  await expect(latest).toBeVisible();
  const box = (await plot.boundingBox())!;
  const at = (await latest.boundingBox())!;
  expect(Math.abs(at.x + at.width / 2 - (box.x + box.width)), "it sits on the last day").toBeLessThan(1.5);
  // the last day can be pointed at, and its dot is not cut in half at the edge of the plot
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
  await expect(latest).toHaveCSS("opacity", "0");
  const dot = page.locator(".moon-line-chart-dot[data-lead]");
  await expect(dot).toHaveCSS("opacity", "1");
  const cut = await dot.evaluate((el) => el.getBoundingClientRect().right - el.parentElement!.getBoundingClientRect().right);
  expect(cut).toBeLessThan(-2);
});

test("line chart: a day that is missing is a way across, never a fall to nothing", async ({ page }) => {
  await open(page, "/preview/chart?state=compare");
  await expect(page.locator(".moon-line-chart-across")).toHaveCount(1);
  const plot = page.locator("[data-slot=moon-line-chart-plot]");
  await plot.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
  await expect(plot).toHaveAttribute("aria-valuetext", /26 Oct.*no data/);
});

test("line chart: on a narrow phone both figures can be read, on every day", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/chart?state=compare");
  const plot = page.locator("[data-slot=moon-line-chart-plot]");
  await plot.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 16; i++) {
    const room = await page.locator(".moon-line-chart-lane").evaluate((el) => {
      const lane = el.getBoundingClientRect();
      return [...el.querySelectorAll(".moon-line-chart-label-series")].every((s) => s.getBoundingClientRect().right <= lane.right + 0.5 && s.getBoundingClientRect().left >= lane.left - 0.5);
    });
    expect(room, `day ${i + 1}`).toBe(true);
    await page.keyboard.press("ArrowRight");
  }
});
