import { expect, open, test } from "./watch";

test("a dialog is open to look at, takes a new client, and becomes its row", async ({ page }) => {
  await open(page, "/preview/dialog?state=form");
  const opener = page.getByRole("button", { name: "Add client" }).first();
  const dialog = page.getByRole("dialog", { name: "Add a client" });
  const name = dialog.getByRole("textbox", { name: "Name" });
  // it opens by itself to be seen, and leaves the keyboard where it was
  await expect(dialog).toBeVisible();
  await expect(name).not.toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await opener.click();
  await expect(name).toBeFocused();
  // nothing typed: it says so, and stays
  await page.keyboard.press("Enter");
  await expect(dialog.getByText("Enter the name that goes on the invoice.")).toBeVisible();
  await name.fill("Northfield Studio");
  // a slip outside doesn't lose what was typed
  await page.mouse.click(40, 60);
  await page.waitForTimeout(500);
  await expect(name).toHaveValue("Northfield Studio");
  await name.focus();
  await page.keyboard.press("Enter");
  // on its way it is the size of the row it made
  const row = page.getByRole("listitem").filter({ hasText: "Northfield Studio" });
  await expect(row).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-slot=moon-dialog-plate]")).toHaveCount(0);
  await opener.click();
  await expect(name).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("a dialog's steps keep what was typed, and keep the button still", async ({ page }) => {
  await open(page, "/preview/dialog?state=steps");
  const dialog = page.getByRole("dialog", { name: "New invoice" });
  const next = dialog.getByRole("button", { name: /^(Next|Send invoice)$/ });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(700);
  const y = (await next.boundingBox())!.y;
  await next.click();
  const amount = dialog.getByRole("textbox", { name: "Amount, in pounds" });
  await expect(dialog.getByRole("textbox", { name: "Work" })).toBeFocused();
  await amount.fill("nothing");
  await next.click();
  await expect(dialog.getByText("Enter an amount, like 3200.")).toBeVisible();
  await amount.fill("1,250");
  await next.click();
  await expect(dialog.getByText("£1,250.00").first()).toBeVisible();
  await page.waitForTimeout(700);
  expect(Math.abs((await next.boundingBox())!.y - y)).toBeLessThan(1.5);
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(amount).toHaveValue("1,250");
  // to and fro without waiting: it still ends with the button where it was
  await next.click();
  await dialog.getByRole("button", { name: "Back" }).click();
  await next.click();
  await page.waitForTimeout(700);
  expect(Math.abs((await next.boundingBox())!.y - y)).toBeLessThan(1.5);
  await next.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("listitem").first()).toContainText("£1,250.00");
});

test("a long dialog scrolls in the middle, by keyboard too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await open(page, "/preview/dialog?state=long");
  await page.getByRole("button", { name: "Read the print terms" }).click();
  const body = page.getByRole("region", { name: "The terms" });
  await body.focus();
  await page.keyboard.press("End");
  await expect.poll(() => body.evaluate((e) => e.scrollTop)).toBeGreaterThan(50);
  await expect(page.getByRole("button", { name: "Agree" })).toBeInViewport();
});
