import { expect, open, test } from "./watch";

test("says what is wrong with the colour, and it is put right", async ({ page }) => {
  await open(page, "/preview/colour?state=accent");
  const field = page.getByLabel("Colour, as a value or in words");
  await expect(field).toHaveValue("#3e63dd");
  await field.click();
  await field.fill("a lot lighter");
  await expect(page.locator(".moon-color-ghost")).toBeVisible();
  await field.press("Enter");
  await expect(field).toHaveValue(/^#(?!3e63dd)[0-9a-f]{6}$/);
  // too pale now for words on white: the number says so, and pressing it finds the nearest that works
  await page.getByRole("button", { name: /hard to read/ }).click();
  await expect(page.locator(".moon-color-ratio")).toHaveText(/^4\.[5-9] on white$/);
  // a word it does not know changes nothing
  const before = await field.inputValue();
  await field.fill("flurb");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await field.press("Escape");
  await expect(field).toHaveValue(before);
});

test("the keyboard moves a chip at a time, and a pasted value comes back exactly", async ({ page }) => {
  await open(page, "/preview/colour?state=accent");
  const field = page.getByLabel("Colour, as a value or in words");
  await field.fill("rgb(219 39 119)");
  await field.press("Enter");
  await expect(field).toHaveValue("#db2777");
  const light = page.getByRole("slider", { name: "Lightness" });
  await light.focus();
  const was = Number(await light.inputValue());
  await page.keyboard.press("ArrowUp");
  await expect.poll(async () => Number(await light.inputValue())).toBeGreaterThan(was + 6);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("slider", { name: "Strength" })).toBeFocused();
  const hue = page.getByRole("slider", { name: "Hue" });
  await hue.focus();
  const turn = Number(await hue.inputValue());
  await page.keyboard.press("ArrowRight");
  await expect(hue).toHaveValue(String(turn + 1));
});

test("in a form it opens, takes a press on a chip, and closes back to its button", async ({ page }) => {
  await open(page, "/preview/colour?state=field");
  const form = page.locator('input[name="label"]');
  await expect(form).toHaveValue("#b3541e");
  const box = (await page.locator(".moon-color-page").boundingBox())!;
  await page.mouse.click(box.x + box.width / 28, box.y + box.height * 0.45);
  await expect(form).toHaveValue(/^#([0-9a-f]{2})\1\1$/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".moon-color-page")).toHaveCount(0);
  await expect(page.locator("#label-colour")).toBeFocused();
});
