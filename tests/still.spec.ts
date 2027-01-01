import { phone } from "./finger";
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
      const { page, finger, close } = await phone(browser, baseURL, `/components/${id}`);
      await watch(page);
      for (let i = 0; i < 6; i++) {
        await finger.down([376, 640]);
        await finger.to([376, 300], 12);
        await finger.up();
        await page.waitForTimeout(every);
      }
      await page.waitForTimeout(1200);
      expect(await page.evaluate(() => scrollY), "it went down").toBeGreaterThan(700);
      expect(await back(page), "went back up by").toBeLessThan(30);
      await close();
    });

// the trigger at every height of the window, the menu bar over the top of it among them
for (const id of OVER)
  test(`wherever on the screen ${id} is when the reader stops, the page stays there`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 800 });
    for (const top of [-20, 10, 40, 70, 100, 430, 470, 520, 700]) {
      await open(page, `/components/${id}`);
      await page.mouse.move(1430, 500);
      await page.evaluate(([to]) => {
        const e = document.querySelector("[data-slot=moon-select-trigger], main article button[aria-haspopup=menu], main section button[aria-haspopup=menu], [data-slot=moon-context-menu-trigger], [data-slot=moon-breadcrumb]")!;
        scrollBy({ top: e.getBoundingClientRect().top - to!, behavior: "instant" });
      }, [top]);
      const was = await page.evaluate(() => scrollY);
      await page.waitForTimeout(1700);
      expect(Math.abs((await page.evaluate(() => scrollY)) - was), `with it at ${top}`).toBeLessThan(3);
    }
  });

for (const id of OVER)
  test(`${id} opens by itself in its bare preview as well, and on a phone`, async ({ page }) => {
    for (const [width, height] of [[1280, 720], [390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await open(page, `/preview/${id}`);
      await expect(page.locator("[role=listbox], [role=menu]").filter({ visible: true }).first()).toBeVisible();
    }
  });

for (const id of OVER)
  test(`${id} still opens by itself for whoever stays to look`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, `/components/${id}`);
    await expect(page.locator("[role=listbox], [role=menu]").filter({ visible: true }).first()).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

// before it would have opened, as it opens, and after
for (const after of [100, 750, 900, 1400])
  test(`search opened ${after} ms after the last scroll keeps every letter`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await open(page, "/components/select");
    await page.mouse.move(1430, 500);
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(after);
    await page.keyboard.press("ControlOrMeta+k");
    const search = page.getByRole("dialog").locator("input").first();
    await expect(search).toBeFocused();
    await page.keyboard.type("but");
    await page.waitForTimeout(1600);
    await page.keyboard.type("ton");
    await expect(search).toHaveValue("button");
  });

for (const id of OVER)
  test(`Replay, pressed with the mouse, opens ${id} again`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, `/components/${id}`);
    const list = page.locator("[role=listbox], [role=menu]").filter({ visible: true }).first();
    await expect(list).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list).toBeHidden();
    await page.getByRole("button", { name: "Replay" }).first().click();
    await expect(list).toBeVisible();
  });

test("a part that opens by itself never holds the page", async ({ page }) => {
  test.setTimeout(90_000); // eight pages, one after another
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of ["select", "context-menu", "dropdown", "popover", "combobox", "date", "hovercard", "breadcrumb"]) {
    await open(page, `/components/${id}`);
    await page.waitForTimeout(1500);
    await page.mouse.move(700, 770);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(120);
    }
    expect(await page.evaluate(() => scrollY), id).toBeGreaterThan(250);
    if (["select", "context-menu", "dropdown", "breadcrumb"].includes(id)) await expect(page.locator("[role=menu], [role=listbox]").filter({ visible: true })).toHaveCount(0);
  }
});
