import { expect, open, sound, test } from "./look";

test("the headline works the app, and the app works the headline", async ({ page }) => {
  await open(page, "/preview/hero-live?state=still");
  const word = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(word("Pick it.")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Four things, 3.0 kg")).toBeVisible();
  await word("Pack it.").click();
  await expect(page.getByText("Box 3, 64% full")).toBeVisible();
  await expect(page.getByText("One size down, and the hare vase won’t go in.")).toBeVisible();
  await page.getByRole("button", { name: "Post it for £8.40" }).click();
  await expect(word("Post it.")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Take it back" }).click();
  await expect(word("Pick it.")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox", { name: "Teapot" }).click();
  await expect(page.getByText("Five things, 4.1 kg")).toBeVisible();
});

test("one more thing while it’s packed goes in, and the box is the smallest it all fits in", async ({ page }) => {
  await page.setViewportSize({ width: 1240, height: 900 });
  await open(page, "/preview/hero-live?state=still");
  await page.getByRole("button", { name: "Pack it.", exact: true }).click();
  // the teapot, pressed where it stands on the shelf
  await page.locator(".moon-packing-pot").nth(1).click();
  await expect(page.getByRole("checkbox", { name: "Teapot" })).toBeChecked();
  await expect(page.getByText(/^Box 4, \d\d% full/)).toBeVisible();
  await page.getByRole("checkbox", { name: "Hare vase" }).click();
  await page.getByRole("checkbox", { name: "Teapot" }).click();
  await page.getByRole("checkbox", { name: "Milk jug" }).click();
  await expect(page.getByText(/^Box 1, \d\d% full/)).toBeVisible();
  await expect(page.getByText("It’s the smallest there is.")).toBeVisible();
  // and when nothing will hold it, it says so and can’t be packed
  for (const name of ["Hare vase", "Milk jug", "Teapot", "Long table bowl", "Moon plate"]) await page.getByRole("checkbox", { name }).click();
  await expect(page.getByText("Too much for one box")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pack all/ })).toBeDisabled();
});

test("it plays through once, and stops when it is touched", async ({ page }) => {
  await open(page, "/preview/hero-live");
  await expect(page.getByRole("button", { name: "Pack it.", exact: true })).toHaveAttribute("aria-pressed", "true", { timeout: 6000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(4200);
  await expect(page.getByRole("button", { name: "Pack it.", exact: true })).toHaveAttribute("aria-pressed", "true");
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

sound("hero-live", ["still"]);
