import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

const cards = (page: Page, column: string) => page.getByRole("list", { name: column }).locator(".moon-kanban-grip");
const names = (page: Page, column: string) => cards(page, column).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
/**
 * Picks a card up, and lets go of it while it is moving. It is done inside the page: sent one by one from
 * outside, the moves arrive slowly on a busy machine, and a flick turns into a drag. And each is marked with when
 * the hand was there, as a browser does it, and not with when the page was done with the one before.
 */
async function flick(page: Page, card: string, dx: number, every = 8) {
  await page.getByRole("button", { name: card, exact: true }).evaluate(async (grip, [dx, every]) => {
    const box = grip.getBoundingClientRect();
    const [x, y] = [box.x + box.width / 2, box.y + 20];
    const start = performance.now();
    /** The hand, this many ms after it took hold: it goes at a steady speed. */
    const send = (on: EventTarget, type: string, now: number) => {
      const e = new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "mouse", button: 0, clientX: x + (dx * now) / 90, clientY: y });
      Object.defineProperty(e, "timeStamp", { value: start + now });
      on.dispatchEvent(e);
    };
    send(grip, "pointerdown", 0);
    // where it would be by now, however late "now" is
    let now = 0;
    for (; now < 90; now = performance.now() - start) {
      send(window, "pointermove", now);
      await new Promise((done) => setTimeout(done, every));
    }
    // a browser that is behind sends the last two at once
    for (const [type, at] of [["pointermove", now - 2], ["pointermove", now], ["pointerup", now]] as const) send(window, type, at);
  }, [dx, every] as const);
}

test("a flicked card flies on to another column, and can be brought back", async ({ page }) => {
  await open(page, "/preview/kanban?state=release");
  await flick(page, "Welcome email in five languages", 90);
  await expect.poll(() => names(page, "Done")).toContain("Welcome email in five languages");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => names(page, "In review")).toEqual(["Welcome email in five languages"]);
  await expect.poll(() => names(page, "Done")).toHaveLength(2);
});

test("a flick is one on a slow phone as well, where the finger is heard of only now and then", async ({ page }) => {
  await open(page, "/preview/kanban?state=release");
  await flick(page, "Welcome email in five languages", 90, 95);
  await expect.poll(() => names(page, "Done")).toContain("Welcome email in five languages");
});

test("a full column sends a card back and says why", async ({ page }) => {
  await open(page, "/preview/kanban?state=own");
  await flick(page, "Post the parcels", 84);
  await expect(page.getByText("Today is full. Finish one of its 2 first.").first()).toBeVisible();
  await expect.poll(() => names(page, "To do")).toHaveLength(2);
  expect(await names(page, "Today")).toHaveLength(2);
});

test("a whole move by keyboard, keeping the focus", async ({ page }) => {
  await open(page, "/preview/kanban?state=release");
  const card = page.getByRole("button", { name: "Let people choose quiet hours", exact: true });
  await card.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: "Export keeps the last row", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect.poll(() => names(page, "Doing")).toEqual(["Search as you type", "Let people choose quiet hours", "Retry failed payments once"]);
  await expect(card).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect.poll(() => names(page, "Doing")).toHaveLength(3);
  await expect(card).toBeFocused();
});

test("a long column scrolls by itself, and then the page goes on", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 420 });
  await open(page, "/preview/kanban?state=tall");
  // the page that shows one part alone never scrolls, so here it is let
  await page.addStyleTag({ content: "html { overflow: auto !important }" });
  const list = page.getByRole("list", { name: "Next" });
  const box = (await list.boundingBox())!;
  await page.mouse.move(box.x + 40, Math.min(380, box.y + 90));
  for (let i = 0; i < 14; i++) await page.mouse.wheel(0, 120);
  await expect.poll(() => list.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(2);
  // Firefox waits a second and a half before it lets the page have the wheel; the others do so at once
  await expect(async () => {
    await page.waitForTimeout(1700);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 800 }).toBeGreaterThan(20);
  }).toPass({ timeout: 9000 });
  // by keyboard, a card out of sight is brought in and can still be carried across
  await page.getByRole("button", { name: "Show what changed since Monday", exact: true }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect.poll(() => names(page, "Doing")).toContain("Show what changed since Monday");
});

test("a card is moved from its own menu, as on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "/preview/kanban?state=release");
  await page.getByRole("button", { name: "Move Export keeps the last row" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("Move to");
  await menu.getByRole("menuitem", { name: /In review/ }).click();
  await expect.poll(() => names(page, "In review")).toContain("Export keeps the last row");
  await expect.poll(() => names(page, "Next")).toHaveLength(2);
});

test("a board with more to one side fades there", async ({ page }) => {
  await page.setViewportSize({ width: 808, height: 700 });
  await open(page, "/preview/kanban?state=release");
  const board = page.locator(".moon-kanban-board");
  await expect(board).toHaveAttribute("data-after", "");
  await expect(board).not.toHaveAttribute("data-before", "");
  await board.evaluate((b) => b.scrollTo(9999, 0));
  await expect(board).toHaveAttribute("data-before", "");
  await expect(board).not.toHaveAttribute("data-after", "");
});
