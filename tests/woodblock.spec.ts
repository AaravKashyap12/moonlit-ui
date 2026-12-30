import { expect, open, test } from "./watch";

/** Whether there is a graphics card to draw with. Without one these are plain, on purpose. */
const card = (page: import("@playwright/test").Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));

const yellow = (page: import("@playwright/test").Page) =>
  page.locator(".moon-woodblock-view canvas").evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 190 && d[i + 1] > 190 && d[i + 2] < 90) n++;
    return n / (d.length / 4);
  });

/** A machine with no graphics card shows the photograph instead, and no inks. */
const canPrint = (page: import("@playwright/test").Page) => page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));

test("an ink lifts by itself, once, and any can be lifted and put back", async ({ page }) => {
  await open(page, "/preview/woodblock");
  test.skip(!(await canPrint(page)), "no graphics card");
  test.skip(!(await card(page)), "without one the photograph stays a photograph");
  const inks = page.getByRole("radio");
  await expect(inks).toHaveCount(6);
  await expect.poll(() => yellow(page), { timeout: 12000 }).toBeGreaterThan(0.05);
  await expect(page.getByRole("button", { name: "Put back" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("radio", { name: /, lifted$/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Lift" })).toBeVisible({ timeout: 8000 });
  await expect(inks.nth(1)).toHaveAccessibleName(/^Ink 2, #[0-9a-f]{6}$/);
  await inks.nth(1).click();
  await page.mouse.move(2, 2);
  await page.getByRole("button", { name: "Lift" }).click();
  await expect.poll(() => yellow(page)).toBeLessThan(0.02);
  await page.getByRole("button", { name: "Put back" }).click();
  await expect.poll(() => yellow(page)).toBeGreaterThan(0.05);
});

test("other inks, and the photograph is still there", async ({ page }) => {
  await open(page, "/preview/woodblock?state=inks");
  await expect(page.getByRole("img", { name: /Four lemons/ })).toBeAttached();
  test.skip(!(await canPrint(page)), "no graphics card");
  if (!(await card(page))) return;
  await expect(page.getByRole("radio").first()).toHaveAccessibleName("Ink 1, #fdf0f0");
  await page.getByRole("button", { name: "Lime" }).click();
  await expect(page.getByRole("radio").nth(1)).toHaveAccessibleName("Ink 2, #a9d943");
});
