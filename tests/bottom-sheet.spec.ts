import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

const grip = (page: Page) => page.getByRole("slider");
const top = async (page: Page) => Math.round((await page.locator("[data-slot=moon-sheet]").boundingBox())!.y);

test("a pull on the heading takes it up a stop, and the walk stays in the room left", async ({ page }) => {
  await open(page, "/preview/bottom-sheet");
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Time");
  const head = (await page.locator(".moon-sheet-head").boundingBox())!;
  await page.mouse.move(head.x + 120, head.y + 40);
  await page.mouse.down();
  await page.mouse.move(head.x + 120, head.y - 190, { steps: 8 });
  // placed, not flicked
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Steps");
  // the start of the walk is above the sheet, not under it
  await expect.poll(async () => {
    const pin = (await page.locator("svg g[transform^='translate'] circle").first().boundingBox())!;
    return pin.y + pin.height < (await top(page));
  }).toBe(true);
});

test("the grip by keyboard, and Tab below the fold brings it up", async ({ page, browserName }) => {
  await open(page, "/preview/bottom-sheet?state=half");
  await grip(page).focus();
  await page.keyboard.press("ArrowUp");
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Everything");
  await page.keyboard.press("Home");
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Time");
  // Safari steps through buttons with Option held
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(tab);
  await page.keyboard.press(tab);
  await expect(page.getByRole("button", { name: /Up Net Lane/ })).toBeFocused();
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Steps");
});

test("one scroll carries the sheet up and then its contents", async ({ page, isMobile }) => {
  test.skip(!!isMobile);
  await open(page, "/preview/bottom-sheet?state=half");
  const half = await top(page);
  const box = (await page.locator("[data-slot=moon-sheet-body]").boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 60);
  // as many turns of the wheel as it takes, with a rest between, as a hand has
  await expect(async () => {
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(40);
    }
    await expect(page.getByText("Free, no need to book")).toBeInViewport({ timeout: 700 });
  }).toPass();
  await expect(grip(page)).toHaveAttribute("aria-valuetext", "Everything");
  expect((await page.locator(".moon-sheet-head").boundingBox())!.y).toBeLessThan(half);
});
