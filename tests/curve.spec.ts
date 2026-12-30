import { expect, open, test } from "./watch";

test("a push by hand becomes a curve and a duration", async ({ page }) => {
  await open(page, "/preview/curve?state=use");
  const css = page.getByLabel("CSS curve");
  await expect(css).toHaveValue("cubic-bezier(0.2, 0.8, 0.12, 1)");
  const puck = (await page.locator(".moon-curve-puck").boundingBox())!;
  const [x, y] = [puck.x + puck.width / 2, puck.y + puck.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  // slow to start and quick to finish
  for (let i = 1; i <= 24; i++) {
    await page.mouse.move(x, y - 124 * (i / 24) ** 2);
    await page.waitForTimeout(14);
  }
  await page.waitForTimeout(80);
  await page.mouse.up();
  await expect(page.locator(".moon-curve-note")).toContainText("Your hand");
  const [x1, y1] = (await css.inputValue()).match(/-?[\d.]+/g)!.map(Number);
  expect(y1).toBeLessThan(x1); // it starts slowly
  const ms = Number(await page.getByLabel("Duration in milliseconds").inputValue());
  expect(ms).toBeGreaterThan(200); // how long the machine took over it is its own affair
});

test("a push that stops short is not kept", async ({ page }) => {
  await open(page, "/preview/curve?state=over");
  const css = page.getByLabel("CSS curve");
  const was = await css.inputValue();
  const puck = (await page.locator(".moon-curve-puck").boundingBox())!;
  await page.mouse.move(puck.x + 17, puck.y + 17);
  await page.mouse.down();
  await page.mouse.move(puck.x + 17, puck.y - 6, { steps: 5 });
  await page.waitForTimeout(160);
  await page.mouse.move(puck.x + 17, puck.y - 7);
  await page.mouse.up();
  await expect(page.locator(".moon-curve-note")).toHaveText("Take it all the way up");
  await expect(css).toHaveValue(was);
});

test("handles, figures and names by keyboard", async ({ page }) => {
  await open(page, "/preview/curve?state=over");
  const css = page.getByLabel("CSS curve");
  await css.fill("ease-out");
  await css.press("Enter");
  await expect(css).toHaveValue("cubic-bezier(0, 0, 0.58, 1)");
  const first = page.getByLabel("First handle, the start");
  await first.focus();
  // at once, while the curve is still on its way there: a key counts from where it is going
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("ArrowUp");
  await expect(css).toHaveValue("cubic-bezier(0.1, 0.01, 0.58, 1)");
  await css.fill("nonsense");
  await css.press("Enter");
  await expect(css).toHaveAttribute("aria-invalid", "true");
  await css.press("Escape");
  await expect(css).toHaveValue("cubic-bezier(0.1, 0.01, 0.58, 1)");
});
