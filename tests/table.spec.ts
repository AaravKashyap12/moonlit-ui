import { expect, open, test } from "./watch";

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
