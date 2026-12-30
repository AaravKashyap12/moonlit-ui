import { expect, open, test } from "./watch";

test("looking shows a view and chooses nothing; letting go chooses", async ({ page }) => {
  await open(page, "/preview/segmented?state=views");
  const week = page.getByText("Week", { exact: true }).first();
  const day = page.getByRole("radio", { name: "Day", exact: true });
  await week.hover();
  await expect(page.getByRole("img", { name: /^Visitors by week\./ })).toBeVisible();
  await expect(day).toBeChecked();
  await page.mouse.move(2, 2);
  await expect(page.getByRole("img", { name: /^Visitors by day\./ })).toBeVisible();
  // held, slid along, and let go on another
  const from = (await page.getByText("Day", { exact: true }).first().boundingBox())!;
  const to = (await page.getByText("Weekday", { exact: true }).first().boundingBox())!;
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x + 10, to.y + 5, { steps: 5 });
  await expect(page.getByRole("img", { name: /^Visitors by weekday\./ })).toBeVisible();
  await expect(day).toBeChecked();
  await page.mouse.up();
  await expect(page.getByRole("radio", { name: "Weekday" })).toBeChecked();
});

test("sliding off leaves it as it was", async ({ page }) => {
  await open(page, "/preview/segmented?state=price");
  const yearly = (await page.getByText("Yearly", { exact: true }).first().boundingBox())!;
  await page.mouse.move(yearly.x + 5, yearly.y + 5);
  await page.mouse.down();
  await expect(page.getByText("£120 today, £24 less in a year")).toBeVisible();
  await page.mouse.move(yearly.x + 5, yearly.y + 160, { steps: 4 });
  await expect(page.getByText("£144 in a year")).toBeVisible();
  await page.mouse.up();
  await expect(page.getByRole("radio", { name: "Monthly" })).toBeChecked();
});

test("arrow keys choose, Escape goes back, and the one that is off is passed over", async ({ page }) => {
  await open(page, "/preview/segmented?state=views");
  await page.getByRole("radio", { name: "Day", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Weekday" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("radio", { name: "Day", exact: true })).toBeChecked();
  await open(page, "/preview/segmented?state=icons");
  await page.getByText("Map", { exact: true }).first().click({ force: true });
  await expect(page.getByRole("radio", { name: "List" })).toBeChecked();
});

test("it looks once by itself, and goes back", async ({ page }) => {
  await page.clock.install();
  await open(page, "/preview/segmented?state=views");
  await page.clock.runFor(1200);
  await expect(page.getByRole("img", { name: /^Visitors by week\./ })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Day", exact: true })).toBeChecked();
  await page.clock.runFor(1700);
  await expect(page.getByRole("img", { name: /^Visitors by day\./ })).toBeVisible();
});
