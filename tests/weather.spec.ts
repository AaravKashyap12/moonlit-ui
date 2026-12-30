import { expect, open, test } from "./watch";

const hour = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Hour" });

test("the hours by keyboard, each read out in full", async ({ page }) => {
  await open(page, "/preview/weather");
  await expect(hour(page)).toHaveAttribute("aria-valuetext", "13:00: 9°, clear, wind 12 kilometres an hour");
  await expect(page.getByText("Rain from 22:00.")).toBeVisible();
  await hour(page).focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
  await expect(hour(page)).toHaveAttribute("aria-valuetext", "23:00: 2°, rain, 3.6 millimetres, wind 44 kilometres an hour");
  await expect(page.getByText("Dry by 04:00.")).toBeVisible();
  await page.keyboard.press("End");
  await expect(hour(page)).toHaveAttribute("aria-valuetext", /^12:00: 6°/);
});

test("dragging across the picture moves the day", async ({ page }) => {
  await open(page, "/preview/weather");
  const box = (await page.locator(".moon-weather-view").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.up();
  await expect(hour(page)).toHaveAttribute("aria-valuenow", "7");
  // and the picture is drawn, not blank: the sky is not one colour. Where there is no graphics card it is a plain sky, on purpose
  if (!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl")))) return;
  const shades = await page.locator(".moon-weather-view").screenshot();
  expect(shades.length).toBeGreaterThan(20000);
});
