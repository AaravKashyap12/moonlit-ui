import { expect, keyboardIsFree, open, test } from "./watch";

test("a menu opens, moves and closes by keyboard, and gives focus back", async ({ page }) => {
  await open(page, "/preview/dropdown?state=options");
  const trigger = page.getByRole("button", { name: "View" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("dropdown: a row says what happened, and asks before it voids", async ({ page }) => {
  await open(page, "/preview/dropdown?state=default");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.waitForTimeout(400);
  expect(await keyboardIsFree(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  const second = page.getByRole("listitem").nth(1);
  const menu = page.getByRole("menu");
  await second.getByRole("button").click();
  await page.getByRole("menuitem", { name: /Send reminder/ }).click();
  await expect(menu.getByRole("status")).toHaveText("Sent to Harbour");
  await expect(menu).toHaveCount(0);
  await expect(second).toContainText("Reminded");

  await second.getByRole("button").click();
  const row = page.getByRole("menuitem").last();
  // a double click is not a yes
  await row.dblclick();
  await expect(row).toContainText("Press again");
  await expect(second).not.toContainText("Void");
  // going elsewhere takes the question back
  await page.getByRole("menuitem").first().hover();
  await expect(row.locator("[data-now]")).toContainText("Void invoice");
  await row.click();
  await page.waitForTimeout(450);
  await page.keyboard.press("Enter");
  await expect(second).toContainText("Void");
  await expect(menu).toHaveCount(0);
});
