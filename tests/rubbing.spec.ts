import { expect, open, test } from "./watch";

test("rubbed by hand until it can be read, and then the code can be copied", async ({ page }) => {
  await open(page, "/preview/rubbing");
  await expect(page.locator(".moon-rubbing-foot > p")).toHaveText("Rub the paper to read it");
  await page.waitForTimeout(1500);
  const b = (await page.locator(".moon-rubbing-sheet").boundingBox())!;
  await page.mouse.move(b.x + 20, b.y + b.height * 0.2);
  await page.mouse.down();
  for (let i = 0; i <= 26; i++) await page.mouse.move(b.x + b.width * (0.04 + (i / 26) * 0.92), b.y + b.height * (i % 2 ? 0.12 : 0.88), { steps: 8 });
  for (let i = 26; i >= 0; i--) await page.mouse.move(b.x + b.width * (0.04 + (i / 26) * 0.92), b.y + b.height * (i % 2 ? 0.88 : 0.12), { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".moon-rubbing-foot > p")).toHaveText("It says SPRING20");
  await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
});

test("a button does it for you", async ({ page }) => {
  await open(page, "/preview/rubbing?state=coin");
  await expect(page.getByRole("img", { name: /something raised/ })).toBeAttached();
  await page.getByRole("button", { name: "Rub it for me" }).click();
  await expect(page.locator(".moon-rubbing-foot > p")).toHaveText("A ship. Eleven more to find.", { timeout: 9000 });
  await expect(page.getByRole("img", { name: /It says 1 of 12/ })).toBeAttached();
});
