import { expect, open, test } from "./watch";

test("owed: what is with other people, and asking sooner", async ({ page }) => {
  await open(page, "/preview/owed?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("£4,233 of yours is with other people, on an ordinary day. You give them 30 days, and they keep it for 35. Today it is £4,350.");
  await main.getByRole("button", { name: "Ask for it in 14 days" }).click();
  await expect(told).toHaveAccessibleName(/^£2,\d{3} would be with other people/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await main.getByRole("group", { name: /^Every bill/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(main.locator("[aria-live=polite]")).toContainText(/Kept for \d+ days/);
  const ask = main.getByRole("listitem").filter({ hasText: "Bruun" }).getByRole("button", { name: "Ask again" });
  await ask.click();
  await expect(main.getByRole("listitem").filter({ hasText: "Bruun" }).getByRole("button", { name: "Asked" })).toBeDisabled();
  await open(page, "/preview/owed?state=paid");
  await expect(main.getByRole("heading", { level: 3 })).toHaveCount(0);
});
