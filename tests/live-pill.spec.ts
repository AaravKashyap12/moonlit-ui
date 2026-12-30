import { expect, open, test } from "./watch";

test("a job runs, asks, carries on, ends and leaves", async ({ page }) => {
  await open(page, "/preview/live-pill");
  const pill = page.locator("[data-slot=moon-live-pill]");
  await expect(page.getByRole("progressbar", { name: "Sending the notes" })).toBeAttached();
  await page.getByRole("button", { name: "Skip them" }).click();
  await expect(pill).toHaveAttribute("data-status", "working");
  await expect(pill).toHaveAttribute("data-status", "done", { timeout: 9000 });
  await expect(page.getByRole("status").filter({ hasText: "Sent to 2,298 people" })).toBeAttached();
  await page.mouse.move(5, 5);
  await page.getByRole("button", { name: "Page", exact: true }).focus();
  await expect(pill).not.toHaveAttribute("data-here", "", { timeout: 7000 });
  await expect(page.getByRole("button", { name: "Send it again" })).toBeEnabled();
});

test("it opens to show more, and Escape shuts it", async ({ page }) => {
  await open(page, "/preview/live-pill");
  const main = page.getByRole("button", { name: /Sending the notes/ });
  await main.focus();
  await page.keyboard.press("Enter");
  await expect(main).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Beta group")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Beta group")).toBeHidden();
});

test("it never sticks out of the place it is in", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "/preview/live-pill?state=waiting");
  const box = (await page.locator(".moon-live-box").boundingBox())!;
  const place = (await page.locator("[data-slot=moon-live-pill]").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(place.x - 1);
  expect(box.x + box.width).toBeLessThanOrEqual(place.x + place.width + 1);
});
