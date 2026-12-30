import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("a key says what it does, and does nothing", async ({ page }) => {
  await open(page, "/preview/shortcuts?state=page");
  await page.getByRole("button", { name: /Keys/ }).focus();
  await page.keyboard.press("?");
  const board = page.getByRole("dialog", { name: "What the keys do" });
  await expect(board).toBeVisible();
  const says = board.locator(".moon-keys-says");
  await page.keyboard.press("e");
  await expect(says).toHaveText("E Archive");
  await page.keyboard.press("q");
  await expect(says).toHaveText("Q does nothing here");
  await page.keyboard.press("Escape");
  await expect(board).toBeHidden();
});

test("hold a modifier, or press it on the screen, and the keys change", async ({ page }) => {
  await open(page, "/preview/shortcuts");
  const board = page.getByRole("dialog", { name: "What the keys do" });
  const cap = (label: string) => board.locator(".moon-keys-label", { hasText: label });
  await expect(cap("New note")).toBeVisible();
  await page.keyboard.down("Shift");
  await expect(cap("Archive all")).toBeVisible();
  await expect(cap("New note")).toHaveCount(0);
  await page.keyboard.up("Shift");
  await expect(cap("New note")).toBeVisible();
  const mod = board.getByRole("button", { name: /(Command|Control).*7 shortcuts/ }).first();
  await mod.click();
  await expect(cap("Undo")).toBeVisible();
  await expect(mod).toHaveAttribute("aria-pressed", "true");
});

test("on a phone it is a list", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 700 });
  await open(page, "/preview/shortcuts");
  await expect(page.getByRole("dialog").getByRole("listitem").filter({ hasText: "New note" })).toBeVisible();
});
