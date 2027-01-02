import { expect, open, sound, test } from "./look";

test("search results: the word to blame, what it hides, and putting it back", async ({ page }) => {
  await open(page, "/preview/search-results?state=few");
  const main = page.locator("main");
  const list = main.getByRole("list");
  await expect(main.getByRole("status")).toContainText("1 lamp, and 4 more if not for “brass”");
  await expect(list.getByRole("listitem")).toHaveCount(5);
  // another word hides other things
  await main.getByRole("button", { name: /^under £60/ }).hover();
  await expect(main.getByRole("status")).toContainText("1 more if not for “under £60”");
  const brass = main.getByRole("button", { name: /^brass/ });
  await brass.click();
  await expect(brass).toHaveAttribute("aria-pressed", "false");
  await expect(brass).toContainText("Put it back");
  await expect(main.getByRole("status")).toContainText("5 lamps");
  await brass.click();
  await expect(main.getByRole("status")).toContainText("1 lamp");
});

test("search results: nothing at all is never the end of it", async ({ page }) => {
  await open(page, "/preview/search-results?state=none");
  const main = page.locator("main");
  await expect(main.getByRole("status")).toContainText("Nothing has all of those. Without “red” or “garden” there are 7.");
  await main.getByRole("button", { name: "Take out “red” and “garden”" }).click();
  await expect(main.getByRole("status")).toContainText("7 lamps");
  await main.getByRole("searchbox").fill("candles over £5");
  await expect(main.getByRole("status")).toContainText("3 lamps");
  // nothing here is called any of that: then it is shown what there is, and the words can be put back
  await main.getByRole("searchbox").fill("purple elephant");
  await expect(main.getByRole("status")).toContainText("Nothing here says “purple” or “elephant”.");
  await main.getByRole("button", { name: /^See all \d+ lamps$/ }).click();
  await expect(main.getByRole("status")).toContainText(/^\d+ lamps/);
  await main.getByRole("searchbox").fill("");
  await expect(main.getByRole("status")).toContainText("Write what you’re looking for");
});

test("search results: everything keeps its place, and only what was asked for is lit", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 1000 });
  await open(page, "/preview/search-results?state=few");
  const main = page.locator("main");
  const on = (is: string) => main.locator(`.moon-search-item[data-is=${is}]`);
  await expect(main.locator(".moon-search-item")).toHaveCount(18);
  await expect(on("found")).toHaveCount(1);
  await expect(on("kept")).toHaveCount(4);
  const place = async () => (await main.locator(".moon-search-item").nth(8).boundingBox())!;
  const before = await place();
  await main.getByRole("button", { name: /^brass/ }).click();
  await expect(on("found")).toHaveCount(5);
  expect(await place()).toEqual(before);
  // what nobody asked about is there to be seen, and not to be read out or tabbed to
  await expect(main.getByRole("link")).toHaveCount(5);
});

sound("search-results", ["few", "none", "many", "plain"]);
