import { expect, keyboardIsFree, open, test, whatIsPressed } from "./watch";

test("popover: pulled off, it stays; put back, it closes as before", async ({ page }) => {
  await open(page, "/preview/popover?state=setup");
  const panel = page.locator("[data-slot=moon-popover]");
  await expect(panel).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  expect(await keyboardIsFree(page)).toBe(true);
  // the page beside it is drawn from what is set in it
  await panel.getByLabel("Inside").fill("32");
  await expect(page.getByText("Type area 102 × 168 mm")).toBeVisible();
  await page.mouse.click(30, 30);
  await expect(panel).toBeVisible();
  const grip = page.getByRole("button", { name: /Move this panel/ });
  await grip.focus();
  const x = (await panel.boundingBox())!.x;
  await page.keyboard.press("ArrowRight");
  expect((await panel.boundingBox())!.x - x).toBeCloseTo(16, 0);
  // dragged far outside, it stops at the edge
  const g = (await grip.boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(-600, -600, { steps: 4 });
  // and let go back inside: Firefox, driven by a test, never reports a button let go outside its window (the last test here)
  await page.mouse.move(6, 6);
  await page.mouse.up();
  const now = (await panel.boundingBox())!;
  expect(now.x).toBeGreaterThanOrEqual(0);
  expect(now.y).toBeGreaterThanOrEqual(0);
  await grip.press("Home");
  await expect(panel).not.toHaveAttribute("data-loose", "");
  await page.waitForTimeout(700);
  await page.mouse.click(30, 30);
  await expect(panel).toHaveCount(0);
});

test("a drag that is let go where nobody hears it doesn't stick to the mouse", async ({ page }) => {
  await open(page, "/preview/popover?state=setup");
  const panel = page.locator("[data-slot=moon-popover]");
  await expect(panel).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  const g = (await page.getByRole("button", { name: /Move this panel/ }).boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(g.x + g.width / 2 + 30, g.y + 20, { steps: 3 });
  // the release is lost: the page only sees the mouse come back with no button down
  await page.evaluate(() => addEventListener("pointerup", (e) => e.stopImmediatePropagation(), { capture: true, once: true }));
  await page.mouse.up();
  const before = (await panel.boundingBox())!;
  await page.mouse.move(80, 300, { steps: 6 });
  const after = (await panel.boundingBox())!;
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(2);
});

test("let go outside the window, a drag gives the mouse back", async ({ page }) => {
  await open(page, "/preview/popover?state=setup");
  await expect(page.locator("[data-slot=moon-popover]")).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  const g = (await page.getByRole("button", { name: /Move this panel/ }).boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(-600, -600, { steps: 4 });
  await page.mouse.up();
  expect(await whatIsPressed(page, 30, 30)).not.toContain("moon-popover-grip");
});
