import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("a card goes to its pile, and can be taken back from it", async ({ page }) => {
  await open(page, "/preview/swipe-cards");
  const top = (await page.getByRole("img", { name: "The green door" }).boundingBox())!;
  await page.mouse.move(top.x + 100, top.y + 100);
  await page.mouse.down();
  await page.mouse.move(top.x + 230, top.y + 110, { steps: 6 });
  await expect(page.locator(".moon-cards-word")).toHaveText("Keep");
  await page.mouse.up();
  const kept = page.getByRole("button", { name: "Take back The green door" });
  await expect(kept).toBeVisible();
  await expect(page.getByText("6 left", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 4 pages")).toBeVisible();
  await page.getByRole("button", { name: /^Leave out/ }).click();
  // not the last one, but the one before it
  await kept.click();
  await expect(page.getByRole("img", { name: "The green door" })).toBeVisible();
  await expect(page.getByText("0 of 4 pages")).toBeVisible();
});

test("let go early and it stays; and by keyboard to the end", async ({ page }) => {
  await open(page, "/preview/swipe-cards");
  const top = (await page.getByRole("img", { name: "The green door" }).boundingBox())!;
  await page.mouse.move(top.x + 100, top.y + 100);
  await page.mouse.down();
  await page.mouse.move(top.x + 130, top.y + 100, { steps: 4 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect(page.getByText("7 left", { exact: true })).toBeVisible();
  await page.getByRole("group", { name: "Photographs for the book" }).focus();
  for (const k of ["ArrowRight", "ArrowLeft", "Backspace"]) await page.keyboard.press(k);
  await expect(page.getByText("6 left", { exact: true })).toBeVisible();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("All done")).toBeVisible();
  await expect(page.getByText("That was the last one.")).toBeVisible();
});
