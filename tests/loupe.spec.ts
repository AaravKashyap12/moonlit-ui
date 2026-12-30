import { expect, open, test } from "./watch";

const glass = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Loupe" });

test("it goes where the picture is pressed, and stays there", async ({ page }) => {
  await open(page, "/preview/loupe");
  await expect(glass(page)).toHaveAttribute("aria-valuetext", "45% across, 51% down, 3 times");
  const v = (await page.locator(".moon-loupe-view").boundingBox())!;
  await page.mouse.click(v.x + v.width * 0.9, v.y + v.height * 0.3);
  await expect(glass(page)).toHaveAttribute("aria-valuetext", "90% across, 30% down, 3 times");
  const box = (await glass(page).boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - (v.x + v.width * 0.9))).toBeLessThan(1.5);
});

test("dragging the glass moves it one to one", async ({ page }) => {
  await open(page, "/preview/loupe");
  const a = (await glass(page).boundingBox())!;
  await page.mouse.move(a.x + 30, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + 110, a.y + a.height / 2 + 40, { steps: 8 });
  const b = (await glass(page).boundingBox())!;
  expect(Math.abs(b.x - a.x - 80)).toBeLessThan(1);
  expect(Math.abs(b.y - a.y - 40)).toBeLessThan(1);
  await page.waitForTimeout(120);
  await page.mouse.up();
});

test("the keys, and a ruler with round numbers", async ({ page }) => {
  await open(page, "/preview/loupe");
  await glass(page).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await expect(glass(page)).toHaveAttribute("aria-valuetext", /^35% across/);
  await expect(page.locator(".moon-loupe-ruler text").last()).toHaveText(/^\d+ mm$/);
  await page.getByRole("button", { name: "Larger" }).click();
  await expect(page.getByText("4.1×")).toBeVisible();
  await page.keyboard.press("Tab");
});
