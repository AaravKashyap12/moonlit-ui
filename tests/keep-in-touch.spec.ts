import { expect, open, test } from "./watch";

test("keep in touch: who is quiet by their own measure, and tying the end", async ({ page }) => {
  await open(page, "/preview/keep-in-touch?state=quiet");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName(/^Three people have gone quiet\./);
  await main.getByRole("button", { name: "I’ve rung Marek" }).click();
  await expect(told).toHaveAccessibleName(/^Two people/);
  await main.getByRole("button", { name: "You’ve spoken to Ines" }).click();
  await main.getByRole("button", { name: "You’ve spoken to Dad" }).click();
  await expect(told).toHaveAccessibleName(/^Nobody has gone quiet/);
  await main.getByRole("button", { name: "You haven’t spoken to Dad after all" }).click();
  await expect(told).toHaveAccessibleName(/^One person has gone quiet/);
  // two months is nothing to somebody you ring every two months
  await expect(main.getByRole("listitem").filter({ hasText: "Pia" })).toContainText("usually 2 months");
});
