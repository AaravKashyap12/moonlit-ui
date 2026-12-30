import { expect, open, test } from "./watch";

test("product: at any age, and what it costs by then", async ({ page }) => {
  await open(page, "/preview/product?state=new");
  const main = page.locator("main");
  await expect(main.getByRole("img", { name: "The Saturday bag in moss, new" })).toBeVisible();
  await expect(main).toContainText("Cheaper than a £45 one every other year from the seventh year on.");
  const age = main.getByRole("slider", { name: "How old it is" });
  await age.focus();
  await page.keyboard.press("End");
  await expect(age).toHaveAttribute("aria-valuetext", "Ten years old. It has cost £176, and a £45 one every other year would have cost £270");
  await expect(main).toContainText("£18 a year by the time it’s ten, mended and all");
  await main.getByRole("radio", { name: "Ink" }).click();
  await expect(main.getByRole("img", { name: "The Saturday bag in ink, ten years old" })).toBeVisible();
  await main.getByRole("button", { name: "Put it in my basket" }).click();
  await expect(main.getByRole("button", { name: "In your basket" })).toBeVisible();
  await open(page, "/preview/product?state=dear");
  await expect(main).toContainText("A £30 one every four years would be cheaper, even so.");
});
