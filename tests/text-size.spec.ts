import { expect, open, test } from "./watch";

test("the smallest line that can be read sets the page to twice its size", async ({ page }) => {
  await open(page, "/preview/text-size?state=chart");
  const sample = page.locator(".moon-text-size-page");
  await page.getByRole("radio", { name: "copper morning salt" }).click();
  await expect(page.getByRole("status")).toContainText("27 px");
  await expect(sample).toHaveCSS("font-size", "27px");
  // and the line itself is half of that
  const tall = await page.getByRole("radio", { name: "copper morning salt" }).locator("span").evaluate((el) => el.getBoundingClientRect().height / 1.2);
  expect(Math.abs(tall - 13.5)).toBeLessThan(0.4);
  // sharp eyes: the page was large enough
  await page.getByRole("radio", { name: "thimble orange station cloud" }).click();
  await expect(page.getByRole("status")).toContainText("This page is large enough for you as it is");
  await expect(sample).toHaveCSS("font-size", "16px");
  await expect(page.getByRole("button", { name: "Smaller" })).toBeDisabled();
});

test("by keyboard, and then by hand", async ({ page }) => {
  await open(page, "/preview/text-size?state=chart");
  await page.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "north table window" })).toBeChecked();
  await expect(page.getByRole("status")).toContainText("33 px");
  await page.getByRole("button", { name: "Larger" }).click();
  await expect(page.getByRole("status")).toContainText("34 px");
  await expect(page.getByRole("status")).toContainText("Set by hand");
});
