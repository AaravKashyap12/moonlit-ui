import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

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
  await page.waitForTimeout(420);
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
  await page.locator(".moon-window-title", { hasText: "Moonrise" }).focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect.poll(async () => { const [a, b] = [await at(page, "To Priya"), await at(page, "Moonrise")]; return b.x - a.x - a.width; }).toBe(8);
  await page.keyboard.press("Enter");
  await expect.poll(async () => { const m = await at(page, "Moonrise"); return Math.round(m.room.width - m.width); }).toBe(16);
  await page.getByRole("button", { name: "Close Moonrise" }).click();
  await expect(win(page, "Moonrise")).toHaveCount(0);
});

test("the edge between two windows changes both, by hand and by key", async ({ page }) => {
  await open(page, "/preview/window?state=side");
  const edge = page.getByRole("separator", { name: "The edge between left and right" });
  const before = [await at(page, "To Priya"), await at(page, "Moonrise")];
  const b = (await edge.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 200);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 90, b.y + 200, { steps: 5 });
  await page.mouse.up();
  const after = [await at(page, "To Priya"), await at(page, "Moonrise")];
  expect(after[0].width - before[0].width).toBeGreaterThan(85);
  expect(before[1].width - after[1].width).toBeGreaterThan(85);
  expect(after[1].x - after[0].x - after[0].width).toBe(8);
  await edge.focus();
  await page.keyboard.press("Enter");
  expect((await at(page, "To Priya")).width).toBe(before[0].width);
  await expect(page.getByRole("separator", { name: "The edge between top right and bottom right" })).toBeVisible();
});
