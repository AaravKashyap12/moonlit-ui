import { expect, open, test } from "./watch";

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
