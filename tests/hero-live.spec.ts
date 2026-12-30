import { expect, open, test } from "./watch";

test("the headline works the app, and the app works the headline", async ({ page }) => {
  await open(page, "/preview/hero-live?state=still");
  const word = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(word("Write it up.")).toHaveAttribute("aria-pressed", "true");
  await word("Check it.").click();
  await expect(page.getByText("arrive as you type")).toBeVisible();
  await page.getByRole("button", { name: "Send to 2,310 people" }).click();
  await expect(word("Send it.")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Take it back" }).click();
  await expect(word("Write it up.")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox", { name: "Shared folders" }).click();
  await expect(page.getByText("4 of 14 changes")).toBeVisible();
});

test("it plays through once, and stops when it is touched", async ({ page }) => {
  await open(page, "/preview/hero-live");
  await expect(page.getByRole("button", { name: "Check it.", exact: true })).toHaveAttribute("aria-pressed", "true", { timeout: 6000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(4200);
  await expect(page.getByRole("button", { name: "Check it.", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Play it through" })).toBeVisible();
});
