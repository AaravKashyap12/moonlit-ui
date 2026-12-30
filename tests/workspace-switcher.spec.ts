import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("pointing at one shows it, leaving goes back, pressing stays", async ({ page }) => {
  await open(page, "/preview/workspace-switcher?state=shut");
  await page.getByRole("button", { name: /Fieldnotes.*11 waiting elsewhere/ }).click();
  await page.getByRole("menuitemradio", { name: /Harbour Press/ }).hover();
  await expect(page.getByText("Tide tables")).toBeVisible();
  await expect(page.getByText("Looking into Harbour Press")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Faster search")).toBeVisible();
  await expect(page.getByText("Looking into Harbour Press")).toBeHidden();
  await page.getByRole("button", { name: /Fieldnotes/ }).click();
  await page.getByRole("menuitemradio", { name: /Allotment 14/ }).click();
  await expect(page.getByText("Rhubarb")).toBeVisible();
  await expect(page.getByRole("button", { name: /Allotment 14/ })).toBeVisible();
});

test("the arrow keys look in as they go", async ({ page }) => {
  await open(page, "/preview/workspace-switcher?state=shut");
  await page.getByRole("button", { name: /Fieldnotes/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: /Fieldnotes/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText("Looking into Harbour Press")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText("Looking into Night walks")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /Night walks/ })).toBeFocused();
});
