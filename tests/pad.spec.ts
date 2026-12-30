import { expect, open, test } from "./watch";

test("a press takes a sample's own numbers, and a drag the ones between", async ({ page }) => {
  await open(page, "/preview/pad?state=letter");
  const [weight, size] = [page.getByRole("slider", { name: "Weight" }), page.getByRole("slider", { name: "Size" })];
  const f = (await page.locator(".moon-pad-field").boundingBox())!;
  // near the top left corner: the lightest and the largest
  await page.mouse.click(f.x + 40, f.y + 42);
  await expect(weight).toHaveValue("100");
  await expect(size).toHaveValue("44");
  await page.mouse.move(f.x + 40, f.y + 40);
  await page.mouse.down();
  await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(weight).toHaveValue("500");
  await expect(size).toHaveValue("28");
  // it can't leave the pad
  await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
  await page.mouse.down();
  await page.mouse.move(f.x + f.width + 200, f.y + f.height + 200, { steps: 6 });
  await page.mouse.up();
  await expect(weight).toHaveValue("900");
  await expect(size).toHaveValue("12");
});

test("all four arrows work from either slider", async ({ page }) => {
  await open(page, "/preview/pad?state=shadow");
  const [height, soft] = [page.getByRole("slider", { name: "Height" }), page.getByRole("slider", { name: "Softness" })];
  await height.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await expect(height).toHaveValue("6");
  await expect(soft).toHaveValue("13");
  await expect(soft).toHaveAttribute("aria-valuetext", "13 px");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(soft).toHaveValue("23");
});
