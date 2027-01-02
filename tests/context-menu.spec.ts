import { expect, keyboardIsFree, open, test } from "./watch";

test("context menu: the last choice comes back under the pointer", async ({ page }) => {
  await open(page, "/preview/context-menu");
  const rows = page.locator("[data-slot=moon-context-menu-trigger]");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.waitForTimeout(700);
  expect(await keyboardIsFree(page)).toBe(true);
  await page.getByRole("menuitem", { name: /Duplicate/ }).click();
  await expect(rows).toHaveCount(5);
  await expect(page.getByRole("menu")).toHaveCount(0);
  const box = (await rows.nth(3).boundingBox())!;
  const at = { x: box.x + 190, y: box.y + 24 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await expect(page.getByRole("menuitem", { name: /Duplicate/ })).toHaveAttribute("data-highlighted", "");
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[role=menuitem]")?.textContent, at)).toContain("Duplicate");
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(6);
  await expect(page.getByRole("menu")).toHaveCount(0);
  // what bins a thing is never put there
  await page.mouse.click(at.x, at.y, { button: "right" });
  const bin = page.getByRole("menuitem").last();
  await bin.click();
  await page.waitForTimeout(450);
  await bin.click();
  await expect(rows).toHaveCount(5);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await expect(page.getByRole("menuitem", { name: /Duplicate/ })).toHaveAttribute("data-highlighted", "");
});
