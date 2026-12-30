import { expect, open, test } from "./watch";

test("article: as long as you have, and opened where it was cut", async ({ page }) => {
  await open(page, "/preview/article?state=all");
  const main = page.locator("main");
  await expect(main).toContainText("There is one taxi in the town");
  await expect(main).toContainText("That is all of it: 509 words.");
  await main.getByRole("button", { name: "Only the point of it" }).click();
  await expect(main).not.toContainText("There is one taxi in the town");
  await expect(main).toContainText("On paper, everybody got home.");
  await main.getByRole("button", { name: "Read the 2 sentences left out here" }).first().click();
  await expect(main).toContainText("There is one taxi in the town");
  await expect(main).not.toContainText("A letter was written.");
  const have = main.getByRole("slider", { name: "How long you have" });
  await have.focus();
  await page.keyboard.press("End");
  await expect(have).toHaveAttribute("aria-valuetext", "2½ minutes");
  await expect(main).toContainText("A letter was written.");
});
