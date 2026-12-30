import { expect, open, test } from "./watch";

test("what hung by one thread alone falls, and is hung up again", async ({ page }) => {
  await open(page, "/preview/network?state=shop");
  const words = page.locator(".moon-network-foot p");
  await expect(words).toHaveText(/Most hangs on Shop: without it, 5 would fall/);
  const suppliers = page.getByRole("button", { name: /^Suppliers/ });
  await page.waitForTimeout(1500);
  const hung = (await suppliers.boundingBox())!.y;
  const stock = page.getByRole("button", { name: /^Stock/ });
  await stock.hover();
  await expect(words).toHaveText("Without Stock, Warehouse and Suppliers would fall.");
  await stock.click();
  await expect(words).toHaveText("Without Stock, 2 are cut off: Warehouse and Suppliers.");
  await expect(suppliers).toHaveAccessibleName(/^Suppliers ?, cut off$/);
  await expect.poll(async () => (await suppliers.boundingBox())!.y).toBeGreaterThan(hung + 30);
  // photos had another way round, through search
  await expect(page.getByRole("button", { name: /^Photos/ })).toHaveAccessibleName("Photos");
  await page.getByRole("button", { name: "Hang it all up again" }).click();
  await expect.poll(async () => Math.abs((await suppliers.boundingBox())!.y - hung)).toBeLessThan(4);
});

test("by keyboard, and it comes to rest", async ({ page }) => {
  await open(page, "/preview/network?state=stations");
  await page.getByRole("button", { name: /^Old Mill/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Old Mill/ })).toHaveAttribute("aria-pressed", "true");
  const lane = page.getByRole("button", { name: /^Long Lane/ });
  await expect(lane).toHaveAccessibleName(/^Long Lane ?, cut off$/);
  await expect(page.getByRole("button", { name: /^Castle/ })).toHaveAccessibleName(/holds up/); // there is still the way by Market Street
  await page.waitForTimeout(2500);
  const rest = () => lane.evaluate((el) => el.style.transform);
  const was = await rest();
  await page.waitForTimeout(400);
  expect(await rest()).toBe(was);
});
