import { expect, open, test } from "./watch";

const page_ = "The bakery opens at six, and by half past there is a queue round the corner.";

test("a mark is taken, and put back", async ({ page }) => {
  await open(page, "/preview/proof");
  const text = page.locator(".moon-proof-text");
  await expect(text).toContainText("six in the morning every day, and by");
  const mark = page.getByRole("button", { name: "Take out: in the morning every day" });
  await mark.click();
  await expect(text).toContainText("The bakery opens at six, and by half past six there");
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toHaveText("8 marks by Ines. Press one to take it.");
  await mark.press("Enter");
  await expect(text).toContainText("six in the morning every day, and by");
});

test("all of them, and it reads as it was meant to", async ({ page }) => {
  await open(page, "/preview/proof");
  await page.getByRole("button", { name: "Take all" }).click();
  await expect(page.getByRole("status")).toHaveText("All taken.");
  const said = (await page.locator(".moon-proof-text").innerText()).replace(/\s+/g, " ");
  expect(said).toContain(page_);
  expect(said).toContain("If you’re late there is still tea, and toast. We have used the same oven since 1931 and it has never been cold.");
  await page.getByRole("button", { name: "Put back" }).click();
  await expect(page.getByRole("button", { name: "Change been utilising to used" })).toBeVisible();
});
