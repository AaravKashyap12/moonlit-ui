import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const tab = (page: Page, name: RegExp) => page.getByRole("navigation", { name: "Main" }).getByRole("button", { name });
const title = (page: Page, name: string) => expect(page.getByRole("heading", { name, exact: true })).toBeVisible();

test("hold, slide to a page and let go", async ({ page }) => {
  await open(page, "/preview/bottom-bar");
  await title(page, "The ferry");
  const walks = tab(page, /^Walks/);
  await expect(walks).toHaveAccessibleName("Walks, 3 pages in, at The ferry");
  const b = (await walks.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 20);
  await page.mouse.down();
  const way = page.getByRole("menu", { name: "The way back in Walks" });
  await expect(way.getByRole("menuitem")).toHaveCount(4);
  await page.waitForTimeout(400);
  const to = (await way.getByRole("menuitem", { name: "Coast path" }).boundingBox())!;
  await page.mouse.move(to.x + 40, to.y + 20, { steps: 6 });
  // it is shown before the finger lifts
  await title(page, "Coast path");
  await page.mouse.up();
  await expect(way).toHaveCount(0);
  await expect(walks).toHaveAccessibleName("Walks, 1 page in, at Coast path");
  await title(page, "Coast path");
});

test("a press changes tab, and each keeps its place", async ({ page }) => {
  await open(page, "/preview/bottom-bar");
  await tab(page, /^Letters/).click();
  await title(page, "Priya");
  await expect(tab(page, /^Letters/)).toHaveAttribute("aria-current", "page");
  await tab(page, /^Letters/).click();
  await title(page, "Letters");
  await tab(page, /^Walks/).click();
  await title(page, "The ferry");
  await page.getByRole("button", { name: "Back to Day two" }).click();
  await title(page, "Day two");
  await expect(tab(page, /^Walks, 2 pages in/)).toBeVisible();
});

test("by keyboard, and Escape stays where you are", async ({ page }) => {
  await open(page, "/preview/bottom-bar");
  const walks = tab(page, /^Walks/);
  await walks.focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Day two" })).toBeFocused();
  await title(page, "Day two");
  await page.keyboard.press("Escape");
  await title(page, "The ferry");
  await expect(walks).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Day two" })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await title(page, "Walks");
  await expect(walks).toBeFocused();
  await expect(walks).toHaveAccessibleName("Walks");
});
