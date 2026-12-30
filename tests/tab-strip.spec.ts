import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const cell = (page: Page, id: string) => page.locator(`[data-tab="${id}"]`);
const inside = async (page: Page, id: string) => {
  const [a, b] = await Promise.all([cell(page, id).boundingBox(), page.locator(".moon-strip-list").boundingBox()]);
  return a!.x >= b!.x - 2 && a!.x + a!.width <= b!.x + b!.width + 2;
};

test("tabs that don’t fit wait in a pile, and choosing one brings it out", async ({ page }) => {
  await open(page, "/preview/tab-strip");
  await expect(cell(page, "ink")).toHaveAttribute("data-piled", "before");
  await expect(cell(page, "shared")).toHaveAttribute("data-piled", "after");
  // even the furthest is still on the strip
  expect(await inside(page, "ink")).toBe(true);
  expect(await inside(page, "shared")).toBe(true);
  const tab = page.getByRole("tab", { name: /Quiet hours/ });
  await tab.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Shared drafts" })).toBeVisible();
  await expect(cell(page, "shared")).toHaveAttribute("data-piled", "");
  await expect(cell(page, "quiet")).toHaveAttribute("data-piled", "before");
});

test("a wheel moves the strip, and a tab can be dragged past its neighbour", async ({ page }) => {
  await open(page, "/preview/tab-strip");
  const list = (await page.locator(".moon-strip-list").boundingBox())!;
  await page.mouse.move(list.x + 300, list.y + 15);
  await page.mouse.wheel(0, -2000);
  await expect(cell(page, "ink")).toHaveAttribute("data-piled", "");
  await expect.poll(async () => Math.round((await cell(page, "ink").boundingBox())!.x - list.x)).toBe(0);
  const wide = (await cell(page, "ink").boundingBox())!.width;
  await page.mouse.move(list.x + 40, list.y + 15);
  await page.mouse.down();
  await page.mouse.move(list.x + 40 + wide * 1.1, list.y + 15, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator("[data-tab]").first()).toHaveAttribute("data-tab", "folds");
});

test("shut, move and add by keyboard", async ({ page }) => {
  await open(page, "/preview/tab-strip?state=few");
  const search = page.getByRole("tab", { name: /Faster search/ });
  await search.focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(page.locator("[data-tab]").first()).toHaveAttribute("data-tab", "search");
  await expect(search).toBeFocused();
  await page.keyboard.press("Delete");
  await expect(search).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /The first proof.*not saved/ })).toBeFocused();
  await page.getByRole("button", { name: "New note" }).click();
  await expect(page.getByRole("heading", { name: "New note" })).toBeVisible();
});

test("a finger slides the strip, and after a short hold it moves the tab", async ({ page }) => {
  await open(page, "/preview/tab-strip?state=few");
  const from = (await cell(page, "proof").boundingBox())!;
  const finger = (steps: [type: string, x: number][]) =>
    page.evaluate(
      ([steps, y]) => {
        const el = document.elementFromPoint(steps[0][1], y)!;
        for (const [type, x] of steps) (type === "pointerdown" ? el : window).dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: "touch", clientX: x, clientY: y, isPrimary: true }));
      },
      [steps, from.y + from.height / 2] as const,
    );
  const x = from.x + 40;
  await finger([["pointerdown", x]]);
  await page.waitForTimeout(420);
  await expect(cell(page, "proof")).toHaveAttribute("data-taken", "");
  await finger([["pointermove", x + 60], ["pointermove", x + from.width * 1.1], ["pointerup", x + from.width * 1.1]]);
  await expect(page.locator("[data-tab]").first()).toHaveAttribute("data-tab", "search");
});
