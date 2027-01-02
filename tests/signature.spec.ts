import { expect, open, test } from "./watch";

test("what was just signed is taken back with the keys", async ({ page }) => {
  await open(page, "/preview/signature?state=approve");
  const sheet = (await page.locator("[data-slot=moon-signature-sheet]").boundingBox())!;
  for (const y of [40, 60]) {
    await page.mouse.move(sheet.x + 60, sheet.y + y);
    await page.mouse.down();
    await page.mouse.move(sheet.x + 220, sheet.y + y + 10, { steps: 8 });
    await page.mouse.up();
  }
  await expect(page.getByRole("img", { name: "Signature drawn, 2 strokes" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByRole("img", { name: "Signature drawn, 1 stroke" })).toBeVisible();
});
