import { expect, open, test } from "./watch";

test("comparison: begins with what it loses at, and can send you elsewhere", async ({ page }) => {
  await open(page, "/preview/comparison?state=all");
  const main = page.locator("main");
  const title = main.getByRole("heading", { level: 2 });
  await expect(title).toHaveText("We’re worse at five of these ten");
  await expect(main.getByRole("row").nth(1)).toContainText("What it costs");
  await main.getByRole("button", { name: "Tables and sums" }).click();
  await expect(title).toHaveText("For you, it’s Barge");
  await expect(main.getByRole("link", { name: "Go to Barge" })).toBeVisible();
  await main.getByRole("button", { name: "Without a connection" }).click();
  await expect(title).toHaveText("For you, we and Barge are as good as each other");
  await main.getByRole("button", { name: "Finding something again" }).click();
  await expect(title).toHaveText("For you, it’s us");
  await expect(main.getByRole("link", { name: "Try Fieldnotes" })).toBeVisible();
  await main.getByRole("button", { name: "Begin again" }).click();
  await expect(title).toHaveText("We’re worse at five of these ten");
});
