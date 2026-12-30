import { expect, open, test } from "./watch";

test("a name can be found, and each stitch says whose it is", async ({ page }) => {
  await open(page, "/preview/sampler");
  const cloth = page.getByRole("slider", { name: /A sampler/ });
  await expect(cloth).toHaveAttribute("aria-valuetext", /^1,046 of 1,\d{3} stitches sewn$/);
  await page.getByRole("searchbox", { name: "Find a name" }).fill("amina");
  await expect(cloth).toHaveAttribute("aria-valuetext", "Stitch 1: Amina, Leeds");
  await page.keyboard.press("Enter");
  await expect(cloth).toHaveAttribute("aria-valuetext", /^Stitch \d+: Amina, /);
  await expect(cloth).not.toHaveAttribute("aria-valuetext", "Stitch 1: Amina, Leeds");
  await page.getByRole("searchbox").fill("zzz");
  await expect(page.getByText("Nobody yet")).toBeVisible();
});

test("along the stitches by keyboard, and one more person", async ({ page }) => {
  await open(page, "/preview/sampler");
  const cloth = page.getByRole("slider", { name: /A sampler/ });
  await cloth.focus();
  await page.keyboard.press("Home");
  await expect(cloth).toHaveAttribute("aria-valuenow", "1");
  await page.keyboard.press("ArrowRight");
  await expect(cloth).toHaveAttribute("aria-valuenow", "2");
  await page.keyboard.press("ArrowDown");
  // the second row has a stitch at each side only, and the nearest is the first
  await expect(cloth).toHaveAttribute("aria-valuenow", "68");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add a person" }).click();
  await expect(cloth).toHaveAttribute("aria-valuetext", /^1,047 of/);
});
