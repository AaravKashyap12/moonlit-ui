import { expect, open, test } from "./watch";

const drag = async (page: import("@playwright/test").Page, share: number, { steps = 24, pause = 20, let: go = true } = {}) => {
  const k = (await page.getByRole("slider").boundingBox())!;
  const t = (await page.locator(".moon-swipe-track").boundingBox())!;
  const [x, y] = [k.x + k.width / 2, k.y + k.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x + ((t.width - k.width - 8) * share * i) / steps, y);
    if (pause) await page.waitForTimeout(pause);
  }
  if (go) await page.mouse.up();
};

test("happens when it is let go at the end, and not before", async ({ page }) => {
  await open(page, "/preview/swipe?state=pay");
  const part = page.locator(".moon-swipe");
  await drag(page, 1, { let: false });
  await expect(part).toHaveAttribute("data-state", "open");
  await expect(page.locator(".moon-swipe-note")).toContainText("Let go to pay");
  await expect(page.locator(".moon-swipe-facts > div[data-seen]")).toHaveCount(3);
  await page.mouse.up();
  await expect(part).toHaveAttribute("data-state", "done");
  await expect(page.locator(".moon-swipe-note")).toContainText("Paid, just now");
});

test("a flick or half a slide does nothing", async ({ page }) => {
  // the clock is stopped for the flick, so that a slow machine can't make a slide of it
  await page.clock.install();
  await open(page, "/preview/swipe?state=pay");
  const part = page.locator(".moon-swipe");
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await drag(page, 1, { steps: 3, pause: 0 });
  await page.clock.resume();
  await expect(part).toHaveAttribute("data-state", "closed");
  await drag(page, 0.6);
  await expect(part).toHaveAttribute("data-state", "closed");
  await expect.poll(() => page.locator(".moon-swipe-track").evaluate((el) => Number((el as HTMLElement).style.getPropertyValue("--at")))).toBe(0);
});

test("by keyboard it reads each fact, and closes again if it fails", async ({ page }) => {
  await open(page, "/preview/swipe?state=fails");
  const knob = page.getByRole("slider", { name: "Slide to pay £1,250" });
  await knob.focus();
  for (const says of ["To: Ines Moreau", "Leaves you: £2,570.40", "Let go to pay"]) {
    await page.keyboard.press("Enter");
    await expect(knob).toHaveAttribute("aria-valuetext", says);
  }
  await page.keyboard.press("Enter");
  await expect(page.locator(".moon-swipe-note")).toContainText("The bank said no.");
  await expect(knob).toHaveAttribute("aria-valuetext", "Closed");
});
