import { expect, open, test } from "./watch";

test("the sentences that matter stay, the rest folds, and any of it opens", async ({ page }) => {
  await open(page, "/preview/skim");
  await expect(page.getByText("The playgroup can’t move before the end of April")).toBeVisible();
  await page.getByRole("button", { name: /^Skim/ }).click();
  await expect(page.getByText("The playgroup can’t move before the end of April")).toHaveCount(0);
  const kept = (await page.locator(".moon-skim-key").allInnerTexts()).map((t) => t.trim());
  expect(kept).toEqual(["The whole north side has to come off; it can’t be patched.", "It will cost £18,400, and we have £8,947.", "The hall will be shut from 4 to 22 May.", "We need six people with ladders on Saturday 2 May."]);
  await page.getByRole("button", { name: "Show 1 more sentence" }).first().click();
  await expect(page.getByText(/neither would promise that a repair/)).toBeVisible();
  await page.getByRole("button", { name: /^Read all/ }).click();
  await expect(page.getByText("The playgroup can’t move before the end of April")).toBeVisible();
  await page.waitForTimeout(900);
  await expect(page.locator(".moon-skim-ghost")).toHaveCount(0);
});
