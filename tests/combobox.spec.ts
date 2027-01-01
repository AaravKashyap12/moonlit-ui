import { expect, keyboardIsFree, open, test } from "./watch";

test("combobox: it finishes the word, puts the best match first, and takes a new name", async ({ page }) => {
  await open(page, "/preview/combobox?state=default");
  const field = page.getByRole("combobox", { name: "Client" });
  const line = page.locator("[data-slot=moon-combobox-line]");
  await expect(line).toHaveText("orrery Press");
  expect(await keyboardIsFree(page)).toBe(true);
  await field.click();
  await field.fill("");
  await field.pressSequentially("mar");
  await expect(line).toHaveText("marlow Type Foundry");
  await page.keyboard.press("ArrowRight");
  await expect(field).toHaveValue("marlow Type Foundry");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Marlow Type Foundry");
  await field.fill("");
  await field.pressSequentially("st");
  await expect(page.getByRole("option").first()).toContainText("Studio");
  await expect(line).toHaveCount(0);
  await field.fill("Wren Books");
  await expect(page.getByText("Add Wren Books")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Wren Books");
  await field.fill("wr");
  await expect(page.getByRole("option", { name: /Wren Books/ })).toBeVisible();
});
