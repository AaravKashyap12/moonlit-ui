import type { Locator, Page } from "@playwright/test";
import { expect, open, test } from "./watch";

const minute = "Minute";
/** The first example opens by itself. The other two don't, and this one is rolled up to begin with. */
const rolled = async (page: Page) => {
  await open(page, "/preview/wheel?state=alarm");
  await expect(page.getByRole("listbox", { name: minute })).toHaveAttribute("data-flat", "");
  await page.getByRole("button", { name: "Roll up" }).click();
  await still(page.getByRole("listbox", { name: minute }).locator('[aria-selected="true"]'));
};
/** Waits until a thing has stopped moving, however long that takes here. */
const still = async (what: Locator) => {
  let was = "";
  await expect.poll(async () => was === (was = JSON.stringify(await what.boundingBox())), { intervals: [120] }).toBe(true);
};

test("any minute in two presses", async ({ page }) => {
  await rolled(page);
  const drum = page.getByRole("listbox", { name: minute });
  const panel = (await page.locator(".moon-wheel-panel").boundingBox())!;
  await page.mouse.click(panel.x + panel.width * 0.75, panel.y + 100);
  await expect(drum).toHaveAttribute("data-flat", "");
  const cell = drum.getByRole("option", { name: "47", exact: true });
  await still(cell);
  // the fifth row, eighth along
  await expect.poll(async () => Math.round((await cell.boundingBox())!.x + (await cell.boundingBox())!.width / 2 - panel.x)).toBe(Math.round(5 + 7.5 * ((panel.width - 10) / 10)));
  await still(cell);
  const at = (await cell.boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await expect(drum).not.toHaveAttribute("data-flat", "");
  await expect(drum.getByRole("option", { name: "47", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("8 h 47 min of sleep")).toBeVisible();
  // the panel kept its size
  expect((await page.locator(".moon-wheel-panel").boundingBox())!.height).toBe(panel.height);
});

test("a flick coasts to a stop on a value, and goes round", async ({ page }) => {
  await rolled(page);
  const drum = page.getByRole("listbox", { name: "Hour" });
  const panel = (await page.locator(".moon-wheel-panel").boundingBox())!;
  const x = panel.x + panel.width * 0.25;
  await page.mouse.move(x, panel.y + 60);
  await page.mouse.down();
  await page.mouse.move(x, panel.y + 134, { steps: 6 });
  // held still, then let go: no throw
  await page.waitForTimeout(160);
  await page.mouse.up();
  await expect(drum.getByRole("option", { name: "05", exact: true })).toHaveAttribute("aria-selected", "true");
  await drum.focus();
  await page.keyboard.press("PageUp");
  await expect(drum.getByRole("option", { name: "19", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("by keyboard: typed, opened, and put back", async ({ page }) => {
  await rolled(page);
  const drum = page.getByRole("listbox", { name: minute });
  const is = (v: string) => expect(drum.getByRole("option", { name: v, exact: true })).toHaveAttribute("aria-selected", "true");
  await drum.focus();
  await page.keyboard.type("45");
  await is("45");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await is("35");
  await page.keyboard.press("ArrowRight");
  await is("36");
  await page.keyboard.press("Escape");
  await is("45");
  await expect(drum).not.toHaveAttribute("data-flat", "");
});

test("31 turns back to 30 when the month is June", async ({ page }) => {
  await open(page, "/preview/wheel?state=birthday");
  await page.getByRole("listbox", { name: "Month" }).focus();
  await page.keyboard.type("jun");
  await expect(page.getByRole("listbox", { name: "Month" }).getByRole("option", { name: "June" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("listbox", { name: "Day" }).getByRole("option", { name: "30", exact: true })).toHaveAttribute("aria-selected", "true");
  // years open in decades, and the panel makes room
  await page.getByRole("listbox", { name: "Year" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await page.locator(".moon-wheel-panel").boundingBox())!.height).toBeGreaterThan(300);
});

test("it opens by itself once, and Show all does the same", async ({ page }) => {
  await open(page, "/preview/wheel?state=alarm");
  const drum = page.getByRole("listbox", { name: minute });
  await expect(drum).toHaveAttribute("data-flat", "");
  await page.getByRole("button", { name: "Roll up" }).click();
  await expect(drum).not.toHaveAttribute("data-flat", "");
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(drum).toHaveAttribute("data-flat", "");
});

test("the 31st comes back when the month has one", async ({ page }) => {
  await open(page, "/preview/wheel?state=birthday");
  await page.getByRole("listbox", { name: "Month" }).focus();
  const day = () => page.getByRole("listbox", { name: "Day" }).evaluate((l) => document.getElementById(l.getAttribute("aria-activedescendant")!)?.textContent);
  await page.keyboard.press("ArrowDown"); // April
  await expect.poll(day).toBe("30");
  await page.keyboard.press("ArrowDown"); // May
  await expect.poll(day).toBe("31");
});
