import { expect, keyboardIsFree, open, test } from "./watch";

/* Parts used the way people use them. The small ones come first, and most of those keep their own value. */
test("the stepper prints the number it holds", async ({ page }) => {
  await open(page, "/preview/stepper?state=default");
  const sheets = page.getByRole("textbox", { name: "Sheets" });
  const stepper = page.locator("[data-slot=moon-number-stepper]").filter({ has: sheets });
  const printed = stepper.locator("[data-slot=moon-number-stepper-counter]");
  await stepper.getByRole("button", { name: "Increase" }).click();
  await expect(sheets).toHaveValue("13");
  await expect(printed).toContainText("3");
  await sheets.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(sheets).toHaveValue("11");
  await expect(printed).toHaveText(/^\D*1\D*1\D*$/);
});

test("number stepper: a sum is worked out in pencil, and Enter takes it", async ({ page }) => {
  await open(page, "/preview/stepper?state=default");
  const demo = page.getByRole("textbox", { name: "Sum for Copies" });
  await expect(demo).toHaveValue("400+10%");
  expect(await keyboardIsFree(page)).toBe(true);
  const sheets = page.getByRole("textbox", { name: "Sheets", exact: true });
  await sheets.click();
  await expect(demo, "the one typed to be seen is put back").toHaveCount(0);
  await page.keyboard.type("*3");
  const sum = page.getByRole("textbox", { name: "Sum for Sheets" });
  await expect(sum).toHaveValue("12×3");
  await expect(page.locator("[data-slot=moon-number-stepper-answer]")).toContainText("= 36");
  await page.keyboard.press("Enter");
  await expect(sheets).toHaveValue("36");
  await expect(sheets).toBeFocused();
  await expect(page.getByText("£864.00")).toBeVisible();
  // held to the limits, and shown so before it is taken
  await page.keyboard.type("*90");
  await expect(page.locator("[data-slot=moon-number-stepper-answer]")).toContainText("= 96");
  await page.keyboard.press("Escape");
  await expect(sheets).toHaveValue("36");
  await page.keyboard.type("/2");
  await page.keyboard.press("Tab");
  await expect(sheets).toHaveValue("18");
});

/* What turned up when every part was used by hand: one test for each. */
test("a sum in a field that counts whole things gives a whole number", async ({ page }) => {
  await open(page, "/preview/stepper?state=default");
  const copies = page.locator("main input[aria-label=Copies], main input").first();
  await page.waitForTimeout(1200);
  await copies.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("12*3+10%");
  await page.keyboard.press("Enter");
  await expect(copies).toHaveValue("40");
});
