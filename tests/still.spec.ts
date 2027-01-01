import { expect, open, test } from "./watch";

test("a part that opens by itself never holds the page", async ({ page }) => {
  test.setTimeout(90_000); // eight pages, one after another
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of ["select", "context-menu", "dropdown", "popover", "combobox", "date", "hovercard", "breadcrumb"]) {
    await open(page, `/components/${id}`);
    await page.waitForTimeout(1500);
    await page.mouse.move(700, 770);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(120);
    }
    expect(await page.evaluate(() => scrollY), id).toBeGreaterThan(250);
    if (["select", "context-menu", "dropdown", "breadcrumb"].includes(id)) await expect(page.locator("[role=menu], [role=listbox]").filter({ visible: true })).toHaveCount(0);
  }
});
