import { expect, open, test } from "./watch";

const order = (page: import("@playwright/test").Page) => page.locator(".moon-trend-name").allTextContents();

test("another day puts somebody else on top, and it says so", async ({ page }) => {
  await open(page, "/preview/trend-table?state=shop");
  const words = page.locator(".moon-trend-words");
  await expect(words).toHaveText(/^Since 14 Sept?, Calendars is up most\. Count from .+, and it's .+\.$/);
  expect((await order(page))[0]).toBe("Calendars");
  const day = page.getByRole("slider", { name: "Count from" });
  const box = (await day.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.6, box.y + 3);
  await page.mouse.down();
  await page.mouse.move(box.x + 6, box.y + 3, { steps: 8 });
  await page.mouse.up();
  await expect(words).toHaveText(/^Since 30 Mar, Posters is up most/);
  expect(await order(page)).toEqual(["Posters", expect.any(String), expect.any(String), expect.any(String), expect.any(String), "Calendars"]);
  // the line stands on the day, over the strip
  const line = (await page.locator(".moon-trend-since").boundingBox())!;
  expect(Math.abs(line.x - (box.x + 4))).toBeLessThan(3);
});

test("by keyboard, and in another order", async ({ page }) => {
  await open(page, "/preview/trend-table?state=shop");
  const day = page.getByRole("slider", { name: "Count from" });
  await day.focus();
  const was = await day.getAttribute("aria-valuetext");
  await page.keyboard.press("PageDown");
  expect(await day.getAttribute("aria-valuetext")).not.toBe(was);
  await page.getByRole("button", { name: "Product" }).click();
  await expect(page.getByRole("columnheader", { name: "Product" })).toHaveAttribute("aria-sort", "ascending");
  expect(await order(page)).toEqual(["Calendars", "Notebooks", "Postcards", "Posters", "Stickers", "Tote bags"]);
});
