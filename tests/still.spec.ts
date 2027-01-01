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

for (const id of ["breadcrumb", "select", "combobox", "dropdown", "tour", "inbox"])
  test(`an example that opens by itself leaves the page where it is: ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await open(page, `/components/${id}`);
    const at = () => page.evaluate(() => Math.round(scrollY));
    await page.mouse.move(1430, 500);
    for (const top of [520, 1040, 1700]) {
      await page.evaluate((to) => scrollTo({ top: to, behavior: "instant" }), top);
      await page.waitForTimeout(150);
      const was = await at();
      const moved: number[] = [];
      for (let i = 0; i < 12; i++) {
        await page.waitForTimeout(200);
        moved.push((await at()) - was);
      }
      expect(Math.max(...moved.map(Math.abs)), `from ${was}: ${moved.join(" ")}`).toBeLessThan(3);
    }
  });
