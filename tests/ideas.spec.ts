import type { Locator, Page } from "@playwright/test";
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
  // and let go back inside: Firefox, driven by a test, never reports a button let go outside its window (the next test)
  await page.mouse.move(6, 6);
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

test("a drag that is let go where nobody hears it doesn't stick to the mouse", async ({ page }) => {
  await open(page, "/preview/popover?state=setup");
  const panel = page.locator("[data-slot=moon-popover]");
  await expect(panel).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  const g = (await page.getByRole("button", { name: /Move this panel/ }).boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(g.x + g.width / 2 + 30, g.y + 20, { steps: 3 });
  // the release is lost: the page only sees the mouse come back with no button down
  await page.evaluate(() => addEventListener("pointerup", (e) => e.stopImmediatePropagation(), { capture: true, once: true }));
  await page.mouse.up();
  const before = (await panel.boundingBox())!;
  await page.mouse.move(80, 300, { steps: 6 });
  const after = (await panel.boundingBox())!;
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(2);
});

test("let go outside the window, a drag gives the mouse back", async ({ page }) => {
  // what is pressed next must get the press, not the thing that was being dragged
  const heard = () => page.evaluate(() => (window as unknown as { heard: string[] }).heard.splice(0));
  const listen = () =>
    page.evaluate(() => {
      const list: string[] = ((window as unknown as { heard: string[] }).heard = []);
      addEventListener("pointerup", (e) => list.push((e.target as HTMLElement).dataset?.slot ?? (e.target as HTMLElement).className), true);
    });
  await open(page, "/preview/popover?state=setup");
  await expect(page.locator("[data-slot=moon-popover]")).toHaveAttribute("data-loose", "");
  await page.waitForTimeout(900);
  const g = (await page.getByRole("button", { name: /Move this panel/ }).boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + 8);
  await page.mouse.down();
  await page.mouse.move(-600, -600, { steps: 4 });
  await page.mouse.up();
  await listen();
  await page.mouse.click(30, 30);
  expect(await heard()).not.toContain("moon-popover-grip");

  await open(page, "/preview/pagination?state=results");
  const edge = page.getByRole("slider", { name: "Turn to a page" });
  const box = (await edge.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, -400, { steps: 4 });
  await page.mouse.up();
  const at = await edge.getAttribute("aria-valuenow");
  await listen();
  await page.mouse.click(20, 20);
  expect(await heard()).not.toContain("moon-pg-lines");
  await expect(edge).toHaveAttribute("aria-valuenow", at!);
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
  test.setTimeout(90_000); // eight pages, one after another
  test.skip(browserName === "webkit" && isMobile, "a phone has no wheel");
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

test("accordion: the answer is there before it is opened, and leads it after", async ({ page }) => {
  await open(page, "/preview/accordion?state=stack");
  const item = page.locator("[data-slot=moon-accordion-item]").nth(2);
  const question = item.getByRole("button", { name: "What does voiding do?" });
  await expect(item.locator("[data-slot=moon-accordion-glance]")).toHaveText("It keeps its number and stops the reminders.");
  await question.click();
  await expect(item.locator("[data-slot=moon-accordion-lead]")).toBeVisible();
  await expect(item.locator(".moon-accordion-carried")).toHaveCount(0);
  await expect(item).not.toHaveAttribute("data-carrying", "");
  // shut half way through opening: nothing is left behind
  await question.click();
  await page.waitForTimeout(120);
  await question.click();
  await page.waitForTimeout(900);
  await expect(item.locator(".moon-accordion-carried")).toHaveCount(0);
  // what is closed is still in the page for the browser's own search
  await expect(page.locator("[data-slot=moon-accordion-panel][hidden]").first()).toHaveAttribute("hidden", "until-found");
});

test("radio: one dot, wherever it is, and a choice asks for what it needs", async ({ page }) => {
  await open(page, "/preview/radio?state=list");
  const dots = () => page.evaluate(() => [...document.querySelectorAll("[data-slot=moon-radio-dot]")].filter((d) => Number(getComputedStyle(d).opacity) > 0.01).length);
  const radio = (name: string) => page.getByRole("radio", { name });
  expect(await dots()).toBe(1);
  await radio("Once a month").click();
  await page.waitForTimeout(120);
  expect(await dots()).toBe(1);
  // turned back in mid-air
  await radio("Every working day").click();
  await page.waitForTimeout(900);
  expect(await dots()).toBe(1);
  const off = await page.evaluate(() => {
    const ring = document.querySelector("[role=radio][data-checked]")!.getBoundingClientRect();
    const dot = document.querySelector("[role=radio][data-checked] [data-slot=moon-radio-dot]")!.getBoundingClientRect();
    return Math.hypot(ring.left + ring.width / 2 - dot.left - dot.width / 2, ring.top + ring.height / 2 - dot.top - dot.height / 2);
  });
  expect(off).toBeLessThan(1);
  // the arrow keys in a detail change its number, not the choice
  await radio("Once a month").click();
  const day = page.getByRole("textbox", { name: "Day of the month" });
  await day.focus();
  await page.keyboard.press("ArrowUp");
  await expect(day).toHaveValue("2");
  await expect(radio("Once a month")).toBeChecked();
  await expect(page.getByText(/^Next payout/)).toContainText(" 2 ");
});

test("breadcrumb: the list opens round the crumb, and goes to a neighbour", async ({ page }) => {
  await open(page, "/preview/breadcrumb?state=record");
  const list = page.locator(".moon-breadcrumb-fold");
  await expect(list).toBeVisible();
  await page.waitForTimeout(700);
  expect(await keyboardIsFree(page)).toBe(true);
  const off = await page.evaluate(() => {
    const mid = (el: Element) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      return [b.left, b.top + b.height / 2];
    };
    const [a, b] = [mid(document.querySelector("[data-slot=moon-breadcrumb-page]")!), mid(document.querySelector("[data-here] span")!)];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  });
  expect(off, "the crumb's own line lies on the crumb").toBeLessThan(1);
  await page.getByRole("menuitem", { name: "INV-2039" }).click();
  await expect(list).toHaveCount(0);
  await expect(page.getByRole("heading")).toHaveText("INV-2039");
  // by keyboard: the next client
  await page.getByRole("button", { name: "Others beside Northfield Studio" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Northfield Studio" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^Okafor Studio, London/)).toBeVisible();
});

test.describe("under a finger", () => {
  test.skip(({ browserName }) => browserName === "firefox", "Firefox has no phone to pretend to be");
  test.use({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  test("breadcrumb: the taller lines still lie on the crumb", async ({ page }) => {
    await open(page, "/preview/breadcrumb?state=record");
    const here = page.locator("[data-here]");
    await expect(here).toBeVisible();
    await page.waitForTimeout(700);
    const [a, b] = [(await page.locator("[data-slot=moon-breadcrumb-page]").boundingBox())!, (await here.boundingBox())!];
    expect(Math.abs(a.y + a.height / 2 - b.y - b.height / 2)).toBeLessThan(1.5);
    expect(b.height).toBeGreaterThanOrEqual(44);
  });
});

test("pagination: the edge says what is on a page, turns to it, and keeps the place", async ({ page }) => {
  await open(page, "/preview/pagination?state=results");
  const edge = page.getByRole("slider", { name: "Turn to a page" });
  const said = page.locator(".moon-pg-said");
  const box = (await edge.boundingBox())!;
  const x = (p: number) => box.x + ((p - 1) / 36) * box.width;
  await page.mouse.move(x(28), box.y + 12);
  await expect(said).toContainText("28");
  await expect(edge, "looking is not turning").toHaveAttribute("aria-valuenow", "4");
  await page.mouse.click(x(28), box.y + 12);
  await expect(edge).toHaveAttribute("aria-valuenow", "28");
  await expect(page.locator(".moon-pg-ribbon")).toHaveCount(1);
  await page.mouse.move(x(4), box.y + 12);
  await expect(said).toContainText("where you were");
  await page.mouse.click(x(4), box.y + 12);
  await expect(edge).toHaveAttribute("aria-valuenow", "4");
  await edge.focus();
  await page.keyboard.press("End");
  await expect(edge).toHaveAttribute("aria-valuetext", /^Page 37, Yarrow Farm/);
});

test("number stepper: a sum is worked out in pencil, and Enter takes it", async ({ page }) => {
  await open(page, "/preview/stepper?state=default");
  const demo = page.getByRole("textbox", { name: "Sum for Copies" });
  await expect(demo).toHaveValue("400+10%");
  expect(await keyboardIsFree(page)).toBe(true);
  const sheets = page.getByRole("textbox", { name: "Sheets in each", exact: true });
  await sheets.click();
  await expect(demo, "the one typed to be seen is put back").toHaveCount(0);
  await page.keyboard.type("*3");
  const sum = page.getByRole("textbox", { name: "Sum for Sheets in each" });
  await expect(sum).toHaveValue("12×3");
  await expect(page.locator("[data-slot=moon-number-stepper-answer]")).toContainText("= 36");
  await page.keyboard.press("Enter");
  await expect(sheets).toHaveValue("36");
  await expect(sheets).toBeFocused();
  await expect(page.getByText("£864.00")).toBeVisible();
  // held to the limits, and shown so before it is taken
  await page.keyboard.type("*90");
  await expect(page.locator("[data-slot=moon-number-stepper-answer]")).toContainText("= 96");
  await page.keyboard.press("Escape");
  await expect(sheets).toHaveValue("36");
  await page.keyboard.type("/2");
  await page.keyboard.press("Tab");
  await expect(sheets).toHaveValue("18");
});

/** A finger near the left of something, in Chrome. */
const finger = async (page: Page, on: Locator) => {
  const box = (await on.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: box.x + 60 + x, y: box.y + 18 }] });
  const pull = async (from: number, to: number) => {
    for (let i = 1; i <= 12; i++) {
      await touch("touchMove", from + ((to - from) * i) / 12);
      await page.waitForTimeout(14);
    }
  };
  return { touch, pull };
};

test("tabs: the ink and the page are one piece", async ({ page, browserName }) => {
  await open(page, "/preview/tabs?state=block");
  const active = page.locator("[role=tab][data-active]");
  const strip = page.locator(".moon-tabs-pages");
  const place = () => strip.evaluate((s) => s.scrollLeft / s.clientWidth);
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect.poll(place).toBeCloseTo(3, 1);
  await page.getByRole("textbox").fill("Ring Ines");
  // the ink is taken hold of and pulled two tabs along
  const from = (await page.getByRole("tab", { name: "Notes" }).boundingBox())!;
  const to = (await page.getByRole("tab", { name: "Paid" }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2 + 6, to.y + 12, { steps: 12 });
  expect(await place()).toBeLessThan(1.4);
  await page.mouse.up();
  await expect(active).toHaveText("Paid");
  await expect.poll(place).toBeCloseTo(1, 1);
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Ring Ines");
  // a page that isn't in view can't be reached
  expect(await page.locator("[data-slot=moon-tabs-panel]").evaluateAll((p) => p.map((e) => (e as HTMLElement).inert))).toEqual([true, true, true, false]);

  test.skip(browserName !== "chromium", "only Chrome can be given a finger");
  await page.setViewportSize({ width: 390, height: 700 });
  // turning a phone round takes longer than this
  await page.waitForTimeout(500);
  await expect.poll(place).toBeCloseTo(3, 1);
  // touches one by one: asked for a whole swipe at once, Chrome on Linux doesn't move even a bare box
  const { touch, pull } = await finger(page, strip);
  await touch("touchStart");
  await pull(0, 240);
  await touch("touchEnd");
  await expect(active).toHaveText("People");
  await page.waitForTimeout(700);
  expect(await place()).toBeCloseTo(2, 1);
});

test.describe("a swipe between tabs is the reader's until they let go", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "only Chrome can be given a finger");
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  const start = async (page: Page) => {
    await open(page, "/preview/tabs?state=block");
    const strip = page.locator(".moon-tabs-pages");
    const active = page.locator("[role=tab][data-active]");
    const place = () => strip.evaluate((s) => s.scrollLeft / s.clientWidth);
    await page.getByRole("tab", { name: "Notes" }).click();
    await expect.poll(place).toBeCloseTo(3, 1);
    await page.waitForTimeout(700);
    return { strip, active, place, ...(await finger(page, strip)) };
  };

  test("held still halfway, the page stays in the hand", async ({ page }) => {
    const { active, place, touch, pull } = await start(page);
    await touch("touchStart");
    await pull(0, 230);
    await page.waitForTimeout(100);
    const at = await place();
    expect(at).toBeLessThan(2.5);
    await page.waitForTimeout(700);
    expect(await place()).toBeCloseTo(at, 2);
    await expect(active).toHaveText("Notes");
    await touch("touchEnd");
    await expect(active).toHaveText("People");
    await expect.poll(place).toBeCloseTo(2, 2);
  });

  test("a scrollbar that comes with the taller page doesn't send it back", async ({ page }) => {
    const { strip, active, place, touch, pull } = await start(page);
    await touch("touchStart");
    await pull(0, 150);
    await strip.evaluate((s) => (s.parentElement!.style.width = `${s.clientWidth - 15}px`));
    await pull(150, 240);
    await touch("touchEnd");
    await expect(active).toHaveText("People");
    await expect.poll(place).toBeCloseTo(2, 2);
  });
});
