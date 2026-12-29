import { expect, open, test } from "./watch";

/* Parts used the way people use them. The first group keep their own value, as in each part's example. */

test.describe("the small parts on the home page", () => {
  // the ink behind the headline is drawn once and left alone
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test.beforeEach(async ({ page }) => {
    await open(page, "/");
    await page.getByRole("heading", { name: "Start small." }).scrollIntoViewIfNeeded();
    // the page sends them as markup and wakes them in a quiet moment
    await expect(page.locator("[data-slot=moon-tabs-list][aria-label=Period][data-ready]")).toBeVisible();
  });

  test("the stepper prints the number it holds", async ({ page }) => {
    const seats = page.getByRole("textbox", { name: "Seats" });
    const printed = page.locator("[data-slot=moon-number-stepper-counter]").first();
    await page.getByRole("button", { name: "Increase" }).first().click();
    await expect(seats).toHaveValue("13");
    await expect(printed).toContainText("3");
    await seats.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(seats).toHaveValue("11");
    await expect(printed).toHaveText(/^\D*1\D*1\D*$/);
  });

  test("a switch, a tab, a star and a tag", async ({ page }) => {
    const remind = page.getByRole("switch", { name: "Payment reminders" });
    await remind.click();
    await expect(remind).not.toBeChecked();
    await page.getByRole("tab", { name: "Year" }).click();
    await expect(page.getByRole("tab", { name: "Year" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: "Remove Paper" }).click();
    await expect(page.getByRole("button", { name: "Remove Paper" })).toHaveCount(0);
  });

  test("a select, by keyboard", async ({ page }) => {
    const terms = page.getByRole("combobox", { name: "Payment terms" });
    await terms.focus();
    await page.keyboard.press("Enter");
    // the list opens on the choice already made; only then does the next key mean "the one after it"
    await expect(page.getByRole("option", { name: "Net 30" })).toHaveAttribute("data-highlighted", "");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(terms).toContainText("Net 60");
  });
});

test("typed dates obey the calendar", async ({ page }) => {
  await open(page, "/preview/date?state=single");
  const field = page.locator("[data-slot=moon-date-entry]");
  await field.fill("14/12/2026");
  await field.press("Enter");
  await expect(page.locator("[data-slot=moon-date-picker-note]")).toContainText("isn’t available");
  await field.fill("16/12/2026");
  await field.press("Enter");
  await expect(page.locator("[data-slot=moon-date-picker-note]")).toContainText("Wednesday");
});

test("a menu opens, moves and closes by keyboard, and gives focus back", async ({ page }) => {
  await open(page, "/preview/dropdown?state=default");
  const trigger = page.getByRole("button", { name: "Invoice actions" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("a drawer opens on a record and closes with Escape", async ({ page }) => {
  await open(page, "/preview/drawer?state=side");
  await page.getByText("Halden Press").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("search finds a part by another name", async ({ page }) => {
  await open(page, "/components");
  await page.getByRole("button", { name: "Search components and pages" }).click();
  await page.keyboard.type("autocomplete");
  await expect(page.getByRole("option").first()).toContainText("Combobox");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/components\/combobox/);
});

test("the theme changes and is remembered", async ({ page }) => {
  await open(page, "/components");
  await page.locator("[data-slot=moon-theme-toggle]").first().click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("night falls on the home page, and lifts again", async ({ page }) => {
  await open(page, "/");
  const night = page.getByText("Drawn again for the dark.");
  const top = await page.locator("#everyday").evaluate((e) => e.getBoundingClientRect().top + scrollY);
  const covered = () => night.evaluate((e) => getComputedStyle(e.closest(".dark")!).clipPath);
  await page.evaluate((y) => scrollTo(0, y), top + 10);
  await expect.poll(covered).not.toMatch(/^inset\(0(px|svh|%)/);
  await page.evaluate((y) => scrollTo(0, y + innerHeight * 0.85), top);
  await expect.poll(covered).toMatch(/^inset\(0(px|svh|%)/);
});

test("a dialog is open to look at, takes a new client, and becomes its row", async ({ page }) => {
  await open(page, "/preview/dialog?state=form");
  const opener = page.getByRole("button", { name: "Add client" }).first();
  const dialog = page.getByRole("dialog", { name: "Add a client" });
  const name = dialog.getByRole("textbox", { name: "Name" });
  // it opens by itself to be seen, and leaves the keyboard where it was
  await expect(dialog).toBeVisible();
  await expect(name).not.toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await opener.click();
  await expect(name).toBeFocused();
  // nothing typed: it says so, and stays
  await page.keyboard.press("Enter");
  await expect(dialog.getByText("Enter the name that goes on the invoice.")).toBeVisible();
  await name.fill("Northfield Studio");
  // a slip outside doesn't lose what was typed
  await page.mouse.click(40, 60);
  await page.waitForTimeout(500);
  await expect(name).toHaveValue("Northfield Studio");
  await name.focus();
  await page.keyboard.press("Enter");
  // on its way it is the size of the row it made
  const row = page.getByRole("listitem").filter({ hasText: "Northfield Studio" });
  await expect(row).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-slot=moon-dialog-plate]")).toHaveCount(0);
  await opener.click();
  await expect(name).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("a dialog's steps keep what was typed, and keep the button still", async ({ page }) => {
  await open(page, "/preview/dialog?state=steps");
  const dialog = page.getByRole("dialog", { name: "New invoice" });
  const next = dialog.getByRole("button", { name: /^(Next|Send invoice)$/ });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(700);
  const y = (await next.boundingBox())!.y;
  await next.click();
  const amount = dialog.getByRole("textbox", { name: "Amount, in pounds" });
  await expect(dialog.getByRole("textbox", { name: "Work" })).toBeFocused();
  await amount.fill("nothing");
  await next.click();
  await expect(dialog.getByText("Enter an amount, like 3200.")).toBeVisible();
  await amount.fill("1,250");
  await next.click();
  await expect(dialog.getByText("£1,250.00").first()).toBeVisible();
  await page.waitForTimeout(700);
  expect(Math.abs((await next.boundingBox())!.y - y)).toBeLessThan(1.5);
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(amount).toHaveValue("1,250");
  // to and fro without waiting: it still ends with the button where it was
  await next.click();
  await dialog.getByRole("button", { name: "Back" }).click();
  await next.click();
  await page.waitForTimeout(700);
  expect(Math.abs((await next.boundingBox())!.y - y)).toBeLessThan(1.5);
  await next.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("listitem").first()).toContainText("£1,250.00");
});

test("a long dialog scrolls in the middle, by keyboard too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await open(page, "/preview/dialog?state=long");
  await page.getByRole("button", { name: "Read the print terms" }).click();
  const body = page.getByRole("region", { name: "The terms" });
  await body.focus();
  await page.keyboard.press("End");
  await expect.poll(() => body.evaluate((e) => e.scrollTop)).toBeGreaterThan(50);
  await expect(page.getByRole("button", { name: "Agree" })).toBeInViewport();
});

test("a badge's moon follows the invoice", async ({ page }) => {
  await open(page, "/preview/badge?state=status");
  const badge = page.locator("[data-slot=moon-badge]").first();
  await expect(badge).toHaveText("Sent");
  for (const next of ["They open it", "They pay half", "They pay the rest"]) await page.getByRole("button", { name: next }).click();
  await expect(badge).toHaveText("Paid");
  await expect(badge.locator("svg")).toHaveCSS("--phase", "1");
});

test.describe("a table whose rows can be ticked", () => {
  const total = (page: import("@playwright/test").Page) => page.locator("[data-slot=moon-data-table-totals] td").last();

  test("the total adds up the ticked rows, and an action gives the keyboard back", async ({ page }) => {
    await open(page, "/preview/table?state=select");
    await expect(total(page)).toContainText("£5,175.50"); // 2,340.50, 860 and 1,975
    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    await expect(total(page)).toContainText("£35,350.50");
    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    await expect(page.getByText("None selected").first()).toBeVisible();
    const paid = page.getByRole("button", { name: "Mark as paid" });
    await expect(paid).toBeDisabled();
    await page.getByRole("checkbox", { name: "Select Northfield Studio, INV-2041" }).click();
    await expect(total(page)).toContainText("£4,800.00");
    await paid.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("row", { name: /Northfield Studio/ })).toContainText("Paid");
    await expect(page.getByRole("checkbox", { name: "Select all rows" })).toBeFocused();
  });

  test("Shift ticks everything in between, by pointer and by keyboard", async ({ page }) => {
    await open(page, "/preview/table?state=select");
    await page.getByRole("button", { name: "Clear" }).click();
    await page.getByRole("checkbox", { name: /INV-2040/ }).click();
    await page.getByRole("checkbox", { name: /INV-2037/ }).click({ modifiers: ["Shift"] });
    await expect(page.getByText("4 selected").first()).toBeVisible();
    await page.getByRole("checkbox", { name: /INV-2044/ }).focus();
    await page.keyboard.press("Shift+Space");
    await expect(page.getByText("6 selected").first()).toBeVisible();
    // the ticks stay with their rows when the order changes
    await page.getByRole("button", { name: "Client" }).click();
    await expect(page.getByRole("checkbox", { name: /INV-2041/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /INV-2044/ })).toBeChecked();
  });

  test("a drag down the boxes ticks a run, and the pen joins each row to the sum", async ({ page }) => {
    await open(page, "/preview/table?state=select");
    const lines = page.locator(".moon-data-table-pen path");
    await expect(lines).toHaveCount(3);
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(lines).toHaveCount(0);
    const at = async (id: string) => {
      const b = (await page.getByRole("checkbox", { name: new RegExp(id) }).boundingBox())!;
      return [b.x + b.width / 2, b.y + b.height / 2] as const;
    };
    const ticked = page.getByRole("checkbox", { checked: true });
    await page.mouse.move(...(await at("INV-2040")));
    await page.mouse.down();
    await page.mouse.move(...(await at("INV-2036")), { steps: 12 });
    await expect(page.getByText("5 selected").first()).toBeVisible();
    // back up a little: those are let go again
    await page.mouse.move(...(await at("INV-2038")), { steps: 6 });
    await page.mouse.up();
    await expect(ticked).toHaveCount(3);
    await expect(lines).toHaveCount(3);
    // every line ends level with the total
    const ends = await page.evaluate(() => {
      const top = document.querySelector(".moon-data-table-pen")!.getBoundingClientRect().top;
      const sum = document.querySelector("[data-slot=moon-data-table-totals]")!.getBoundingClientRect();
      return [...document.querySelectorAll<SVGPathElement>(".moon-data-table-pen path")].map((p) => Math.abs(top + p.getPointAtLength(p.getTotalLength()).y - (sum.top + sum.height / 2)));
    });
    for (const off of ends) expect(off).toBeLessThan(3);
  });

  test("on a phone every column fits, whatever is ticked", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await open(page, "/preview/table?state=select");
    const over = () => page.locator("[data-slot=moon-data-table] table").evaluate((t) => t.parentElement!.scrollWidth - t.parentElement!.clientWidth);
    expect(await over()).toBeLessThanOrEqual(0);
    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    await page.waitForTimeout(700);
    expect(await over()).toBeLessThanOrEqual(0);
  });

  test("pages, nothing found, and waiting", async ({ page }) => {
    await open(page, "/preview/table?state=page");
    const rows = page.locator("[data-slot=moon-data-table-row]");
    await expect(rows).toHaveCount(6);
    const first = await rows.first().innerText();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(rows.first()).not.toHaveText(first);
    await page.getByPlaceholder("Client or number").fill("zebra");
    await expect(page.getByRole("heading", { name: "No invoice matches" })).toBeVisible();
    await page.getByRole("button", { name: "Show all invoices" }).click();
    await expect(rows).toHaveCount(6);
    await page.getByRole("button", { name: "Fetch again" }).click();
    await expect(page.getByRole("table")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator("[data-slot=moon-data-table-bare]")).toHaveCount(6);
    await expect(rows).toHaveCount(6);
  });
});

test("the guides: every link inside them leads somewhere, and a theme changes the parts", async ({ page, request }) => {
  for (const guide of ["/installation", "/theming"]) {
    await open(page, guide);
    const links = await page.locator("article a[href^='/'], nav[aria-label='On this page'] a").evaluateAll((l) => l.map((a) => a.getAttribute("href")!));
    for (const href of new Set(links)) {
      if (href.startsWith("#")) await expect(page.locator(href)).toHaveCount(1);
      else expect((await request.get(href)).status(), href).toBe(200);
    }
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${guide} on a phone`).toBeLessThanOrEqual(0);
  }
  await page.getByRole("radio", { name: "Moss" }).click();
  await expect(page.locator("[data-tryout]")).toHaveCSS("background-color", "rgb(245, 247, 242)");
  await expect(page.getByRole("region", { name: "Moss" })).toContainText("--primary: #2f5d3f;");
});
