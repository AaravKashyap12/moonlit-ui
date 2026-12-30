import { expect, open, test } from "./watch";

test("pulled to what is wanted, it finds what comes closest", async ({ page }) => {
  await open(page, "/preview/radar?state=bags");
  const words = page.locator(".moon-radar-words");
  await expect(words).toHaveText("Rowan has all you asked for.");
  const weight = page.getByRole("slider", { name: "Weight" });
  const box = (await weight.boundingBox())!;
  // out along its spoke: lighter
  await page.mouse.move(box.x + 9, box.y + 9);
  await page.mouse.down();
  await page.mouse.move(box.x + 9 + 26, box.y + 9 + 36, { steps: 6 });
  await page.mouse.up();
  await expect(weight).toHaveAttribute("aria-valuenow", /^[34]\d\d$/);
  await expect(words).toHaveText(/^None has it all\. \w+ comes closest: .*heavier/);
  // it doesn't matter after all
  await page.getByRole("button", { name: /^Weight/ }).click();
  await expect(words).toHaveText("Rowan has all you asked for.");
  await expect(weight).toHaveCount(0);
});

test("cheaper than asked is no miss, and by keyboard", async ({ page }) => {
  await open(page, "/preview/radar?state=bags");
  const price = page.getByRole("slider", { name: "Price" });
  await price.focus();
  await page.keyboard.press("End");
  // dearer is allowed now, and two more have it all; nobody is marked down for being cheap
  await expect(page.locator(".moon-radar-words")).toHaveText(/ has all you asked for, and so do(es)? /);
  await page.getByRole("button", { name: /^Ash/ }).or(page.getByRole("button", { name: /^Birch/ })).first().click();
  await expect(page.locator(".moon-radar-words")).toHaveText(/^(Ash|Birch): /);
  await expect(page.locator(".moon-radar-words")).not.toContainText("dearer");
});
