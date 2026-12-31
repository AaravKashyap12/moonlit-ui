import { expect, open, test } from "./watch";

const yellow = (page: import("@playwright/test").Page) =>
  page.locator(".moon-woodblock-view canvas").evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 190 && d[i + 1] > 190 && d[i + 2] < 90) n++;
    return n / (d.length / 4);
  });

/**
 * A machine with no graphics card shows the photograph instead, with nothing to press. So it is asked for before the
 * page is opened: `open` waits for something to press, and there it would wait for ever.
 */
const canPrint = async (page: import("@playwright/test").Page) => {
  await page.goto("/preview/woodblock?state=bare");
  return page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));
};

test("an ink lifts by itself, once, and any can be lifted and put back", async ({ page }) => {
  test.skip(!(await canPrint(page)), "without a graphics card the photograph stays a photograph");
  await open(page, "/preview/woodblock");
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

test("without a graphics card it is the photograph, and nothing to press that does nothing", async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  await page.goto("/preview/woodblock");
  const photograph = page.getByRole("img", { name: /Four lemons/ });
  await expect(photograph).toHaveCSS("opacity", "1");
  await expect(page.locator("main").getByRole("button")).toHaveCount(0);
});

test("other inks, and the photograph is still there", async ({ page }) => {
  const able = await canPrint(page);
  await open(page, "/preview/woodblock?state=inks");
  await expect(page.getByRole("img", { name: /Four lemons/ })).toBeAttached();
  test.skip(!able, "no graphics card");
  await expect(page.getByRole("radio").first()).toHaveAccessibleName("Ink 1, #fdf0f0");
  await page.getByRole("button", { name: "Lime" }).click();
  await expect(page.getByRole("radio").nth(1)).toHaveAccessibleName("Ink 2, #a9d943");
});
