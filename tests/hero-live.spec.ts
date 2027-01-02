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

test("no pot is ever cut, at any width, wherever it stands", async ({ page }) => {
  test.setTimeout(60_000);
  // its own page shows it twice, in two states: the first is the one at the top
  const hero = page.locator("main [data-slot=moon-hero-live]").first();
  /** Every pot that isn’t wholly inside the picture, and by how much. */
  const cut = () =>
    hero.evaluate((el) => {
      const view = el.querySelector(".moon-packing")!.getBoundingClientRect();
      return [...el.querySelectorAll(".moon-packing-pot")].flatMap((e, i) => {
        const r = e.getBoundingClientRect();
        const out = Math.max(view.left - r.left, r.right - view.right, view.top - r.top, r.bottom - view.bottom);
        return out > 1 ? [`pot ${i} by ${Math.round(out)} px at ${innerWidth}`] : [];
      });
    });
  for (const url of ["/preview/hero-live?state=still", "/components/hero-live"]) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await open(page, url);
    // the page puts the live one in place of the printed one while it loads
    await expect(() => hero.locator(".moon-packing").scrollIntoViewIfNeeded({ timeout: 2000 })).toPass();
    for (const word of ["Pick it.", "Pack it."]) {
      await hero.getByRole("button", { name: word, exact: true }).click();
      await page.waitForTimeout(1900);
      for (const width of [1440, 1280, 1160, 1024, 900, 768, 560, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        expect(await cut(), `${url}, ${word}`).toEqual([]);
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
  }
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
