import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("the edge counts what is past it, and goes to what is late", async ({ page }) => {
  await open(page, "/preview/scroll-area");
  const down = page.locator('.moon-scroll-edge[data-side="down"]');
  await expect(down).toHaveText(/^26 more\s*2 asking\s*3 late$/);
  await expect(page.locator('.moon-scroll-edge[data-side="up"]')).toBeHidden();
  await down.click();
  // the first that wants anybody is the one that asks
  await expect(page.getByRole("button", { name: "Asks, answer" }).first()).toBeInViewport();
  await expect(page.locator('.moon-scroll-edge[data-side="up"]')).toContainText("more");
  // done: it is not counted any more
  await page.getByRole("button", { name: "Asks, answer" }).first().click();
  await expect(down).toContainText("1 asking");
  await expect(down).toContainText("late");
});

test("at the end there is no edge, and if it all fits there never was one", async ({ page }) => {
  await open(page, "/preview/scroll-area");
  await page.getByRole("region", { name: "Orders" }).evaluate((el) => el.scrollTo(0, 99999));
  await expect(page.locator('.moon-scroll-edge[data-side="down"]')).toBeHidden();
  await expect(page.locator('.moon-scroll-edge[data-side="up"]')).toContainText(/^26 more/);
  await page.goto("/preview/scroll-area?state=short");
  await expect(page.getByText("Kofi Mensah")).toBeVisible();
  await expect(page.locator(".moon-scroll-edge[data-shown]")).toHaveCount(0);
});
