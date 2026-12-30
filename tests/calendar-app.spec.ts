import { expect, open, test } from "./watch";

test("a meeting is carried, and the day says what it saved", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 960 });
  await open(page, "/preview/calendar-app");
  const mei = page.getByRole("button", { name: /^Mei, one to one/ });
  await expect(mei).toHaveAccessibleName(/11:30 to 12:00, Monday 14 December, yours to move/);
  const b = (await mei.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + 10);
  await page.mouse.down();
  // up against the catch-up, which it can’t go through
  await page.mouse.move(b.x + 40, b.y - 72, { steps: 8 });
  await expect(page.getByText(/3 h 15, \+1 h 15/)).toBeVisible();
  await page.mouse.up();
  await expect(mei).toHaveAccessibleName(/10:15 to 10:45/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // the keys step over what is in the way
  await mei.focus();
  await page.keyboard.press("ArrowUp");
  await expect(mei).toHaveAccessibleName(/09:30 to 10:00/);
});

test("room is made, and put back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/calendar-app");
  await page.getByRole("button", { name: "Make room" }).click();
  await expect(page.getByRole("status").getByText(/8 moved/)).toBeVisible();
  await page.getByRole("button", { name: /^Thu 17/ }).click();
  await expect(page.getByRole("button", { name: /^Interview/ })).toHaveAccessibleName(/11:00 to 11:45, .*fixed/);
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(page.getByRole("button", { name: /^Priya, one to one/ })).toHaveAccessibleName(/13:00 to 13:30/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("something new is begun by pressing an empty place", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 960 });
  await open(page, "/preview/calendar-app?state=empty");
  const g = (await page.locator(".moon-week").boundingBox())!;
  await page.mouse.click(g.x + g.width * 0.5, g.y + g.height * 0.32);
  await page.getByRole("textbox", { name: "What it is" }).fill("Draw");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Draw 11:00 to 11:30, Wednesday 16 December/ })).toBeVisible();
});
