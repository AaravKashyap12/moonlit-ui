import { expect, open, test } from "./watch";

test("slid to the date, what happened to everybody stands up as a column", async ({ page }) => {
  await open(page, "/preview/cohort?state=studio");
  await expect(page.locator(".moon-cohort-words")).toHaveText(/^August was bad for everybody: 1[12] points fewer than usual, whenever they had joined\. Those who joined in May stay longer: [89] points more/);
  const jan = page.getByRole("gridcell", { name: /^Jan, after 7 months, in August: 25%/ });
  const apr = page.getByRole("gridcell", { name: /^Apr, after 4 months, in August: 34%/ });
  const x = async (cell: typeof jan) => (await cell.boundingBox())!.x;
  await page.waitForTimeout(2600); // it has shown, once, that the rows are loose
  expect((await x(jan)) - (await x(apr))).toBeGreaterThan(80);
  // take hold of a row and slide it
  const box = (await apr.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("radio", { name: "Month", exact: true })).toBeChecked();
  await expect.poll(async () => Math.abs((await x(jan)) - (await x(apr)))).toBeLessThan(1);
});

test("by keyboard, down the column that is drawn", async ({ page }) => {
  await open(page, "/preview/cohort?state=date");
  await page.getByRole("gridcell", { name: /^Jan, at the start/ }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator(":focus")).toHaveAccessibleName(/^Feb, after 2 months, in April/);
  await page.getByRole("radio", { name: "Month", exact: true }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Months since they joined" })).toBeChecked();
});
