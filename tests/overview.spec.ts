import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("step back, walk up to another, and it is the page you are on", async ({ page }) => {
  await open(page, "/preview/overview?state=page");
  await expect(page.getByRole("group", { name: "Board" })).toBeVisible();
  await expect(page.getByText("Who can help")).toBeHidden();
  await page.getByRole("button", { name: "All pages" }).click();
  const nav = page.getByRole("navigation", { name: "All the pages" });
  await expect(nav.getByRole("button", { name: /^Board\s*You are here$/ })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Who can help")).toBeVisible();
  await page.waitForTimeout(800);
  await nav.getByRole("button", { name: "People" }).click();
  await expect(page.getByRole("group", { name: "Board" })).toBeHidden();
  const [people, box] = await Promise.all([page.getByRole("group", { name: "People" }).boundingBox(), page.locator(".moon-over").boundingBox()]);
  expect(Math.abs(people!.x - box!.x)).toBeLessThan(1.5);
  expect(Math.abs(people!.width - box!.width)).toBeLessThan(1.5);
});

test("by keyboard, and Escape goes back to where you were", async ({ page }) => {
  await open(page, "/preview/overview?state=page");
  await page.getByRole("button", { name: "All pages" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Board/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Releases" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Board" })).toBeFocused();
  await page.getByRole("button", { name: "All pages" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Notes" })).toBeFocused();
});
