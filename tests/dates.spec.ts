import { expect, open, test } from "./watch";

test("it says what the days cost, and what more could be had for nothing", async ({ page }) => {
  await open(page, "/preview/dates?state=easter");
  const top = page.locator(".moon-leave-top");
  await expect(top).toContainText("4 days away");
  await expect(top).toContainText("for 4 of your leave");
  await expect(page.getByRole("status")).toContainText("6 days more cost you nothing");
  await page.getByRole("button", { name: "Add them" }).click();
  await expect(top).toContainText("10 days away");
  await expect(top).toContainText("for 4 of your leave");
  await expect(top).toContainText("8 left");
  await expect(page.getByRole("button", { name: "Monday 29 March, Easter Monday, free anyway" })).toHaveAttribute("aria-pressed", "true");
});

test("drawn in one go, or by two presses", async ({ page }) => {
  await open(page, "/preview/dates?state=empty");
  const top = page.locator(".moon-leave-top");
  const [a, b] = [page.getByRole("button", { name: /^Monday 15 March/ }), page.getByRole("button", { name: /^Wednesday 24 March/ })];
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  await page.mouse.move(p.x + 10, p.y + 10);
  await page.mouse.down();
  await page.mouse.move(q.x + 10, q.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(top).toContainText("10 days away");
  await expect(top).toContainText("for 8 of your leave");
  await page.getByRole("button", { name: /^Tuesday 6 April/ }).click();
  await expect(page.getByRole("status")).toContainText("Now the last day");
  await page.getByRole("button", { name: /^Thursday 8 April/ }).click();
  await expect(top).toContainText("3 days away");
});

test("by keyboard, and more than is left is said", async ({ page }) => {
  await open(page, "/preview/dates?state=over");
  await expect(page.locator(".moon-leave-left")).toHaveText("3 too many");
  await page.getByRole("button", { name: /^Tuesday 9 March/ }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator(".moon-leave-top")).toContainText("3 days away");
  await expect(page.locator(".moon-leave-left")).toHaveText("3 left");
});
