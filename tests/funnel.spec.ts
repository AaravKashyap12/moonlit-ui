import { expect, open, test } from "./watch";

test("it names the dear step, and shows what keeping some there would bring", async ({ page }) => {
  await open(page, "/preview/funnel?state=shop");
  const words = page.locator(".moon-funnel-foot p");
  await expect(words).toHaveText("Most leave at Basket, but Delivery costs more. Of the 2,520 who leave there, 2,180 would have bought; of the 5,080 at Basket, only 2,006.");
  const pull = page.getByRole("slider", { name: "Keep at Delivery" });
  await pull.scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000); // it has shown, once, that the row gives
  const box = (await pull.locator("i").boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + 15);
  await page.mouse.down();
  await page.mouse.move(box.x + 45, box.y + 15, { steps: 6 });
  await page.mouse.up();
  await expect(words).toHaveText(/^Keep 1,\d{3} at Delivery, and (1,\d{3}|9\d\d) more would have bought: [34],\d{3}, not 2,890\.$/);
  const after = (await pull.locator("i").boundingBox())!;
  expect(Math.abs(after.x - box.x - 40)).toBeLessThan(8); // it stayed under the hand
  await page.getByRole("button", { name: "Back to how it is" }).click();
  await expect(words).toHaveText(/^Most leave at Basket/);
});

test("by keyboard, more than one row", async ({ page }) => {
  await open(page, "/preview/funnel?state=joining");
  await page.getByRole("slider", { name: "Keep at Proof of address" }).focus();
  await page.keyboard.press("End");
  await expect(page.locator(".moon-funnel-foot p")).toHaveText("Keep 480 at Proof of address, with a photograph, and 458 more would have joined: 754, not 296.");
  await page.getByRole("slider", { name: "Keep at Joined" }).focus();
  await page.keyboard.press("End");
  await expect(page.locator(".moon-funnel-foot p")).toContainText("790, not 296.");
});
