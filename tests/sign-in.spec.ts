import { expect, open, test } from "./watch";

test("a slip is caught, a wrong code can be tried again, and the right one lets you in", async ({ page }) => {
  await open(page, "/preview/sign-in");
  const email = page.getByRole("textbox", { name: "Email" });
  await email.fill("ada");
  await page.getByRole("button", { name: "Send me a code" }).click();
  await expect(page.getByText("Write it in full")).toBeVisible();
  await email.fill("ada@gmial.com");
  await page.getByRole("button", { name: "ada@gmail.com" }).click();
  await expect(email).toHaveValue("ada@gmail.com");
  await email.press("Enter");
  await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
  // the field has the focus already
  await page.keyboard.type("111111");
  await expect(page.getByText("That code didn’t match")).toBeVisible();
  await page.keyboard.type("246810");
  await expect(page.getByRole("heading", { name: "You’re in" })).toBeVisible();
});

test("a password can be shown, and the address changed", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/sign-in?state=password");
  await page.getByRole("textbox", { name: "Email" }).fill("ada@fieldnotes.example");
  await page.keyboard.press("Enter");
  const secret = page.getByLabel("Password", { exact: true });
  await expect(secret).toBeFocused();
  await secret.fill("abc");
  await page.getByRole("button", { name: "Show the password" }).click();
  await expect(secret).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That password didn’t match")).toBeVisible();
  await page.getByRole("button", { name: "Another address" }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue("ada@fieldnotes.example");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
