import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

/** The light at a place on the wall, as red, green and blue. */
const light = (page: Page, x: number, y: number) =>
  page.locator(".moon-swatches-room canvas").evaluate((c: HTMLCanvasElement, [x, y]) => [...c.getContext("2d")!.getImageData(Math.round(c.width * x), Math.round(c.height * y), 1, 1).data].slice(0, 3), [x, y]);

test("the lamp comes on at night, and there is little blue in it", async ({ page }) => {
  await open(page, "/preview/swatches?state=day");
  const by = await light(page, 0.75, 0.2);
  expect(by[2]).toBeGreaterThan(by[0] * 0.92); // daylight is even
  await page.getByRole("slider", { name: "Time of day" }).fill("22");
  await expect(page.getByRole("img", { name: "Dry Sage on a wall at 22:00, by lamplight" })).toBeVisible();
  await expect.poll(async () => { const [r, , b] = await light(page, 0.75, 0.2); return b < r * 0.85; }).toBe(true);
  // far from the lamp it is dark
  await expect.poll(async () => (await light(page, 0.05, 0.5))[0]).toBeLessThan(by[0] * 0.75);
});

test("resting on a chip tries it, and pressing keeps it", async ({ page }) => {
  await open(page, "/preview/swatches?state=day");
  const chip = page.getByRole("radio", { name: "Harbour" });
  await chip.hover();
  await expect(page.getByRole("status")).toContainText("Harbour");
  await expect(page.getByRole("radio", { name: "Dry Sage" })).toBeChecked();
  await page.mouse.move(2, 2);
  await expect(page.getByRole("status")).toContainText("Dry Sage");
  await chip.check();
  await page.mouse.move(2, 2);
  await expect(page.getByRole("status")).toContainText("Harbour");
  // one that can't be had says why, and isn't taken
  await expect(page.getByRole("radio", { name: "Night Ferry, Sold out until 20 January" })).toBeDisabled();
});
