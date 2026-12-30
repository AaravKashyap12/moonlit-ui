import { expect, open, sound, test } from "./look";

test("dragging the cross gives one picture the room, and the next four are made to match", async ({ page }) => {
  await open(page, "/preview/variations");
  const main = page.locator("main");
  const cross = main.getByRole("slider", { name: "How much of each" });
  await expect(cross).toHaveAttribute("aria-valuetext", "A little of all four");
  const field = (await main.locator(".moon-variations-field").boundingBox())!;
  const c = (await cross.boundingBox())!;
  await page.mouse.move(c.x + 19, c.y + 19);
  await page.mouse.down();
  await page.mouse.move(field.x + field.width * 0.8, field.y + field.height * 0.8, { steps: 10 });
  await page.mouse.up();
  await expect(cross).toHaveAttribute("aria-valuetext", "Almost all the first");
  const tiles = main.locator(".moon-variations-tile");
  expect((await tiles.nth(0).boundingBox())!.width).toBeGreaterThan(field.width * 0.76);
  await expect(tiles.nth(0)).toHaveAccessibleName(/Night/);
  await main.getByRole("button", { name: "Four more like this" }).click();
  await expect(main.getByText("Making four more")).toBeVisible();
  // the first is a night, so four that are almost all of it are nights too
  await expect(main.getByRole("button", { name: /Use this one: Night/ })).toHaveCount(4, { timeout: 5000 });
  await expect(cross).toHaveAttribute("aria-valuetext", "A little of all four");
  await tiles.nth(2).click();
  await expect(main.getByText(/^Using: Night/)).toBeVisible();
});

test("by keyboard, in both directions, and back to the middle", async ({ page }) => {
  await open(page, "/preview/variations?state=rtl");
  const cross = page.getByRole("slider");
  await cross.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await expect(cross).toHaveAttribute("aria-valuetext", "Almost all the first");
  await page.keyboard.press("Home");
  await expect(cross).toHaveAttribute("aria-valuetext", "قليل من كل واحدة");
});

sound("variations", ["four", "wide", "busy", "rtl"]);
