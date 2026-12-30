import { expect, open, test } from "./watch";

const wheel = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: /A hare, running/ });

test("a drawing at a time, by button and by key", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // so nobody pushes it first
  await open(page, "/preview/loop-disc");
  await expect(wheel(page)).toHaveAttribute("aria-valuetext", "Drawing 1 of 12");
  await page.getByRole("button", { name: "One drawing on" }).click();
  await expect(wheel(page)).toHaveAttribute("aria-valuetext", "Drawing 2 of 12");
  await wheel(page).focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(wheel(page)).toHaveAttribute("aria-valuetext", "Drawing 12 of 12");
});

test("turned by itself, and by hand", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/loop-disc");
  await page.getByRole("button", { name: "Turn" }).click();
  await expect(wheel(page)).toHaveAttribute("aria-valuetext", "Turning");
  await page.getByRole("button", { name: "Stop" }).click();
  const b = (await wheel(page).boundingBox())!;
  const [x, y, r] = [b.x + b.width / 2, b.y + b.height / 2, b.width * 0.4];
  await page.mouse.move(x + r, y);
  await page.mouse.down();
  // a quarter of the way round, and held still before letting go
  for (let i = 1; i <= 15; i++) await page.mouse.move(x + r * Math.cos((i / 15) * (Math.PI / 2)), y + r * Math.sin((i / 15) * (Math.PI / 2)));
  await page.waitForTimeout(400);
  await page.mouse.up();
  await expect(wheel(page)).toHaveAttribute("aria-valuetext", /^Drawing \d+ of 12$/);
});
