import { expect, keyboardIsFree, open, test } from "./watch";

test("by keyboard it opens on the choice already made, and goes on from there", async ({ page }) => {
  await open(page, "/preview/select?state=placeholder");
  const terms = page.getByRole("combobox", { name: "Payment terms" });
  const next = async (from: string, to: string) => {
    await page.keyboard.press("Enter");
    // the list opens on the choice already made; only once that row has the keyboard does the next key mean "the one after it"
    await expect(page.getByRole("option", { name: from })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: to })).toHaveAttribute("data-highlighted", "");
    await page.keyboard.press("Enter");
    await expect(terms).toContainText(to);
    await expect(page.getByRole("listbox")).toHaveCount(0);
  };
  await terms.focus();
  await next("Due on receipt", "Net 14");
  await next("Net 14", "Net 30");
});

test("a key that comes before the list has the keyboard goes on from the choice as well", async ({ page }) => {
  await open(page, "/preview/select?state=placeholder");
  const terms = page.getByRole("combobox", { name: "Payment terms" });
  await terms.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Net 14" }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  // as on a busy machine: the key is there as soon as the row is marked, a frame before the browser gives it the keyboard
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector("[role=option][data-highlighted]")) return;
      watch.disconnect();
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    });
    watch.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-highlighted"] });
  });
  await terms.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Net 30" })).toHaveAttribute("data-highlighted", "");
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
