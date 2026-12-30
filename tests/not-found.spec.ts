import { expect, open, test } from "./watch";

test("it says how far the address was right, and what is nearest", async ({ page }) => {
  await open(page, "/preview/not-found");
  await expect(page.getByText("/guides/exports is here, but there is no cvs at the end of it.")).toBeVisible();
  await expect(page.getByRole("link", { name: "/exports", exact: true })).toHaveAttribute("href", "/guides/exports");
  const first = page.getByRole("listitem").filter({ hasText: "Perhaps this one" });
  await expect(first.getByRole("link")).toHaveAttribute("href", "/guides/exports/csv");
  await page.getByRole("searchbox", { name: "Look for a page" }).fill("quiet");
  await expect(page.getByRole("link", { name: /Quiet hours/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "Look for a page" }).fill("zebra");
  await expect(page.getByText("Nothing here is called “zebra”.")).toBeVisible();
});

test("wrong from the start, on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/not-found?state=start");
  await expect(page.getByText("There is nothing here called prcing.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Perhaps this one" }).getByRole("link")).toHaveAttribute("href", "/pricing");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
