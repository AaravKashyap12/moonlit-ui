import { expect, open, test } from "./watch";

test("the ruler, the number and the chart all say how many, and the cheapest steps forward", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page, "/preview/pricing");
  const said = page.getByRole("status").filter({ hasText: "cheapest" });
  await expect(said).toHaveText("For 14 people, Team is the cheapest. From 31 it’s House.");
  const ruler = page.getByRole("slider", { name: "How many people" });
  await ruler.focus();
  await page.keyboard.press("PageUp");
  await page.keyboard.press("PageUp");
  await expect(said).toHaveText("For 34 people, House is the cheapest, and stays so.");
  const box = page.getByRole("textbox", { name: "How many people" });
  await expect(box).toHaveValue("34");
  // what is seen in the counter is what is in the field
  await expect(page.locator("[data-slot=moon-number-stepper]").first()).toContainText("34");
  await box.fill("2");
  await box.press("Enter");
  await expect(said).toHaveText("For 2 people, Small is the cheapest. From 4 it’s Team.");
  const plot = (await page.locator(".moon-pricing-plot").boundingBox())!;
  await page.mouse.click(plot.x + plot.width / 2, plot.y + 40);
  await expect(said).toHaveText(/^For 3[01] people/);
  await page.getByRole("tab", { name: /Yearly/ }).click();
  await expect(page.getByText(/£6 a person/)).toBeVisible();
});

test("money is never rounded", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "/preview/pricing?state=usage");
  await expect(page.getByText(/£30 and £1\.50 a thousand/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
