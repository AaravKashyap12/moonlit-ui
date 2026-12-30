import { expect, open, test } from "./watch";

test("meetings: halve the emptied ones, or choose for each", async ({ page }) => {
  await open(page, "/preview/meetings?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("1,393 hours of people’s time went into these in 2026. That is 37 working weeks. Three of the meetings have half emptied.");
  await main.getByRole("button", { name: "Halve the emptied ones" }).click();
  await expect(told).toHaveAccessibleName("978 hours it would have been. 415 hours back, or 11 working weeks.");
  await main.getByRole("combobox", { name: "How to hold What to do next" }).click();
  await page.getByRole("option", { name: "Not at all" }).click();
  await expect(told).toHaveAccessibleName(/^626 hours/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await expect(told).toHaveAccessibleName(/^1,393/);
});
