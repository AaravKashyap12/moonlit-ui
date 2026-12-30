import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("held, it is as it was; let go, nothing has happened; pressed, it is back", async ({ page }) => {
  await open(page, "/preview/undo-bar?state=page");
  await page.getByRole("button", { name: "Put away" }).click();
  const bar = page.getByRole("group", { name: "Three letters put away" });
  await expect(bar).toBeVisible();
  const shop = page.getByText("Your order is on its way");
  await expect.poll(async () => (await page.getByRole("listitem").nth(1).boundingBox())?.height ?? 0).toBeLessThan(2);
  const before = (await bar.getByRole("button", { name: "Before" }).boundingBox())!;
  await page.mouse.move(before.x + 30, before.y + 15);
  await page.mouse.down();
  await expect(bar).toContainText("As it was");
  await expect(shop).toBeInViewport();
  await page.mouse.up();
  await expect.poll(async () => (await page.getByRole("listitem").nth(1).boundingBox())?.height ?? 0).toBeLessThan(2);
  await expect(bar).toBeVisible();
  await bar.getByRole("button", { name: "Undo" }).click();
  await expect(bar).toHaveCount(0);
  await expect(shop).toBeInViewport();
});

test("the time waits for whoever is looking, and then it is done", async ({ page }) => {
  test.setTimeout(40000);
  await open(page, "/preview/undo-bar?state=page");
  await page.getByRole("button", { name: "Put away" }).click();
  const bar = page.getByRole("group", { name: "Three letters put away" });
  await bar.hover();
  await page.waitForTimeout(400);
  const line = () => bar.locator(".moon-undo-time").evaluate((e) => parseFloat(getComputedStyle(e).scale));
  const a = await line();
  await page.waitForTimeout(700);
  expect(await line()).toBe(a);
  await page.mouse.move(2, 2);
  await expect(bar).toHaveCount(0, { timeout: 14000 });
});

test("by keyboard", async ({ page }) => {
  await open(page, "/preview/undo-bar?state=page");
  await page.getByRole("button", { name: "Put away" }).focus();
  await page.keyboard.press("Enter");
  const before = page.getByRole("button", { name: "Before" });
  await before.focus();
  await page.keyboard.down("Space");
  await expect(before).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.up("Space");
  await expect(before).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByRole("group", { name: /put away/ })).toHaveCount(0);
  await expect(page.getByText("Your order is on its way")).toBeInViewport();
});
