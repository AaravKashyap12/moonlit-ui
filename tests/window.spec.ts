import type { Page } from "@playwright/test";
import { makeRoom, type Box } from "../registry/moonlit/make-room";
import { inkOn, OKLCH } from "./ink";
import { expect, open, sound, test } from "./look";
import { still } from "./watch";

test.use({ actionTimeout: 5000 });
const win = (page: Page, name: string) => page.getByRole("region", { name });
const at = async (page: Page, name: string) => {
  const [w, r] = await Promise.all([win(page, name).boundingBox(), page.locator("[data-slot=moon-room]").boundingBox()]);
  return { x: Math.round(w!.x - r!.x), y: Math.round(w!.y - r!.y), width: Math.round(w!.width), height: Math.round(w!.height), room: r! };
};

test("the place it will land is drawn, and that is where it goes", async ({ page }) => {
  await open(page, "/preview/window");
  const from = await at(page, "To Priya");
  const { room } = from;
  const [x, y] = [room.x + from.x + 60, room.y + from.y + 18];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(room.x + room.width - 8, room.y + room.height / 2, { steps: 10 });
  const landing = page.locator(".moon-room-landing");
  await expect(landing).toHaveText("Right side");
  await still(landing);
  const drawn = (await landing.boundingBox())!;
  await page.mouse.up();
  await expect.poll(async () => (await at(page, "To Priya")).width).toBe(Math.round(drawn.width));
  // it glides there: on a slow machine the last pixels take a moment
  await expect.poll(async () => Math.abs((await at(page, "To Priya")).x + room.x - drawn.x)).toBeLessThan(2);
  const there = await at(page, "To Priya");
  // and off again, with its own size
  await page.mouse.move(room.x + there.x + 60, room.y + there.y + 18);
  await page.mouse.down();
  await page.mouse.move(room.x + 300, room.y + 200, { steps: 6 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(async () => (await at(page, "To Priya")).width).toBe(from.width);
});

test("it can’t be left half out of the room", async ({ page }) => {
  await open(page, "/preview/window");
  const from = await at(page, "Tides today");
  const { room } = from;
  await page.mouse.move(room.x + from.x + 200, room.y + from.y + 18);
  await page.mouse.down();
  await page.mouse.move(room.x + 60, room.y + 200, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(async () => (await at(page, "Tides today")).x).toBeGreaterThanOrEqual(8);
});

test("by keyboard, and one takes what the other leaves", async ({ page }) => {
  await open(page, "/preview/window");
  const letter = page.locator(".moon-window-title", { hasText: "To Priya" });
  await letter.focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect.poll(async () => (await at(page, "To Priya")).x).toBe(8);
  await page.locator(".moon-window-title", { hasText: "The hare" }).focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect.poll(async () => { const [a, b] = [await at(page, "To Priya"), await at(page, "The hare")]; return b.x - a.x - a.width; }).toBe(8);
  await page.keyboard.press("Enter");
  await expect.poll(async () => { const m = await at(page, "The hare"); return Math.round(m.room.width - m.width); }).toBe(16);
  await page.getByRole("button", { name: "Close The hare" }).click();
  await expect(win(page, "The hare")).toHaveCount(0);
});

test("the edge between two windows changes both, by hand and by key", async ({ page }) => {
  await open(page, "/preview/window?state=side");
  const edge = page.getByRole("separator", { name: "The edge between left and right" });
  const before = [await at(page, "To Priya"), await at(page, "The hare")];
  const b = (await edge.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 200);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 90, b.y + 200, { steps: 5 });
  await page.mouse.up();
  const after = [await at(page, "To Priya"), await at(page, "The hare")];
  expect(after[0].width - before[0].width).toBeGreaterThan(85);
  expect(before[1].width - after[1].width).toBeGreaterThan(85);
  expect(after[1].x - after[0].x - after[0].width).toBe(8);
  await edge.focus();
  await page.keyboard.press("Enter");
  expect((await at(page, "To Priya")).width).toBe(before[0].width);
  await expect(page.getByRole("separator", { name: "The edge between top right and bottom right" })).toBeVisible();
});

/** Which two of them lie on one another. */
const covered = (page: Page) =>
  page.locator("[data-slot=moon-window]").evaluateAll((all) => {
    const boxes = all.map((el) => [el.querySelector(".moon-window-title")!.textContent, el.getBoundingClientRect()] as const);
    return boxes.flatMap(([a, p], i) => boxes.slice(i + 1).filter(([, q]) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1).map(([b]) => `${a} and ${b}`));
  });
const hold = async (page: Page, name: string) => {
  const b = (await page.locator(".moon-window-bar", { hasText: name }).boundingBox())!;
  await page.mouse.move(b.x + 110, b.y + 16);
  await page.mouse.down();
  return [b.x + 110, b.y + 16] as const;
};

test("put down on another, that one makes room, and goes back if you change your mind", async ({ page }) => {
  await open(page, "/preview/window");
  expect(await covered(page)).toEqual([]);
  const was = await at(page, "To Priya");
  const [x, y] = await hold(page, "The hare");
  await page.mouse.move(x - 260, y + 10, { steps: 12 });
  // it has moved over before the other one is put down
  await expect.poll(() => covered(page)).toEqual([]);
  await page.waitForTimeout(700);
  const moved = await at(page, "To Priya");
  expect(Math.hypot(moved.x - was.x, moved.y - was.y)).toBeGreaterThan(100);
  // and a hand that trembles doesn't send it somewhere else again
  for (const by of [3, -3, 2, -2]) await page.mouse.move(x - 260 + by, y + 10 + by);
  await page.waitForTimeout(700);
  const still = await at(page, "To Priya");
  expect(Math.hypot(still.x - moved.x, still.y - moved.y)).toBeLessThan(12);
  await page.mouse.move(x, y, { steps: 12 });
  await expect.poll(async () => { const now = await at(page, "To Priya"); return Math.abs(now.x - was.x) + Math.abs(now.y - was.y) + Math.abs(now.width - was.width); }).toBeLessThan(2);
  await page.mouse.move(x - 260, y + 10, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(() => covered(page)).toEqual([]);
});

test("a side is shared when that is the only way for all of them to have a place", async ({ page }) => {
  await open(page, "/preview/window");
  for (const [name, key] of [["To Priya", "Alt+ArrowLeft"], ["The hare", "Alt+ArrowRight"]] as const) {
    await page.locator(".moon-window-title", { hasText: name }).focus();
    await page.keyboard.press(key);
    await expect.poll(() => covered(page)).toEqual([]);
  }
  await expect(win(page, "The hare").getByRole("status")).toHaveText("Top right");
});

test("a paper has its shade, however the colours are written", async ({ page }) => {
  await open(page, "/preview/window?state=loose");
  const paper = (await win(page, "The hare").boundingBox())!;
  const shade = { x: paper.x + paper.width + 1, y: paper.y + 40, width: 2, height: paper.height - 60 };
  for (const colours of ["ours", OKLCH]) {
    if (colours !== "ours") await page.addStyleTag({ content: colours });
    const ink = await inkOn(page, shade);
    expect(ink, "there are lines").toBeGreaterThan(0.1);
    expect(ink, "and paper between them").toBeLessThan(0.4);
  }
});

test("papers that share a room stand on whole pixels", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "/preview/window?state=loose");
  const places = await page.locator(".moon-window").evaluateAll((all) => all.map((w) => [...getComputedStyle(w).translate.split(" "), getComputedStyle(w).width, getComputedStyle(w).height].map(parseFloat)));
  expect(places).toHaveLength(3);
  for (const n of places.flat()) expect(n).toBe(Math.round(n));
});

test("on a phone they stand one under another", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const state of ["loose", "side"]) {
    await open(page, `/preview/window?state=${state}`);
    await expect.poll(() => covered(page), state).toEqual([]);
    await expect(page.locator("[data-slot=moon-window]")).toHaveCount(3);
  }
});

test("room is made with as little moving about as will do", () => {
  const table = { width: 800, height: 500, gap: 8, least: { width: 200, height: 130 } };
  const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
  // nobody in the way: nobody moves
  expect(makeRoom(table, [box(8, 8, 200, 200)], [["a", box(400, 8, 200, 200)]])!.get("a")).toEqual(box(400, 8, 200, 200));
  // ten pixels in the way: eighteen to the right, with the space between them
  expect(makeRoom(table, [box(8, 8, 300, 200)], [["a", box(298, 8, 300, 200)]])!.get("a")).toEqual(box(316, 8, 300, 200));
  // what gives way to one may push the next along
  const two = makeRoom(table, [box(8, 8, 250, 484)], [["a", box(200, 8, 250, 484)], ["b", box(470, 8, 250, 484)]])!;
  expect([two.get("a")!.x, two.get("b")!.x]).toEqual([266, 524]);
  // and there is no room for two on a table that is full
  expect(makeRoom(table, [box(8, 8, 784, 484)], [["a", box(8, 8, 200, 200)]])).toBeNull();
});

sound("window", ["loose", "side"]);
