import type { Locator, Page } from "@playwright/test";
import { expect, open, test } from "./watch";

test("a tab is chosen, and its page is shown", async ({ page }) => {
  await open(page, "/preview/tabs?state=block");
  await page.getByRole("tab", { name: "Paid" }).click();
  await expect(page.getByRole("tab", { name: "Paid" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("INV-2028")).toBeVisible();
});

/** A finger near the left of something, in Chrome. */
const finger = async (page: Page, on: Locator) => {
  const box = (await on.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: box.x + 60 + x, y: box.y + 18 }] });
  const pull = async (from: number, to: number) => {
    for (let i = 1; i <= 12; i++) {
      await touch("touchMove", from + ((to - from) * i) / 12);
      await page.waitForTimeout(14);
    }
  };
  return { touch, pull };
};

test("tabs: the ink and the page are one piece", async ({ page, browserName }) => {
  await open(page, "/preview/tabs?state=block");
  const active = page.locator("[role=tab][data-active]");
  const strip = page.locator(".moon-tabs-pages");
  const place = () => strip.evaluate((s) => s.scrollLeft / s.clientWidth);
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect.poll(place).toBeCloseTo(3, 1);
  await page.getByRole("textbox").fill("Ring Ines");
  // the ink is taken hold of and pulled two tabs along
  const from = (await page.getByRole("tab", { name: "Notes" }).boundingBox())!;
  const to = (await page.getByRole("tab", { name: "Paid" }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2 + 6, to.y + 12, { steps: 12 });
  expect(await place()).toBeLessThan(1.4);
  await page.mouse.up();
  await expect(active).toHaveText("Paid");
  await expect.poll(place).toBeCloseTo(1, 1);
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Ring Ines");
  // a page that isn't in view can't be reached
  expect(await page.locator("[data-slot=moon-tabs-panel]").evaluateAll((p) => p.map((e) => (e as HTMLElement).inert))).toEqual([true, true, true, false]);

  test.skip(browserName !== "chromium", "only Chrome can be given a finger");
  await page.setViewportSize({ width: 390, height: 700 });
  // turning a phone round takes longer than this
  await page.waitForTimeout(500);
  await expect.poll(place).toBeCloseTo(3, 1);
  // touches one by one: asked for a whole swipe at once, Chrome on Linux doesn't move even a bare box
  const { touch, pull } = await finger(page, strip);
  await touch("touchStart");
  await pull(0, 240);
  await touch("touchEnd");
  await expect(active).toHaveText("People");
  await page.waitForTimeout(700);
  expect(await place()).toBeCloseTo(2, 1);
});

test.describe("a swipe between tabs is the reader's until they let go", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "only Chrome can be given a finger");
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  const start = async (page: Page) => {
    await open(page, "/preview/tabs?state=block");
    const strip = page.locator(".moon-tabs-pages");
    const active = page.locator("[role=tab][data-active]");
    const place = () => strip.evaluate((s) => s.scrollLeft / s.clientWidth);
    await page.getByRole("tab", { name: "Notes" }).click();
    await expect.poll(place).toBeCloseTo(3, 1);
    await page.waitForTimeout(700);
    return { strip, active, place, ...(await finger(page, strip)) };
  };

  test("held still halfway, the page stays in the hand", async ({ page }) => {
    const { active, place, touch, pull } = await start(page);
    await touch("touchStart");
    await pull(0, 230);
    await page.waitForTimeout(100);
    const at = await place();
    expect(at).toBeLessThan(2.5);
    await page.waitForTimeout(700);
    expect(await place()).toBeCloseTo(at, 2);
    await expect(active).toHaveText("Notes");
    await touch("touchEnd");
    await expect(active).toHaveText("People");
    await expect.poll(place).toBeCloseTo(2, 2);
  });

  test("a scrollbar that comes with the taller page doesn't send it back", async ({ page }) => {
    const { strip, active, place, touch, pull } = await start(page);
    await touch("touchStart");
    await pull(0, 150);
    await strip.evaluate((s) => (s.parentElement!.style.width = `${s.clientWidth - 15}px`));
    await pull(150, 240);
    await touch("touchEnd");
    await expect(active).toHaveText("People");
    await expect.poll(place).toBeCloseTo(2, 2);
  });
});
