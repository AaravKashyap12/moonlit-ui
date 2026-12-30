import { expect, open, test } from "./watch";

test("the cut moves, and facing it gives a plain chart that can be read", async ({ page }) => {
  await open(page, "/preview/surface?state=whole");
  await page.waitForTimeout(1200);
  const cut = page.getByRole("slider", { name: "Cut at" });
  await expect(cut).toHaveAttribute("aria-valuetext", "Sun");
  const bar = (await cut.boundingBox())!;
  await page.mouse.click(bar.x + (bar.width * 4.5) / 7, bar.y + 16);
  await expect(cut).toHaveAttribute("aria-valuetext", "Fri");
  await page.getByRole("button", { name: "Look straight at it" }).click();
  await expect(page.locator(".moon-surface-land")).toHaveCount(0, { timeout: 4000 }); // nothing left behind the face
  await expect(page.locator(".moon-plot-tick").last()).toHaveCSS("opacity", "1");
  const plot = page.getByRole("slider", { name: /People in the shop/ });
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + ((box.width - 40) * 17) / 23, box.y + 160);
  await expect(plot).toHaveAttribute("aria-valuetext", /^Fri, 17:00: 2\d\d$/);
});

test("by keyboard: read, cut, and turn it", async ({ page }) => {
  await open(page, "/preview/surface?state=cut");
  const plot = page.getByRole("slider", { name: /People in the shop/ });
  await plot.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Home");
  await expect(plot).toHaveAttribute("aria-valuetext", /^Fri, 00:00/);
  await page.keyboard.press("ArrowUp");
  await expect(plot).toHaveAttribute("aria-valuetext", /^Thu/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Step back" })).toHaveAttribute("aria-pressed", "true");
});
