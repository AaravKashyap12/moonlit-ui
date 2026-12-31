import { expect, open, test } from "./watch";

test("a press measures every bar from that one, and Clear puts the line back", async ({ page }) => {
  await open(page, "/preview/bar-chart?state=one");
  const plot = page.getByRole("slider", { name: /Weekly takings/ });
  const box = (await plot.boundingBox())!;
  await page.waitForTimeout(1200);
  await page.mouse.click(box.x + box.width * (5.5 / 12), box.y + box.height * 0.8); // the sixth week, £16,480
  await expect(page.getByText("6 of 12 above")).toBeVisible();
  const line = page.getByRole("slider", { name: "Measure from" });
  await expect(line).toHaveAttribute("aria-valuenow", "16480");
  await expect(line).toHaveAttribute("aria-valuetext", /level with Week of 16 Nov/);
  await expect(page.locator("svg text", { hasText: "+£4.6k" })).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(line).toHaveAttribute("aria-valuenow", "0");
});

test("by keyboard: read, measure from a bar, move the line, and put it back", async ({ page }) => {
  await open(page, "/preview/bar-chart?state=one");
  const plot = page.getByRole("slider", { name: /Weekly takings/ });
  await plot.focus();
  await page.keyboard.press("Home");
  await expect(plot).toHaveAttribute("aria-valuetext", /12 Oct.*£12,400/);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const line = page.getByRole("slider", { name: "Measure from" });
  await expect(line).toHaveAttribute("aria-valuenow", "14150");
  await expect(plot).toHaveAttribute("aria-valuetext", /£14,150, ±£0/);
  await line.focus();
  await page.keyboard.press("PageUp");
  await expect(line).toHaveAttribute("aria-valuenow", "15900");
  await page.keyboard.press("Escape");
  await expect(line).toHaveAttribute("aria-valuenow", "0");
});

test("the baseline can be pulled off the floor", async ({ page }) => {
  await open(page, "/preview/bar-chart?state=below");
  await page.waitForTimeout(1200);
  const line = page.getByRole("slider", { name: "Measure from" });
  const at = (await line.boundingBox())!;
  const x = at.x + 3, y = at.y + at.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 30, { steps: 6 });
  await page.mouse.up();
  expect(Number(await line.getAttribute("aria-valuenow"))).toBeGreaterThan(100);
  await expect(page.getByText(/of 12 above/)).toBeVisible();
});

test("below zero, every minus is a minus, not a hyphen", async ({ page }) => {
  await open(page, "/preview/bar-chart?state=below");
  const plot = page.getByRole("slider", { name: /Net new members/ });
  await plot.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(plot).toHaveAttribute("aria-valuetext", "May 2026: −340");
  await page.keyboard.press("Enter");
  await expect(page.locator(".moon-bar-chart-knob")).toHaveText("−340");
  await expect(page.locator(".moon-plot-tick").first()).toHaveText("−500");
});
