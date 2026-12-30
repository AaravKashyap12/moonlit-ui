import { expect, open, test } from "./watch";

test("each way says what it keeps, and the worst is warned of", async ({ page }) => {
  await open(page, "/preview/currency?state=yen");
  await expect(page.getByRole("radio", { name: /^Travel card Keeps £0\.26 £64\.74/ })).toBeChecked();
  await expect(page.getByRole("status")).toContainText("The cheapest of these");
  await page.getByRole("radio", { name: /^In pounds, at the till Keeps £4\.84/ }).check();
  await expect(page.getByRole("status")).toContainText("If the till asks to charge you in pounds, say no");
  await expect(page.getByRole("status")).toContainText("£4.58 more than by travel card");
  await expect(page.getByRole("textbox", { name: "What you pay, in GBP" })).toHaveValue("£69.32");
});

test("either amount is typed, and the other follows", async ({ page }) => {
  await open(page, "/preview/currency?state=yen");
  const [theirs, yours] = [page.getByRole("textbox", { name: "The price, in JPY" }), page.getByRole("textbox", { name: "What you pay, in GBP" })];
  await theirs.fill("20,000");
  await expect(yours).toHaveValue("£104.42");
  await yours.fill("50");
  await yours.press("Enter");
  await expect(theirs).toHaveValue("¥9,577");
  await expect(yours).toHaveValue("£50.00");
});

test("the pieces are to scale", async ({ page }) => {
  await open(page, "/preview/currency?state=yen");
  const [note, kept] = await page.locator(".moon-currency-ways label").nth(3).evaluate((el) => [Number(/H([\d.]+)/.exec(el.querySelector("clipPath path")!.getAttribute("d")!)![1]), el.querySelector<SVGGraphicsElement>(".moon-currency-kept path")!.getBBox().width]);
  expect(kept / note).toBeGreaterThan(0.1);
  expect(kept / note).toBeLessThan(0.135);
});
