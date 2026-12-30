import { expect, open, test } from "./watch";

const place = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Position" });

test("it plays, one part can be heard alone, and it stops where it is", async ({ page }) => {
  await open(page, "/preview/ensemble");
  await place(page).focus();
  await page.keyboard.press("PageUp");
  await expect(place(page)).toHaveAttribute("aria-valuetext", "0:10 of 0:21");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(place(page)).toHaveAttribute("aria-valuetext", /^0:1[1-9] of 0:21$/, { timeout: 15000 });
  const bass = page.getByRole("button", { name: "Bass" });
  await bass.click();
  await expect(bass).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  // picking out everyone is the same as nobody
  for (const n of ["Bell", "Piano", "Drums"]) await page.getByRole("button", { name: n }).click();
  await expect(bass).toHaveAttribute("aria-pressed", "false");
});

test("dragged along the lines", async ({ page }) => {
  await open(page, "/preview/ensemble");
  const b = (await place(page).boundingBox())!;
  await page.mouse.move(b.x + 10, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.5, b.y + 30, { steps: 5 });
  await page.mouse.up();
  await expect(place(page)).toHaveAttribute("aria-valuetext", "0:10 of 0:21");
});
