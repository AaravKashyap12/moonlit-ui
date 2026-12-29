import type { Page } from "@playwright/test";
import { addDays, format, startOfWeek } from "date-fns";
import { enGB } from "date-fns/locale";
import { linkToLine } from "../registry/moonlit/hover-card";
import { expect, open, test } from "./watch";

/*
 * The one idea in each of the parts that open over a page, used the way a reader would.
 * Their pages open them once by themselves, to be seen; that must never take the keyboard.
 */

const keyboardIsFree = (page: Page) => page.evaluate(() => document.activeElement === document.body);

// Safari's engine, driven by a test, says the mouse never moves; the parts rightly ignore a mouse that is still
test.beforeEach(async ({ page, browserName }) => {
  if (browserName !== "webkit") return;
  await page.addInitScript(() => {
    let now = { x: 0, y: 0 };
    let last = now;
    addEventListener("mousemove", (e) => ([last, now] = [now, { x: e.clientX, y: e.clientY }]), true);
    Object.defineProperty(MouseEvent.prototype, "movementX", { get(this: MouseEvent) { return this.clientX - last.x; } });
    Object.defineProperty(MouseEvent.prototype, "movementY", { get(this: MouseEvent) { return this.clientY - last.y; } });
  });
});

test("select: an option is shown in pencil before it is chosen, and inked after", async ({ page }) => {
  await open(page, "/preview/select?state=invoice");
  const total = page.locator("[data-slot=moon-pencil]").last();
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.waitForTimeout(400);
  expect(await keyboardIsFree(page)).toBe(true);
  await page.getByRole("option", { name: /Cotton rag/ }).hover();
  await expect(total).toHaveText("£810.00");
  await expect(total).toHaveAttribute("data-on", "true");
  await page.keyboard.press("Escape");
  await expect(total).toHaveText("£620.00");
  await expect(total).not.toHaveAttribute("data-on", "true");
  // the same by keyboard, and this time it is chosen
  const paper = page.getByRole("combobox", { name: "Paper" });
  await paper.focus();
  await page.keyboard.press("Enter");
  // no hand is quicker than this: the list has the keyboard before the next key comes
  await expect(page.getByRole("option", { name: /Uncoated/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(total).toHaveText("£680.00");
  await page.keyboard.press("Enter");
  await expect(paper).toContainText("Laid");
  await expect(total).toHaveText("£680.00");
  await expect(total).not.toHaveAttribute("data-on", "true");
});

test("combobox: it finishes the word, puts the best match first, and takes a new name", async ({ page }) => {
  await open(page, "/preview/combobox?state=default");
  const field = page.getByRole("combobox", { name: "Client" });
  const line = page.locator("[data-slot=moon-combobox-line]");
  await expect(line).toHaveText("orrery Press");
  expect(await keyboardIsFree(page)).toBe(true);
  await field.click();
  await field.fill("");
  await field.pressSequentially("mar");
  await expect(line).toHaveText("marlow Type Foundry");
  await page.keyboard.press("ArrowRight");
  await expect(field).toHaveValue("marlow Type Foundry");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Marlow Type Foundry");
  await field.fill("");
  await field.pressSequentially("st");
  await expect(page.getByRole("option").first()).toContainText("Studio");
  await expect(line).toHaveCount(0);
  await field.fill("Wren Books");
  await expect(page.getByText("Add Wren Books")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Wren Books");
  await field.fill("wr");
  await expect(page.getByRole("option", { name: /Wren Books/ })).toBeVisible();
});

test("date picker: words ring a day, the arrows move it, Enter inks it", async ({ page }) => {
  await open(page, "/preview/date?state=single");
  const field = page.locator("[data-slot=moon-date-entry]");
  const note = page.locator("[data-slot=moon-date-picker-note]");
  const ring = page.locator("[data-slot=moon-pencil-ring]");
  await expect(field).toHaveValue("next friday");
  await expect(ring).toHaveCount(1);
  expect(await keyboardIsFree(page)).toBe(true);
  const today = new Date();
  const say = (d: Date) => format(d, "PPPP", { locale: enGB });
  const friday = addDays(startOfWeek(addDays(today, 7), { weekStartsOn: 1 }), 4);
  await expect(note).toContainText(say(friday));
  // the line that says how it was read is never under the calendar
  await page.waitForTimeout(500);
  const read = (await note.boundingBox())!;
  const card = (await page.locator("[data-slot=moon-date-picker-popup]").boundingBox())!;
  expect(card.y).toBeGreaterThanOrEqual(read.y + read.height);
  await field.click();
  await field.fill("in 3 weeks");
  await expect(note).toContainText(say(addDays(today, 21)));
  await page.keyboard.press("ArrowDown");
  await expect(note).toContainText(say(addDays(today, 22)));
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue(format(addDays(today, 22), "PP", { locale: enGB }));
  await expect(page.locator("[data-slot=moon-calendar]")).toHaveCount(0);
  await expect(field).toBeFocused();
  await field.fill("yesterday");
  await expect(note).toContainText("isn’t available");
  await expect(ring).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  // a date written out obeys the same limits
  await field.fill("14/12/2020");
  await page.keyboard.press("Enter");
  await expect(note).toContainText("isn’t available");
});

test("dropdown: a row says what happened, and asks before it voids", async ({ page }) => {
  await open(page, "/preview/dropdown?state=default");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.waitForTimeout(400);
  expect(await keyboardIsFree(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  const second = page.getByRole("listitem").nth(1);
  const menu = page.getByRole("menu");
  await second.getByRole("button").click();
  await page.getByRole("menuitem", { name: /Send reminder/ }).click();
  await expect(menu.getByRole("status")).toHaveText("Sent to Harbour");
  await expect(menu).toHaveCount(0);
  await expect(second).toContainText("Reminded");

  await second.getByRole("button").click();
  const row = page.getByRole("menuitem").last();
  // a double click is not a yes
  await row.dblclick();
  await expect(row).toContainText("Press again");
  await expect(second).not.toContainText("Void");
  // going elsewhere takes the question back
  await page.getByRole("menuitem").first().hover();
  await expect(row.locator("[data-now]")).toContainText("Void invoice");
  await row.click();
  await page.waitForTimeout(450);
  await page.keyboard.press("Enter");
  await expect(second).toContainText("Void");
  await expect(menu).toHaveCount(0);
});

test("context menu: the last choice comes back under the pointer", async ({ page }) => {
  await open(page, "/preview/context-menu");
  const rows = page.locator("[data-slot=moon-context-menu-trigger]");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.waitForTimeout(700);
  expect(await keyboardIsFree(page)).toBe(true);
  await page.getByRole("menuitem", { name: /Duplicate/ }).click();
  await expect(rows).toHaveCount(5);
  await expect(page.getByRole("menu")).toHaveCount(0);
  const box = (await rows.nth(3).boundingBox())!;
  const at = { x: box.x + 190, y: box.y + 24 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await expect(page.getByRole("menuitem", { name: /Duplicate/ })).toHaveAttribute("data-highlighted", "");
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[role=menuitem]")?.textContent, at)).toContain("Duplicate");
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(6);
  await expect(page.getByRole("menu")).toHaveCount(0);
  // what bins a thing is never put there
  await page.mouse.click(at.x, at.y, { button: "right" });
  const bin = page.getByRole("menuitem").last();
  await bin.click();
  await page.waitForTimeout(450);
  await bin.click();
  await expect(rows).toHaveCount(5);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.mouse.click(at.x, at.y, { button: "right" });
  await expect(page.getByRole("menuitem", { name: /Duplicate/ })).toHaveAttribute("data-highlighted", "");
});

test("popover: pulled off, it stays; put back, it closes as before", async ({ page }) => {
  await open(page, "/preview/popover?state=setup");
  const panel = page.locator("[data-slot=moon-popover]");
  await expect(panel).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  expect(await keyboardIsFree(page)).toBe(true);
  // the page beside it is drawn from what is set in it
  await panel.getByLabel("Inside").fill("32");
  await expect(page.getByText("Type area 102 × 168 mm")).toBeVisible();
  await page.mouse.click(30, 30);
  await expect(panel).toBeVisible();
  const grip = page.getByRole("button", { name: /Move this panel/ });
  await grip.focus();
  const x = (await panel.boundingBox())!.x;
  await page.keyboard.press("ArrowRight");
  expect((await panel.boundingBox())!.x - x).toBeCloseTo(16, 0);
  // dragged far outside, it stops at the edge
  const g = (await grip.boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(-600, -600, { steps: 4 });
  await page.mouse.up();
  const now = (await panel.boundingBox())!;
  expect(now.x).toBeGreaterThanOrEqual(0);
  expect(now.y).toBeGreaterThanOrEqual(0);
  await grip.press("Home");
  await expect(panel).not.toHaveAttribute("data-loose", "");
  await page.waitForTimeout(700);
  await page.mouse.click(30, 30);
  await expect(panel).toHaveCount(0);
});

test("link preview: it shows the line, and the link goes to it", async ({ page }) => {
  await open(page, "/preview/hovercard?state=prose");
  const line = page.locator("[data-slot=moon-hover-card-line]");
  await expect(line).toContainText("to impart certain qualities to the paper");
  const link = page.getByRole("link", { name: "registration" });
  await link.hover();
  await expect(line.last()).toContainText("there will be no white space");
  await expect(link).toHaveAttribute("href", "https://en.wikipedia.org/wiki/Printing_registration#:~:text=there%20will%20be%20no,images%20in%20the%20print.");
});

test("the address of a line", () => {
  expect(linkToLine("/a", "A well-made, short line")).toBe("/a#:~:text=A%20well%2Dmade%2C%20short%20line");
  expect(linkToLine("/a#part", "Short")).toBe("/a#part:~:text=Short");
});

test("a part that opens by itself never holds the page", async ({ page, browserName, isMobile }) => {
  test.skip(browserName === "webkit" && isMobile, "a phone has no wheel");
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of ["select", "context-menu", "dropdown", "popover", "combobox", "date", "hovercard"]) {
    await open(page, `/components/${id}`);
    await page.waitForTimeout(1500);
    await page.mouse.move(700, 770);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(120);
    }
    expect(await page.evaluate(() => scrollY), id).toBeGreaterThan(250);
    if (["select", "context-menu", "dropdown"].includes(id)) await expect(page.locator("[role=menu], [role=listbox]").filter({ visible: true })).toHaveCount(0);
  }
});
