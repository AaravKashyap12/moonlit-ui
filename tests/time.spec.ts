import { expect, open, test } from "./watch";

test("takes a time the way it is said, and says how it stands in the day", async ({ page }) => {
  await open(page, "/preview/time?state=day");
  const figures = page.getByLabel(/typed any way/);
  const about = page.locator(".moon-time-about");
  await figures.fill("half ten");
  await expect(about).toHaveText("During Design review");
  await figures.press("Escape");
  await expect(figures).toHaveValue("09:40");
  await expect(about).toHaveText("Free until 10:30, Design review");
  await figures.fill("after lunch");
  await figures.press("Enter");
  await expect(figures).toHaveValue("13:15");
  await expect(about).toHaveText("Straight after Lunch, free until 15:00");
  await expect(page.locator(".moon-time-words")).toContainText("Quarter past one");
  // nonsense is said to be nonsense, and changes nothing
  await figures.fill("banana");
  await figures.press("Enter");
  await expect(figures).toHaveAttribute("aria-invalid", "true");
  await figures.press("Escape");
  await expect(figures).toHaveValue("13:15");
});

test("the tape is pulled by hand and by keys, and rests on a step", async ({ page }) => {
  await open(page, "/preview/time?state=day");
  const figures = page.getByLabel(/typed any way/);
  const box = (await page.locator(".moon-time-window").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + 60];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 74, y, { steps: 8 });
  await page.waitForTimeout(160); // held still, so it isn't thrown
  await page.mouse.move(x - 74.5, y);
  await page.mouse.up();
  await expect(figures).toHaveValue(/^10:4[05]$/);
  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(figures).toHaveValue("00:00");
  await page.keyboard.press("PageUp");
  await page.keyboard.press("ArrowRight");
  await expect(figures).toHaveValue("01:05");
  await expect(slider).toHaveAttribute("aria-valuetext", /^01:05, Free until 09:00, Standup/);
});

test("in a form it keeps to the hours allowed", async ({ page }) => {
  await open(page, "/preview/time?state=field");
  const form = page.locator('input[name="collect"]');
  await expect(form).toHaveValue("16:30");
  const figures = page.getByLabel(/typed any way/);
  await figures.fill("9pm");
  await figures.press("Enter");
  await expect(form).toHaveValue("18:00");
  await page.keyboard.press("Escape");
  await expect(page.locator(".moon-time")).toHaveCount(0);
  await expect(page.locator("#collect")).toBeFocused();
});
