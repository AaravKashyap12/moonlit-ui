import { expect, open, test } from "./watch";

/** Where some words are on the page: their left end, or their right. */
const where = (page: import("@playwright/test").Page, words: string, end = false) =>
  page.evaluate(([t, end]) => {
    const w = document.createTreeWalker(document.querySelector(".moon-highlighter-text")!, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode() as Text; n; n = w.nextNode() as Text) {
      const i = n.data.indexOf(t as string);
      if (i < 0) continue;
      const r = document.createRange();
      r.setStart(n, i);
      r.setEnd(n, i + (t as string).length);
      const c = [...r.getClientRects()];
      const q = end ? c[c.length - 1] : c[0];
      return { x: end ? q.right : q.left, y: q.top + q.height / 2 };
    }
    throw new Error("not found");
  }, [words, end] as const);

test("a pen goes over some words and keeps the whole words", async ({ page }) => {
  await open(page, "/preview/highlighter");
  await expect(page.getByText("1 mark", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Pink pen" }).click();
  const a = await where(page, "insect");
  const b = await where(page, "brightness", true);
  await page.mouse.move(a.x + 6, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x - 8, b.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("2 marks", { exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Marked in pink: insect that kept its back to the brightness" })).toBeAttached();
});

test("a mark can be pressed, changed and taken away", async ({ page }) => {
  await open(page, "/preview/highlighter");
  const at = await where(page, "backs to it");
  await page.mouse.click(at.x + 14, at.y);
  const menu = page.getByRole("dialog", { name: "This mark" });
  await expect(menu).toBeVisible();
  await menu.getByRole("button", { name: "Green" }).click();
  await expect(page.locator('.moon-highlighter-inks .moon-ink[data-color="green"]').first()).toBeAttached();
  await menu.getByRole("button", { name: "Take this mark away" }).click();
  await expect(page.getByText("Pick up a pen", { exact: true })).toBeVisible();
});

test("by keyboard, a sentence at a time, and never across two paragraphs", async ({ page }) => {
  await open(page, "/preview/highlighter");
  await page.getByRole("document", { name: "Why moths circle a lamp" }).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: /swings round again\.$/ })).toBeAttached();
  await page.keyboard.press("Enter");
  await expect(page.getByText("1 mark", { exact: true })).toBeVisible();
});
