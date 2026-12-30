import { expect, open, test } from "./watch";

test("quotes: the worst first, along to the kindest", async ({ page }) => {
  await open(page, "/preview/quotes?state=six");
  const main = page.locator("main");
  await expect(main.locator("blockquote").filter({ visible: true })).toHaveText(/It lost an hour/);
  await expect(main).toContainText("Six people have said something. These are all of them.");
  const line = main.getByRole("slider");
  await line.focus();
  const before = await line.boundingBox();
  await page.keyboard.press("End");
  await expect(main.locator("blockquote").filter({ visible: true })).toHaveText(/My mother uses it/);
  await expect(line).toHaveAttribute("aria-valuetext", /6 of 6/);
  expect((await line.boundingBox())!.y).toBeCloseTo(before!.y, 0);
});

test("quotes: honest with three, with one, with none, and with some of many", async ({ page }) => {
  await open(page, "/preview/quotes?state=three");
  await expect(page.locator("main blockquote")).toHaveCount(3);
  await expect(page.locator("main").getByRole("slider")).toHaveCount(0);
  await open(page, "/preview/quotes?state=one");
  await expect(page.locator("main")).toContainText("One person has said something. This is it.");
  await open(page, "/preview/quotes?state=none");
  await expect(page.locator("main").getByRole("heading")).toHaveText("Nobody has said anything yet.");
  await open(page, "/preview/quotes?state=some");
  await expect(page.locator("main")).toContainText("These are 6 of 214.");
});
