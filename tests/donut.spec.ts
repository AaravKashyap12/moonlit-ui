import { expect, open, test } from "./watch";

test("the ring lines up and rolls back, from the button and from the ring itself", async ({ page }) => {
  await open(page, "/preview/donut?state=ring");
  await page.waitForTimeout(1300);
  const pieces = page.locator(".moon-donut-piece");
  await expect(pieces).toHaveCount(6);
  await page.getByRole("button", { name: "Line them up" }).click();
  // lined up: every piece starts from the same edge, and the largest is the longest
  const edges = () => pieces.evaluateAll((all) => all.map((p) => Math.round(p.getBoundingClientRect().left)));
  await expect.poll(async () => new Set(await edges()).size, { timeout: 4000 }).toBe(1);
  const widths = await pieces.evaluateAll((all) => all.map((p) => p.getBoundingClientRect().width));
  expect([...widths].sort((a, b) => b - a)).toEqual(widths);
  await page.locator("[data-slot=moon-donut-stage]").click({ position: { x: 20, y: 200 } });
  await expect(page.getByRole("button", { name: "Line them up" })).toBeVisible();
  await expect.poll(async () => new Set(await edges()).size, { timeout: 4000 }).toBeGreaterThan(3);
});

test("by keyboard: each part is read, and Enter lines them up", async ({ page }) => {
  await open(page, "/preview/donut?state=ring");
  const ring = page.getByRole("slider", { name: /Studio spending/ });
  await ring.focus();
  await page.keyboard.press("ArrowRight");
  await expect(ring).toHaveAttribute("aria-valuetext", "Studio rent: £1,450, 30%");
  await expect(page.locator(".moon-donut-middle")).toContainText("30%");
  await page.keyboard.press("End");
  await expect(ring).toHaveAttribute("aria-valuetext", /Everything else/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Roll it up" })).toHaveAttribute("aria-pressed", "true");
});

test("it can be pulled open by hand", async ({ page }) => {
  await open(page, "/preview/donut?state=ring");
  await page.waitForTimeout(1300);
  const box = (await page.locator("[data-slot=moon-donut-stage]").boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 60, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Roll it up" })).toBeVisible();
});
