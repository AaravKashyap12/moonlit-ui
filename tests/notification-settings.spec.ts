import { expect, open, test } from "./watch";

test("choices change what last week would have been, and can be put back", async ({ page }) => {
  await open(page, "/preview/notification-settings");
  const said = page.getByRole("status");
  await expect(said).toHaveAccessibleName("274 would have reached you last week, instead of 274");
  await page.getByRole("radiogroup", { name: "Builds and checks" }).getByRole("radio", { name: "Never" }).click();
  await expect(said).toHaveAccessibleName("180 would have reached you last week, instead of 274");
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(said).toHaveAccessibleName(/^274/);
  await page.getByRole("button", { name: "Make it quieter" }).click();
  await expect(page.getByRole("radiogroup", { name: "Replies" }).getByRole("radio", { name: "Daily" })).toBeChecked();
});

test("the quiet hours move by hand and by key", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/notification-settings");
  await page.getByRole("switch", { name: /Quiet hours/ }).click();
  const until = page.getByRole("slider", { name: "Quiet until" });
  await until.focus();
  await page.keyboard.press("ArrowRight");
  await expect(until).toHaveAttribute("aria-valuetext", "08:30");
  const tag = page.getByText("22:00", { exact: true });
  const box = (await tag.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("slider", { name: "Quiet from" })).not.toHaveAttribute("aria-valuetext", "22:00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
