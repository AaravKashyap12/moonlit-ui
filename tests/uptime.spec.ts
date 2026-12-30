import { expect, open, test } from "./watch";

test("a day opens into its hours in every service, and closes", async ({ page }) => {
  await open(page, "/preview/uptime?state=days");
  const figure = page.locator("[data-slot=moon-uptime]");
  const tall = (await figure.boundingBox())!.height;
  const red = page.locator(".moon-uptime-bad[data-kind=down]");
  await page.getByRole("button", { name: /8 Dec API down for 3 h 15 min/ }).click();
  await expect(page.getByText("API down 14:05 to 17:20")).toBeVisible();
  await expect(page.getByText("Payments slow 14:30 to 19:10")).toBeVisible();
  // the red closes down to a little over three of the 24 hours
  const width = (await page.locator(".moon-uptime-stage").boundingBox())!.width;
  await expect.poll(async () => Math.max(...(await red.evaluateAll((all) => all.map((r) => r.getBoundingClientRect().width)))) / width).toBeCloseTo((0.64 * 195) / 1440, 2);
  expect(Math.abs((await figure.boundingBox())!.height - tall)).toBeLessThan(2); // nothing under it moves
  await page.getByRole("button", { name: "Close the day" }).click();
  await expect(page.getByRole("button", { name: /API down for/ })).toBeVisible();
});

test("by keyboard: read the days, open one, go through its hours", async ({ page }) => {
  await open(page, "/preview/uptime?state=open");
  const bars = page.getByRole("slider", { name: /Uptime, 90 days/ });
  await bars.focus();
  await expect(bars).toHaveAttribute("aria-valuetext", /Tue,? 8 Dec: API down 3 h 15 min/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Close the day" })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(bars).toHaveAttribute("aria-valuetext", /9 Dec: all fine/);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Close the day" })).toBeVisible();
  for (let i = 0; i < 58; i++) await page.keyboard.press("ArrowRight");
  await expect(bars).toHaveAttribute("aria-valuetext", /14:15: API down 14:05 to 17:20/);
});
