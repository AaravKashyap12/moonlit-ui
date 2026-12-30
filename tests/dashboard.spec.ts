import { expect, open, test } from "./watch";

test("pointing at a day takes the whole page back to it, and pressing keeps it there", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, "/preview/dashboard");
  const title = page.getByRole("heading", { level: 2 });
  await expect(title).toHaveText("Thursday 17 December");
  const plot = page.getByRole("slider", { name: /Takings a day/ });
  const box = (await plot.boundingBox())!;
  const day = (i: number) => page.mouse.move(box.x + (box.width * i) / 29, box.y + 120, { steps: 4 });
  await day(9);
  await expect(title).toHaveText("Friday 27 November");
  await expect(page.getByRole("table", { name: "What sold" }).locator("tbody tr").first()).toContainText("Beeswax candle");
  await page.mouse.move(box.x + 100, box.y + box.height + 260);
  await expect(title).toHaveText("Thursday 17 December");
  await day(9);
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.move(box.x + 100, box.y + box.height + 260);
  await expect(title).toHaveText("Friday 27 November");
  await page.getByRole("button", { name: "Back to today" }).click();
  await expect(title).toHaveText("Thursday 17 December");
});

test("works from the keyboard and from the notes", async ({ page }) => {
  await open(page, "/preview/dashboard");
  const title = page.getByRole("heading", { level: 2 });
  await page.getByRole("slider", { name: /Takings a day/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(title).toHaveText("Monday 14 December");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(title).toHaveText("Monday 14 December");
  await page.getByRole("button", { name: /The shop was down/ }).last().click();
  await expect(title).toHaveText("Thursday 3 December");
  await page.getByRole("button", { name: "Show returns on the chart" }).click();
  await expect(page.getByRole("figure", { name: "Returns a day" })).toBeVisible();
});
