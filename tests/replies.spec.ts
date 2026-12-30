import { expect, open, test } from "./watch";

test("replies: three looks a day, and what it costs", async ({ page }) => {
  await open(page, "/preview/replies?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName(/^51 times .* Half of them heard within 1 h 32, and nobody waited more than 29 h 21/);
  await main.getByRole("button", { name: "Look three times a day" }).click();
  await expect(told).toHaveAccessibleName(/^15 times .* nobody waited more than 15 h 55/);
  const first = main.getByRole("slider", { name: "Look number 1" });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(first).toHaveAttribute("aria-valuetext", "10:00");
  await expect(told).toHaveAccessibleName(/nobody waited more than 16 h 55/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await expect(told).toHaveAccessibleName(/^51 times/);
});

test("replies: who it was, and whoever is waiting", async ({ page }) => {
  await open(page, "/preview/replies?state=was");
  const main = page.locator("main");
  await main.getByRole("group", { name: /^Every message/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(main.locator("[aria-live=polite]")).toContainText(/Answered at \d\d:\d\d, after/);
  await main.getByRole("button", { name: "Answer Marek" }).click();
  await expect(main.getByRole("heading", { level: 3 })).toHaveText("Two people are waiting still");
});
