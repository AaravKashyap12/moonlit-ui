import { expect, open, test } from "./watch";

test("shows what is free while a modifier is held, and records it", async ({ page }) => {
  await open(page, "/preview/shortcut?state=empty");
  const field = page.locator(".moon-shortcut-field");
  await field.click();
  await page.keyboard.down("Alt");
  await expect(page.locator(".moon-shortcut-say")).toContainText("keys free with");
  await page.keyboard.press("KeyJ");
  await page.keyboard.up("Alt");
  await expect(field).toHaveAttribute("aria-pressed", "false");
  await expect(field).toHaveAttribute("aria-label", /^Open search: (Option|Alt) J\./);
  await expect(page.locator('[data-key="j"]')).toHaveAttribute("aria-pressed", "true");
  // Backspace alone takes it away again
  await field.click();
  await page.keyboard.press("Backspace");
  await expect(field).toHaveText("Add one");
});

test("by touch: says what has a key, refuses the browser's, and can take one over", async ({ page }) => {
  await open(page, "/preview/shortcut?state=empty");
  const key = (k: string) => page.locator(`[data-key="${k}"]`).first();
  const say = page.locator(".moon-shortcut-say");
  await key("g").click();
  await expect(say).toContainText("with it"); // a letter alone won't do
  await key("mod").click();
  await key("w").click();
  await expect(say).toContainText("belongs to the browser");
  await expect(page.getByRole("button", { name: "Use it here instead" })).toHaveCount(0);
  await key("s").click();
  await expect(say).toContainText("is Save");
  await page.getByRole("button", { name: "Use it here instead" }).click();
  await expect(page.locator(".moon-shortcut-field")).toHaveAttribute("aria-label", /S\. Press to change$/);
});

test("Escape keeps the old one, and Tab still leaves", async ({ page, browserName }) => {
  await open(page, "/preview/shortcut?state=set");
  const field = page.locator(".moon-shortcut-field");
  const was = await field.getAttribute("aria-label");
  await field.click();
  await page.keyboard.press("Escape");
  await expect(field).toHaveAttribute("aria-label", was!);
  await field.focus();
  await page.keyboard.press("Enter");
  await expect(field).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Tab");
  await expect(field).toHaveAttribute("aria-pressed", "false");
  // on a Mac, Firefox and Safari only stop at text fields unless the person has asked for more
  if (browserName === "chromium") await expect(field).not.toBeFocused();
});
