import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("a selection that is partly bold says so, and a press makes all of it bold", async ({ page }) => {
  await open(page, "/preview/floating-toolbar");
  const bold = page.getByRole("button", { name: "Bold" });
  await expect(bold).toHaveAttribute("aria-pressed", "mixed");
  await expect(page.getByRole("button", { name: "Highlight" })).toHaveAttribute("aria-pressed", "false");
  await bold.click();
  await expect(bold).toHaveAttribute("aria-pressed", "true");
  await bold.click();
  await expect(bold).toHaveAttribute("aria-pressed", "false");
  // the same words are still selected
  expect(await page.evaluate(() => document.getSelection()!.toString())).toMatch(/^until it sounds.*too much$/);
});

test("it comes with a selection, off the words, and goes with it", async ({ page }) => {
  await open(page, "/preview/floating-toolbar?state=plain");
  const bar = page.locator("[data-slot=moon-float]");
  await expect(bar).toBeHidden();
  await page.getByText("one thing").dblclick();
  await expect(bar).toBeVisible();
  await page.waitForTimeout(400);
  const box = (await bar.boundingBox())!;
  const words = await page.evaluate(() => ({ y: document.getSelection()!.getRangeAt(0).getBoundingClientRect().top }));
  expect(box.y + box.height).toBeLessThanOrEqual(words.y + 4);
  await page.keyboard.press("Alt+F10");
  await expect(page.getByRole("button", { name: "Bold" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Italic" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "The note" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bar).toBeHidden();
});
