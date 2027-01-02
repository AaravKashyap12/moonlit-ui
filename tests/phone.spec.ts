import { expect, open, test } from "./watch";

const field = { name: "Phone number" };
const dots = ".moon-phone-blanks > i";

test("a number that starts with + finds its own country", async ({ page }) => {
  await open(page, "/preview/phone?state=empty");
  const f = page.getByRole("textbox", field);
  await expect(page.locator(dots)).toHaveCount(10);
  await f.pressSequentially("+819012");
  await expect(f).toHaveValue("90 12");
  await expect(page.getByRole("combobox", { name: /^JP \+81, Japan/ })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("6 more digits");
  await expect(page.locator(dots)).toHaveCount(6);
  await expect(page.getByText("Japan, 19:20")).toBeVisible();
  await f.pressSequentially("345678");
  await expect(page.getByRole("status")).toHaveText("Mobile");
  await expect(f).toHaveValue("90 1234 5678");
});

test("the 0 dialled at home is kept in sight, and a digit too many is said", async ({ page }) => {
  await open(page, "/preview/phone?state=empty");
  const f = page.getByRole("textbox", field);
  await f.fill("07400 123456");
  await expect(f).toHaveValue("07400 123456");
  await expect(page.getByRole("status")).toHaveText("Mobile");
  await f.press("End");
  await f.pressSequentially("7");
  await expect(page.getByRole("status")).toHaveText("1 digit too many");
  await f.fill("+999 123");
  await expect(page.getByRole("status")).toHaveText("Kept as typed");
});

test("the caret stays where a digit is mended, and nothing shifts", async ({ page }) => {
  await open(page, "/preview/phone?state=night");
  const f = page.getByRole("textbox", field);
  await expect(f).toHaveValue("90 1234 5678");
  await f.focus();
  const caret = () => f.evaluate((el: HTMLInputElement) => el.selectionStart);
  await f.evaluate((el: HTMLInputElement) => el.setSelectionRange(3, 3));
  // the space goes, and the digit before it with it; nine digits are grouped as nine are written there
  await page.keyboard.press("Backspace");
  await expect(f).toHaveValue("91 234 5678");
  expect(await caret()).toBe(1);
  await page.keyboard.type("0");
  await expect(f).toHaveValue("90 1234 5678");
  expect(await caret()).toBe(2);
});

test("a country is found by name, and the number keeps its digits", async ({ page }) => {
  await open(page, "/preview/phone?state=typing");
  await page.getByRole("combobox", { name: /^IN \+91/ }).click();
  await page.getByRole("combobox", { name: "Find a country" }).fill("bra");
  await page.getByRole("option", { name: /Brazil/ }).click();
  await expect(page.getByRole("combobox", { name: /^BR \+55, Brazil/ })).toBeVisible();
  await expect(page.getByRole("textbox", field)).toBeFocused();
  await expect(page.getByRole("textbox", field)).toHaveValue("98 2012");
});

test("a country found by typing is taken with Enter", async ({ page }) => {
  await open(page, "/preview/phone?state=empty");
  await page.getByRole("combobox").first().click();
  await expect(page.getByPlaceholder("Country or code")).toBeFocused();
  await page.keyboard.type("ind");
  await expect(page.getByRole("option", { name: /India/ })).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: /India/ })).toBeVisible();
});
