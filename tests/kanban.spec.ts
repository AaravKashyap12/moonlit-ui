import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

// a trace takes a picture between two moves of the mouse, and a flick becomes a slow drag
test.use({ trace: "off" });

const cards = (page: Page, column: string) => page.getByRole("list", { name: column }).locator(".moon-kanban-grip");
const names = (page: Page, column: string) => cards(page, column).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
/** Picks a card up, and lets go of it while it is moving. On a busy machine that can come out as a slow drag, so the tries go through several speeds. */
let tries = 0;
async function flick(page: Page, card: string, dx: number) {
  const box = (await page.getByRole("button", { name: card, exact: true }).boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + 20;
  const [steps, rest] = [[6, 12], [4, 6], [3, 4], [4, 0], [3, 9]][tries++ % 5];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x + (dx * i) / steps, y);
    if (rest) await page.waitForTimeout(rest);
  }
  await page.mouse.up();
}
test.beforeEach(() => void (tries = 0));

test("a flicked card flies on to another column, and can be brought back", async ({ page }) => {
  // on a busy machine a flick can come out as a slow drag, and the card is put back: it is flicked again
  await expect(async () => {
    await open(page, "/preview/kanban?state=release");
    await flick(page, "Welcome email in five languages", 90);
    await expect.poll(() => names(page, "Done"), { timeout: 1500 }).toContain("Welcome email in five languages");
  }).toPass();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => names(page, "In review")).toEqual(["Welcome email in five languages"]);
  await expect.poll(() => names(page, "Done")).toHaveLength(2);
});

test("a full column sends a card back and says why", async ({ page }) => {
  await expect(async () => {
    // on a new board each time: one thrown too hard goes right over the full column, and into the next
    await open(page, "/preview/kanban?state=own");
    await flick(page, "Post the parcels", 84);
    await expect(page.getByText("Today is full. Finish one of its 2 first.").first()).toBeVisible({ timeout: 1500 });
  }).toPass();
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
