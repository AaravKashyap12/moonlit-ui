import { expect, keyboardIsFree, open, slowly, test } from "./watch";

test("breadcrumb: the list opens round the crumb, and goes to a neighbour", async ({ page }) => {
  await open(page, "/preview/breadcrumb?state=record");
  const list = page.locator(".moon-breadcrumb-fold");
  await expect(list).toBeVisible();
  await page.waitForTimeout(700);
  await keyboardIsFree(page);
  const off = () => page.evaluate(() => {
    const mid = (el: Element) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      return [b.left, b.top + b.height / 2];
    };
    const [a, b] = [mid(document.querySelector("[data-slot=moon-breadcrumb-page]")!), mid(document.querySelector("[data-here] span")!)];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  });
  await expect.poll(off, "the crumb's own line lies on the crumb").toBeLessThan(1);
  await page.getByRole("menuitem", { name: "INV-2039" }).click();
  await expect(list).toHaveCount(0);
  await expect(page.getByRole("heading")).toHaveText("INV-2039");
  // by keyboard: the next client
  await page.getByRole("button", { name: "Others beside Northfield Studio" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Northfield Studio" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^Okafor Studio, London/)).toBeVisible();
});

test("breadcrumb: however late its list takes the keyboard, the page gives it back", async ({ page }) => {
  // a phone that is busy just then: the list takes it two frames after it has opened
  await slowly(page, 700);
  await page.addInitScript(() => addEventListener("focusin", (e) => (e.target as Element).closest(".moon-breadcrumb-fold") && Object.assign(window, { took: true })));
  await open(page, "/preview/breadcrumb?state=record");
  await expect.poll(() => page.evaluate(() => "took" in window)).toBe(true);
  await keyboardIsFree(page);
});

test.describe("under a finger", () => {
  test.skip(({ browserName }) => browserName === "firefox", "Firefox has no phone to pretend to be");
  test.use({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  test("breadcrumb: the taller lines still lie on the crumb", async ({ page }) => {
    await open(page, "/preview/breadcrumb?state=record");
    const here = page.locator("[data-here]");
    await expect(here).toBeVisible();
    await page.waitForTimeout(700);
    const places = async () => [(await page.locator("[data-slot=moon-breadcrumb-page]").boundingBox())!, (await here.boundingBox())!];
    await expect.poll(async () => { const [a, b] = await places(); return Math.abs(a.y + a.height / 2 - b.y - b.height / 2); }).toBeLessThan(1.5);
    expect((await places())[1].height).toBeGreaterThanOrEqual(44);
  });
});
