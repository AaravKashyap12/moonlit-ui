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

test("a dialog takes a new client, and gives the page back", async ({ page }) => {
  await open(page, "/preview/dialog?state=form");
  const opener = page.getByRole("button", { name: "Add client" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Add a client" });
  const name = dialog.getByRole("textbox", { name: "Name" });
  await expect(name).toBeFocused();
  // nothing typed: it says so, and stays
  await page.keyboard.press("Enter");
  await expect(dialog.getByText("Enter the name that goes on the invoice.")).toBeVisible();
  await name.fill("Wren Books");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("listitem").filter({ hasText: "Wren Books" })).toBeVisible();
  await opener.click();
  await expect(name).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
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
  await page.getByRole("button", { name: "Mark as viewed" }).click();
  await page.getByRole("button", { name: "Mark as paid" }).click();
  await expect(badge).toHaveText("Paid");
  await expect(badge.locator("svg")).toHaveCSS("--phase", "1");
});

test.describe("a table whose rows can be ticked", () => {
  const total = (page: import("@playwright/test").Page) => page.locator("[data-slot=moon-data-table-totals] td").last();

  test("the total adds up the ticked rows, and an action gives the keyboard back", async ({ page }) => {
    await open(page, "/preview/table?state=select");
    await expect(total(page)).toHaveText("£4,315.50"); // 2,340.50 and 1,975
    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    await expect(total(page)).toHaveText("£35,350.50");
    await page.getByRole("checkbox", { name: "Select all rows" }).click();
    await expect(page.getByText("None selected").first()).toBeVisible();
    const paid = page.getByRole("button", { name: "Mark as paid" });
    await expect(paid).toBeDisabled();
    await page.getByRole("checkbox", { name: "Select Northfield Studio, INV-2041" }).click();
    await expect(total(page)).toHaveText("£4,800.00");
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
