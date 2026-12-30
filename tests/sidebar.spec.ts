import { expect, open, test } from "./watch";

test("dragging the edge shuts it to icons, and the icons keep their column", async ({ page }) => {
  await open(page, "/preview/sidebar");
  const side = page.getByRole("navigation", { name: "Main" });
  const icon = side.locator(".moon-sidebar-icon").nth(2);
  const before = (await icon.boundingBox())!.x;
  const edge = page.getByRole("separator", { name: "Sidebar width" });
  const e = (await edge.boundingBox())!;
  await page.mouse.move(e.x + 5, e.y + 200);
  await page.mouse.down();
  await page.mouse.move(e.x - 80, e.y + 200, { steps: 6 });
  expect((await icon.boundingBox())!.x).toBeCloseTo(before, 0);
  await page.mouse.move(e.x - 150, e.y + 200, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await side.boundingBox())!.width)).toBe(56);
  expect((await icon.boundingBox())!.x).toBeCloseTo(before, 0);
  await expect(edge).toHaveAttribute("aria-valuetext", "Icons only");
  await expect(page.getByRole("button", { name: "Open the sidebar" })).toHaveAttribute("aria-expanded", "false");
});

test("shut to icons, a row’s own rows open beside it and choosing one goes there", async ({ page }) => {
  await open(page, "/preview/sidebar?state=icons");
  await page.getByRole("button", { name: "Releases", exact: true }).focus();
  await page.keyboard.press("Enter");
  const inner = page.getByRole("button", { name: "4.2, this week" });
  await expect(inner).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "4.2, this week" })).toBeVisible();
});

test("the edge by keyboard, and the shortcut", async ({ page }) => {
  await open(page, "/preview/sidebar");
  const side = page.getByRole("navigation", { name: "Main" });
  const wide = async () => Math.round((await side.boundingBox())!.width);
  await page.getByRole("separator", { name: "Sidebar width" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(wide).toBe(260);
  await page.keyboard.press("Home");
  await expect.poll(wide).toBe(56);
  await page.keyboard.press("Control+b");
  await expect.poll(wide).toBe(260);
});

test("on a phone it comes in over the page and shuts when a page is chosen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await open(page, "/preview/sidebar");
  await page.getByRole("button", { name: "Open the sidebar" }).click();
  const panel = page.getByRole("dialog", { name: "Main" });
  await panel.getByRole("button", { name: "People" }).click();
  await expect(panel).toBeHidden();
  await expect(page.getByRole("heading", { name: "People" })).toBeVisible();
});
