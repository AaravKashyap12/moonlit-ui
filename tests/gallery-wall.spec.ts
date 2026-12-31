import { expect, open, test } from "./watch";

test("nothing is cropped and nothing overlaps", async ({ page }) => {
  for (const width of [1100, 380]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/preview/gallery-wall");
    await expect(page.getByRole("listitem")).toHaveCount(8);
    await expect(page.locator(".moon-wall-hang")).toHaveAttribute("data-hung", "");
    await page.waitForTimeout(900);
    const all = await page.locator(".moon-wall-hang > li").evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      const i = el.querySelector("img")!;
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, shown: i.clientWidth / i.clientHeight, real: Number(i.getAttribute("width")) / Number(i.getAttribute("height")) };
    }));
    for (const a of all) expect(Math.abs(a.shown / a.real - 1), "kept its shape").toBeLessThan(0.02);
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, "clear of each other").toBe(true);
  }
});

test("the crooked one can be straightened", async ({ page }) => {
  await open(page, "/preview/gallery-wall");
  const turns = () => page.locator(".moon-wall-frame").evaluateAll((els) => els.map((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--moon-wall-turn"))));
  const crooked = (await turns()).findIndex((a) => a !== 0);
  expect(crooked).toBeGreaterThan(0);
  const frame = page.locator(".moon-wall-frame").nth(crooked);
  await frame.focus();
  const key = (await turns())[crooked] > 0 ? "ArrowRight" : "ArrowLeft";
  for (let i = 0; i < 6 && (await turns())[crooked] !== 0; i++) await page.keyboard.press(key);
  expect((await turns()).every((a) => a === 0)).toBe(true);
});
