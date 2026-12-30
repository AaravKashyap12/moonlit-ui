import { expect, open, test } from "./watch";

const lit = ".moon-search-index > [data-on]";

test("the index lights what can come next, and narrows as you type", async ({ page }) => {
  await open(page, "/preview/search?state=birds");
  const field = page.getByRole("searchbox", { name: "Find a bird" });
  const says = page.getByRole("status");
  await expect(says).toHaveText("144 birds");
  await expect(page.locator('.moon-search-index > [data-l="x"]')).not.toHaveAttribute("data-on", "");
  await field.fill("go");
  await expect(says).toContainText("7 birds");
  // goldfinch, goose, goshawk
  await expect(page.locator(lit)).toHaveText(["l", "o", "s"]);
  // any order, from the beginnings of words
  await field.fill("ow ba");
  await expect(page.getByRole("listitem")).toHaveText(["Barn owl"]);
});

test("a letter is pressed on the index, and typed", async ({ page }) => {
  await open(page, "/preview/search?state=birds");
  await page.locator('.moon-search-index > [data-l="k"]').hover();
  await expect(page.getByRole("status")).toHaveText("5 birds from here with “k”");
  await page.locator('.moon-search-index > [data-l="k"]').click();
  await expect(page.getByRole("searchbox")).toHaveValue("k");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("off the road, it says where, and goes back", async ({ page }) => {
  await open(page, "/preview/search?state=lost");
  await expect(page.getByRole("status")).toHaveText("Nothing here matches “wrem”");
  await page.getByRole("button", { name: "Back to “wre”, 1" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("wre");
  await expect(page.getByRole("listitem")).toHaveText(["Wren"]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("searchbox").blur();
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox")).toBeFocused();
});
