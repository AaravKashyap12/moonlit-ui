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
test("its headline is as high as it is told to be", async ({ page }) => {
  // the page it is shown on has a title of its own
  await open(page, "/preview/hero-live");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  await open(page, "/preview/not-found");
  await expect(page.getByRole("heading", { level: 2, name: "This is as far as it goes" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
});
