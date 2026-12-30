import { expect, open, test } from "./watch";

test("invoice: says what is different, why, and what the next one will be", async ({ page }) => {
  await open(page, "/preview/invoice?state=more");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("£123.60 more than November");
  await expect(main.getByRole("row", { name: /People/ })).toContainText("+£36.00");
  await expect(main.getByRole("row", { name: /Guest links/ })).toContainText("You turned them off");
  await expect(main.getByRole("row", { name: /In all/ })).toContainText("£391.20");
  await expect(main).toContainText("About £319.20");
  await main.getByRole("button", { name: "Ask about People" }).click();
  await page.getByLabel("Your question").fill("Who joined on the 9th?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(main.getByRole("row", { name: /People/ })).toContainText("You asked: “Who joined on the 9th?”");
  await main.getByRole("button", { name: "Pay by card" }).click();
  await expect(main).toContainText("Paid on 4 January");
});

test("invoice: the same, the first, and late", async ({ page }) => {
  await open(page, "/preview/invoice?state=same");
  await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText("Exactly the same as November");
  await open(page, "/preview/invoice?state=first");
  await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveText("£319.20 for December");
  await expect(page.locator("main").getByRole("columnheader", { name: "November" })).toHaveCount(0);
  await open(page, "/preview/invoice?state=late");
  await expect(page.locator("main")).toContainText("9 days late");
});
