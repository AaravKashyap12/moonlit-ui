import { expect, open, test } from "./watch";

/* The page belongs to whoever is reading it: nothing on it may move it by itself. */

test("a hand that carries a card past the top of the window leaves the page where it is, and a reader's own doesn't", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await open(page, "/preview/kanban");
  // room to scroll, and the board half past the top
  await page.evaluate(() => {
    document.documentElement.style.overflow = "auto";
    document.body.style.padding = "900px 0";
    scrollTo(0, 960);
  });
  const at = () => page.evaluate(() => Math.round(scrollY));
  const start = await at();
  const card = page.locator(".moon-kanban-grip").nth(1);
  // what the hands on the front page send: the same events, and nobody's
  await card.evaluate(async (el) => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2;
    const say = (type: string, on: EventTarget, y: number) => on.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "mouse", clientX: x, clientY: y, button: 0, buttons: 1 }));
    say("pointerdown", el, r.top + 10);
    for (let i = 1; i <= 8; i++) {
      say("pointermove", el, r.top + 10 + (4 - r.top - 10) * (i / 8));
      await new Promise((ok) => setTimeout(ok, 30));
    }
    await new Promise((ok) => setTimeout(ok, 700));
    say("pointerup", window, 4);
  });
  expect(await at(), "the page after the hand").toBe(start);
  // the reader's own hand may take the page along
  const box = (await page.locator(".moon-kanban-grip").nth(1).boundingBox())!;
  await page.mouse.move(box.x + 40, Math.max(60, box.y + 12));
  await page.mouse.down();
  await page.mouse.move(box.x + 46, 40, { steps: 4 });
  await page.mouse.move(box.x + 48, 4, { steps: 4 });
  await expect.poll(at).toBeLessThan(start - 40);
  await page.mouse.up();
});

/** Every place the page was at, as it is drawn, in the order it was there. */
const watch = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const w = window as unknown as { went: number[] };
    w.went = [scrollY];
    const look = () => (scrollY !== w.went.at(-1) && w.went.push(scrollY), requestAnimationFrame(look));
    look();
  });
/** How far the page ever went back up, while the reader was only going down. */
const back = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { went: number[] }).went.reduce((most, y, i, all) => Math.max(most, i ? all[i - 1]! - y : 0), 0));

const OVER = ["breadcrumb", "select", "dropdown", "context-menu"];

for (const id of OVER)
  for (const [how, every] of [["PageDown", 600], ["PageDown", 1000], ["Space", 800], ["wheel", 350]] as const)
    test(`read down by ${how} every ${every} ms, ${id} never pulls the page back up`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 800 });
      await open(page, `/components/${id}`);
      await page.mouse.move(1430, 500);
      await watch(page);
      for (let i = 0; i < 6; i++) {
        if (how === "wheel") await page.mouse.wheel(0, 260);
        else await page.keyboard.press(how);
        await page.waitForTimeout(every);
      }
      await page.waitForTimeout(1200);
      expect(await page.evaluate(() => scrollY), "it went down").toBeGreaterThan(700);
      expect(await back(page), "went back up by").toBeLessThan(3);
    });

for (const id of OVER)
  for (const every of [550, 900])
    test(`flicked down with a finger every ${every} ms, ${id} never pulls the page back up`, async ({ browser, baseURL, browserName }) => {
      test.skip(browserName !== "chromium", "only Chromium can be given a real finger");
      const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await open(page, `/components/${id}`);
      const finger = await context.newCDPSession(page);
      await watch(page);
      for (let i = 0; i < 6; i++) {
        await finger.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -260, speed: 1800, gestureSourceType: "touch" });
        await page.waitForTimeout(every);
      }
      await page.waitForTimeout(1200);
      expect(await page.evaluate(() => scrollY), "it went down").toBeGreaterThan(700);
      expect(await back(page), "went back up by").toBeLessThan(30);
      await context.close();
    });

for (const id of OVER)
  test(`${id} still opens by itself for whoever stays to look`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, `/components/${id}`);
    await expect(page.locator("[role=listbox], [role=menu]").filter({ visible: true }).first()).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
