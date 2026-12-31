import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("left half done it folds to the edge, and comes back with everything", async ({ page }) => {
  await open(page, "/preview/side-form?state=page");
  await page.getByRole("button", { name: "Change Two pears" }).click();
  const form = page.getByRole("dialog", { name: "Two pears" });
  await expect(form.getByRole("button", { name: "Nothing changed yet" })).toBeDisabled();
  await form.getByLabel("Price, in pounds", { exact: true }).fill("28.00");
  await form.getByLabel("Paper", { exact: true }).selectOption("Cream");
  await expect(form).toContainText("It was 24.00");
  await expect(form).toContainText("It was Rough");
  await page.keyboard.press("Escape");
  await expect(form).toBeHidden();
  const tab = page.getByRole("button", { name: /^Two pears\s*2 not saved$/ });
  await tab.click();
  await expect(form.getByLabel("Price, in pounds", { exact: true })).toHaveValue("28.00");
  await form.getByRole("button", { name: "Put back Rough, in Paper" }).click();
  await expect(form.getByLabel("Paper", { exact: true })).toHaveValue("Rough");
  await form.getByRole("button", { name: "Save 1 change" }).click();
  await expect(form).toBeHidden();
  await expect(tab).toBeHidden();
  await expect(page.getByRole("listitem").first()).toContainText("28.00");
});

test("with nothing changed it simply closes, and the page is in use beside it", async ({ page }) => {
  await open(page, "/preview/side-form?state=open");
  const form = page.getByRole("dialog", { name: "Two pears" });
  await expect(form).toBeVisible();
  // a press on the page does not close it
  await page.getByRole("heading", { name: "Prints" }).click();
  await expect(form).toBeVisible();
  await form.getByRole("button", { name: "Close" }).click();
  await expect(form).toBeHidden();
  await expect(page.locator(".moon-side-tab").first()).toBeHidden();
});
