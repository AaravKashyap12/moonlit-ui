import type { Browser, Page } from "@playwright/test";
import { open } from "./watch";

type Point = readonly [x: number, y: number];
/** A phone, with a finger that can be put down, drawn along and lifted. Real touches, which only Chromium can be given. */
export async function phone(browser: Browser, baseURL: string | undefined, url: string) {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, baseURL });
  const page = await context.newPage();
  const wrong: string[] = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  await open(page, url);
  const line = await context.newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: Point) => line.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
  let here: Point = [0, 0];
  const finger = {
    down: async (at: Point) => {
      here = at;
      await send("touchStart", at);
    },
    to: async (at: Point, steps = 10) => {
      const from = here;
      for (let i = 1; i <= steps; i++) await send("touchMove", [from[0] + ((at[0] - from[0]) * i) / steps, from[1] + ((at[1] - from[1]) * i) / steps]);
      here = at;
    },
    up: () => send("touchEnd"),
  };
  return { page, finger, wrong, close: () => context.close() };
}
/** The middle of something. */
export async function middle(page: Page, selector: string): Promise<[number, number]> {
  const b = (await page.locator(selector).first().boundingBox())!;
  return [b.x + b.width / 2, b.y + b.height / 2];
}
/** Two fingers, one above the other, going from this far apart to that far. */
export async function pinch(page: Page, at: Point, from: number, to: number, lift = true) {
  const line = await page.context().newCDPSession(page);
  const two = (apart: number) => [-1, 1].map((s, id) => ({ x: at[0], y: at[1] + (s * apart) / 2, id }));
  await line.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(from) });
  for (let i = 1; i <= 12; i++) await line.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(from + ((to - from) * i) / 12) });
  if (lift) await line.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
