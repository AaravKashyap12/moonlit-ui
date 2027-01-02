import { expect, open, test } from "./watch";

test("a drawer opens on a record and closes with Escape", async ({ page }) => {
  await open(page, "/preview/drawer?state=side");
  await page.getByText("Halden Press").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
