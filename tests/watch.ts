import { test as base, expect, type Locator, type Page } from "@playwright/test";

/** A page that fails the test if anything on it goes wrong out of sight. */
export const test = base.extend({
  page: async ({ page, browserName }, use) => {
    // Safari's engine, driven by a test, says the mouse never moves; the parts rightly ignore a mouse that is still
    if (browserName === "webkit")
      await page.addInitScript(() => {
        let now = { x: 0, y: 0 };
        let last = now;
        addEventListener("mousemove", (e) => ([last, now] = [now, { x: e.clientX, y: e.clientY }]), true);
        Object.defineProperty(MouseEvent.prototype, "movementX", { get(this: MouseEvent) { return this.clientX - last.x; } });
        Object.defineProperty(MouseEvent.prototype, "movementY", { get(this: MouseEvent) { return this.clientY - last.y; } });
      });
    const wrong: string[] = [];
    // a note some browsers write when a resize takes two passes; nothing has gone wrong
    // and Safari's engine blames "access control" for a sound still loading when the test goes on to the next page
    const left = /[0-9a-f-]{36} due to access control checks/;
    page.on("pageerror", (e) => /ResizeObserver loop/.test(e.message) || left.test(e.message) || wrong.push(e.message));
    page.on("console", (m) => m.type() === "error" && !left.test(m.text()) && wrong.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
    await use(page);
    expect(wrong, "errors on the page").toEqual([]);
  },
});

/** Opens a page and waits until React has taken it over, so the first key pressed is not lost. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await alive(page, "main button, main input, main a, main [tabindex]");
}

/** Waits until React has taken over the first of these there is. Only then do things have all their names, and hear anybody. */
export const alive = (page: Page, what: string) =>
  page.waitForFunction((what) => {
    const el = document.querySelector(what);
    return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
  }, what);

/** Waits until a thing has stopped moving, however long that takes here: it is in one place for five frames running. */
export const still = (what: Locator) =>
  what.evaluate(async (el) => {
    let was = "";
    for (let n = 0; n < 5; ) {
      await new Promise(requestAnimationFrame);
      const { x, y, width, height } = el.getBoundingClientRect();
      const now = [x, y, width, height].join();
      n = now === was ? n + 1 : 0;
      was = now;
    }
  });

/** Some parts open once by themselves, to be seen: that must never take the keyboard, and what does so on the way gives it straight back. */
export const keyboardIsFree = (page: Page) => expect.poll(() => page.evaluate(() => document.activeElement === document.body), "the keyboard is free").toBe(true);

/** As on an old phone: a frame only every so many ms. Said before the page is opened, and window.drawn is how many there have been. */
export const slowly = (page: Page, every: number) =>
  page.addInitScript((every) => {
    const waiting = new Map<number, FrameRequestCallback>();
    let id = 0;
    Object.assign(window, { drawn: 0 });
    window.requestAnimationFrame = (f) => {
      if (!waiting.size)
        setTimeout(() => {
          const now = performance.now(), all = [...waiting.values()];
          waiting.clear();
          (window as unknown as { drawn: number }).drawn++;
          for (const f of all) f(now);
        }, every);
      waiting.set(++id, f);
      return id;
    };
    window.cancelAnimationFrame = (n) => void waiting.delete(n);
  }, every);

/** Presses there, and says what got the press: it must be what lies there, not something that was being dragged before. */
export async function whatIsPressed(page: Page, x: number, y: number) {
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    addEventListener("pointerup", (e) => heard.push((e.target as HTMLElement).dataset?.slot ?? (e.target as HTMLElement).className), true);
  });
  await page.mouse.click(x, y);
  return page.evaluate(() => (window as unknown as { heard: string[] }).heard);
}

/** As on a busy machine: what a page puts off until straight afterwards comes late. Said before the page is opened. */
export const busy = (page: Page) =>
  page.addInitScript(() => {
    const real = window.setTimeout.bind(window);
    window.setTimeout = ((what: TimerHandler, ms?: number, ...rest: unknown[]) => real(what, ms === 0 ? 260 : ms, ...rest)) as typeof window.setTimeout;
  });

/** Drags from one place to another with the mouse, in eight moves, and waits this long after each. */
export async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, wait = 0) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 8, from.y + ((to.y - from.y) * i) / 8);
    if (wait) await page.waitForTimeout(wait);
  }
  await page.mouse.up();
}

export { expect };
