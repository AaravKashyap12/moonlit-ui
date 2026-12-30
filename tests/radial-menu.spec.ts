import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const middle = async (page: Page) => {
  const b = (await page.locator("[data-slot=moon-radial]").boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const strokes = (page: Page) => page.locator("svg[role=img] path");
const ring = (page: Page) => page.getByRole("menu", { name: "Drawing tools" });

test("a flick to the left undoes, and the ring never opens", async ({ page }) => {
  await open(page, "/preview/radial-menu");
  const all = await strokes(page).count();
  const { x, y } = await middle(page);
  await page.mouse.move(x, y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(x - 90, y + 6, { steps: 3 });
  await page.mouse.up({ button: "right" });
  await expect(strokes(page)).toHaveCount(all - 1);
  await expect(ring(page)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Undo" })).toBeAttached();
});

test("hold and the ring opens; move towards one and let go", async ({ page }) => {
  await open(page, "/preview/radial-menu");
  const { x, y } = await middle(page);
  // with the left button too, if it is held still; nothing is drawn by it
  const all = await strokes(page).count();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(ring(page)).toBeVisible();
  await page.mouse.move(x, y + 60, { steps: 4 });
  await page.mouse.up();
  await expect(ring(page)).toHaveCount(0);
  await expect(page.getByText("Rubber", { exact: true }).first()).toBeVisible();
  await expect(strokes(page)).toHaveCount(all);
});

test("a right click leaves it open to be clicked, near an edge and all", async ({ page }) => {
  await open(page, "/preview/radial-menu");
  const area = (await page.locator("[data-slot=moon-radial]").boundingBox())!;
  await page.mouse.click(area.x + 12, area.y + 12, { button: "right" });
  await expect(ring(page)).toBeVisible();
  const clear = (await ring(page).getByRole("menuitem", { name: "Clear" }).boundingBox())!;
  expect(clear.x).toBeGreaterThan(area.x);
  expect(clear.y).toBeGreaterThan(area.y);
  await ring(page).getByRole("menuitem", { name: "Clear" }).click();
  await expect(strokes(page)).toHaveCount(0);
});

test("by keyboard from the button, with numbers and Escape", async ({ page }) => {
  await open(page, "/preview/radial-menu");
  const all = await strokes(page).count();
  const tools = page.getByRole("button", { name: "Tools" });
  await tools.focus();
  await page.keyboard.press("Enter");
  await expect(ring(page).getByRole("menuitem", { name: "Pen, on" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(ring(page).getByRole("menuitem", { name: "Marker" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(tools).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(ring(page)).toBeVisible();
  await page.keyboard.press("7");
  await expect(strokes(page)).toHaveCount(all - 1);
});
