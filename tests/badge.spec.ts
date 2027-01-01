import { expect, open, test } from "./watch";

test("a badge's moon follows the invoice", async ({ page }) => {
  await open(page, "/preview/badge?state=status");
  const badge = page.locator("[data-slot=moon-badge]").first();
  await expect(badge).toHaveText("Sent");
  for (const next of ["They open it", "They pay half", "They pay the rest"]) await page.getByRole("button", { name: next }).click();
  await expect(badge).toHaveText("Paid");
  await expect(badge.locator("svg")).toHaveCSS("--phase", "1");
});
