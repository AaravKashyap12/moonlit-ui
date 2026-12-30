import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("what is out of sight is named at the edge, and a press goes there", async ({ page }) => {
  await open(page, "/preview/canvas?state=lost");
  const sheet = page.locator("[data-slot=moon-canvas]");
  const area = (await sheet.boundingBox())!;
  const name = page.getByRole("button", { name: /^Cover/ });
  const b = (await name.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(area.x);
  expect(b.x + b.width).toBeLessThanOrEqual(area.x + area.width);
  await name.click();
  await expect(name).toHaveCount(0);
  await expect(page.getByText("Cover, third try")).toBeInViewport();
});

test("drag, keys and everything at once", async ({ page }) => {
  await open(page, "/preview/canvas");
  const sheet = page.locator("[data-slot=moon-canvas]");
  const area = (await sheet.boundingBox())!;
  const cover = page.getByRole("group", { name: "Cover", exact: true });
  const from = (await cover.boundingBox())!;
  await page.mouse.move(area.x + area.width / 2, area.y + area.height - 60);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width / 2 + 120, area.y + area.height - 60, { steps: 6 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  expect((await cover.boundingBox())!.x - from.x).toBeCloseTo(120, -1);
  await sheet.focus();
  await page.keyboard.press("0");
  await expect(page.locator(".moon-canvas-mark")).toHaveCount(0);
  await page.getByRole("button", { name: "Larger" }).click();
  await expect(page.getByRole("button", { name: /Make it full size/ })).not.toHaveText("20%");
});
