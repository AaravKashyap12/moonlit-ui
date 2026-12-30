import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("reading inks a section, and one that was skipped is named at the end", async ({ page }) => {
  await open(page, "/preview/contents");
  const nav = page.getByRole("navigation", { name: "On this page" });
  await page.mouse.move(300, 400);
  await page.mouse.wheel(0, 300);
  await expect(nav.getByRole("link", { name: /Choose the paper first.*read/ })).toBeVisible({ timeout: 8000 });
  await nav.getByRole("link", { name: "Drying and folding" }).click();
  await expect(page.getByRole("heading", { name: "Drying and folding" })).toBeInViewport();
  await expect(page.getByRole("heading", { name: "Drying and folding" })).toBeFocused();
  await expect(nav.getByRole("link", { name: "Drying and folding" })).toHaveAttribute("aria-current", "location");
  // back to where it was left
  await nav.getByRole("button", { name: "Back where you were" }).click();
  await expect(page.getByRole("heading", { name: "Choose the paper first" })).toBeInViewport();
});

test("the end of the page names what was passed by, and takes you there", async ({ page }) => {
  await open(page, "/preview/contents");
  const nav = page.getByRole("navigation", { name: "On this page" });
  await page.getByRole("region", { name: "Article" }).evaluate((el) => (el.scrollTop = el.scrollHeight));
  // by keyboard: the test's own click first scrolls a sticky button to where it would have been, which no reader does
  const skipped = nav.getByRole("button", { name: "Skipped: Choose the paper first" });
  await skipped.focus();
  await expect(skipped).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Choose the paper first" })).toBeInViewport();
});

test("on a phone it is a bar that opens the list", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 660 });
  await open(page, "/preview/contents");
  const nav = page.getByRole("navigation", { name: "On this page" });
  const button = nav.getByRole("button", { name: /min left/ });
  await button.click();
  await nav.getByRole("link", { name: "The first proof" }).click();
  await expect(page.getByRole("heading", { name: "The first proof" })).toBeInViewport();
  await expect(nav.getByRole("link", { name: "The first proof" })).toBeHidden();
  await expect(nav.getByRole("button", { name: /The first proof/ })).toBeVisible();
});
