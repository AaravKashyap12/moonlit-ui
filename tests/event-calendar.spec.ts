import { busy, drag, expect, open, test } from "./watch";

test("the one with somebody missing is marked, and moved to the nearest day that suits", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  const words = page.locator(".moon-events-foot p");
  await expect(words).toHaveText("Print review on Tue 12 Jan has somebody missing: Priya is away.");
  await page.getByRole("button", { name: "Move it to Thu 14 Jan" }).click();
  await expect(words).toHaveText("Print review is now Thu 14 Jan.");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Print review ?, Tuesday,? 12 January/ })).toBeVisible();
});

test("dragging one, the days answer", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  await page.waitForTimeout(400);
  const event = page.getByRole("button", { name: /^Print review/ });
  const box = (await event.boundingBox())!;
  const col = (await page.locator(".moon-events-grid").boundingBox())!.width / 7;
  await page.mouse.move(box.x + 30, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 30 + col, box.y + 20, { steps: 5 });
  await expect(page.locator(".moon-events-foot p")).toHaveText("Wed 13 Jan: Priya is away.");
  await page.mouse.move(box.x + 30 + col * 3, box.y + 20, { steps: 5 });
  await expect(page.locator(".moon-events-foot p")).toHaveText("Fri 15 Jan suits everybody.");
  await page.mouse.up();
  await expect(page.getByRole("button", { name: /^Print review ?, Friday,? 15 January/ })).toBeVisible();
});

test("by keyboard: picked up, asked about, put down, or left", async ({ page }) => {
  await open(page, "/preview/event-calendar?state=month");
  const event = page.getByRole("button", { name: /^Print review/ });
  await event.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Tuesday,? 12 January: Priya is away/ })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("button", { name: /Thursday,? 14 January: suits everybody/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(event).toBeFocused();
  await expect(event).toHaveAccessibleName(/12 January/);
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(event).toHaveAccessibleName(/Monday,? 18 January/);
  await expect(event).toBeFocused();
});

test("on a phone, from the list under the month", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await open(page, "/preview/event-calendar?state=month");
  await page.getByRole("button", { name: /Print review/ }).click();
  await page.getByRole("button", { name: /Monday,? 18 January: suits everybody/ }).click();
  await expect(page.locator(".moon-events-foot p")).toHaveText("Print review is now Mon 18 Jan.");
});

test("let go, it settles from the hand and never from the day it came from", async ({ page }) => {
  await page.setViewportSize({ width: 808, height: 760 });
  await open(page, "/preview/event-calendar?state=month");
  await page.waitForTimeout(400);
  const grid = (await page.locator(".moon-events-grid").boundingBox())!;
  const col = grid.width / 7;
  const event = page.locator(".moon-events-event").filter({ has: page.locator("span.truncate", { hasText: /^Print review$/ }) });
  /** Carries it by so many days and so far down, lets it go, and says where it was in every frame after that. */
  const drop = async (days: number, down: number) => {
    const box = (await event.boundingBox())!;
    await page.mouse.move(box.x + 30, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + 30 + col * days, box.y + 8 + down, { steps: 8 });
    await page.waitForTimeout(120);
    const hand = (await page.locator(".moon-events-carried").boundingBox())!;
    await event.evaluate((el) => {
      const seen: number[][] = ((window as unknown as { seen: number[][] }).seen = []);
      const look = () => {
        const r = el.getBoundingClientRect();
        seen.push([r.x, r.y, r.width, r.height]);
        if (seen.length < 400) requestAnimationFrame(look);
      };
      addEventListener("pointerup", () => requestAnimationFrame(look), { once: true, capture: true });
    });
    await page.mouse.up();
    // until it lies still: seen in one place for ten frames, and no longer on its way
    await page.waitForFunction(() => {
      const last = (window as unknown as { seen: number[][] }).seen.slice(-10);
      return last.length === 10 && last.every((r) => r.every((v, i) => v === last[0]![i])) && !document.querySelector(".moon-events-event[data-landing]");
    });
    const way = await page.evaluate(() => (window as unknown as { seen: number[][] }).seen);
    return { from: box, hand, way, to: (await event.boundingBox())! };
  };
  const near = (a: number[], b: { x: number; y: number; width: number; height: number }, by: number) => [b.x, b.y, b.width, b.height].every((v, i) => Math.abs(a[i]! - v) <= by);

  // to Friday: the first thing seen is what was in the hand, and from there it only comes closer
  const far = await drop(3, 14);
  expect(new Set(far.way.map(String)).size, "it is seen on its way").toBeGreaterThan(1);
  expect(near(far.way[0]!, far.hand, 3), `first seen at ${far.way[0]}, let go at ${Object.values(far.hand)}`).toBe(true);
  const reach = Math.hypot(far.hand.x - far.to.x, far.hand.y - far.to.y) + 6;
  for (const [x, y] of far.way) expect(Math.hypot(x! - far.to.x, y! - far.to.y), "on its way to Friday").toBeLessThanOrEqual(reach);
  expect(Math.abs(far.to.x - far.from.x - col * 3)).toBeLessThan(2);

  // on a Sunday, which is shut, it goes back, and that from the hand as well
  const back = await drop(2, 6);
  expect(back.hand.x + back.hand.width, "in the hand its name is whole, at the edge as well").toBeLessThanOrEqual(grid.x + grid.width);
  expect(near(back.way[0]!, back.hand, 3), `first seen at ${back.way[0]}, let go at ${Object.values(back.hand)}`).toBe(true);
  expect(Math.abs(back.to.x - back.from.x)).toBeLessThan(2);
  await expect(page.locator(".moon-events-event[data-landing]")).toHaveCount(0);
});

test("a second drag begun before the first is quite over is not lost", async ({ page }) => {
  await busy(page);
  await page.setViewportSize({ width: 808, height: 760 });
  await open(page, "/preview/event-calendar?state=month");
  await page.waitForTimeout(400);
  const col = (await page.locator(".moon-events-grid").first().boundingBox())!.width / 7;
  const bar = async (name: RegExp) => (await page.getByRole("button", { name }).boundingBox())!;
  const [review, stock] = [await bar(/^Print review/), await bar(/^Stock count/)];
  await drag(page, { x: review.x + 30, y: review.y + 8 }, { x: review.x + 30 + col * 3, y: review.y + 8 });
  await drag(page, { x: stock.x + 30, y: stock.y + 8 }, { x: stock.x + 30 + col * 2, y: stock.y + 8 }, 50);
  await expect(page.locator(".moon-events-foot p")).toHaveText("Stock count is now Fri 8 Jan.");
});
