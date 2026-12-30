import { expect, open, test } from "./watch";

test.use({ timezoneId: "Asia/Kolkata" });

test("it knows whether anyone is there, and finds an hour for both", async ({ page }) => {
  await open(page, "/preview/footer?state=night");
  await expect(page.getByText("It’s 23:48 in Lisbon.")).toBeVisible();
  await expect(page.getByText("We’ll answer tomorrow at 09:00.")).toBeVisible();
  const sky = page.getByRole("slider", { name: "The hour in Lisbon" });
  await expect(sky).toHaveAttribute("aria-valuetext", "23:48 in Lisbon, 05:18 where you are");
  await sky.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 4; i++) await page.keyboard.press("PageUp");
  await expect(page.getByText("At 12:00 in Lisbon")).toBeVisible();
  await expect(page.getByText("it’s 17:30 where you are.")).toBeVisible();
  await expect(page.getByText("We’d be at our desks.")).toBeVisible();
  await page.getByRole("button", { name: "Back to now" }).click();
  await expect(page.getByText("It’s 23:48 in Lisbon.")).toBeVisible();
});

test("the sky is moved by hand, on a phone too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/footer?state=day");
  await expect(page.getByText("We’re at work.")).toBeVisible();
  const tag = page.getByText("Lisbon 14:10");
  await tag.scrollIntoViewIfNeeded();
  const box = (await tag.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByText(/^At \d\d:\d\d in Lisbon/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
