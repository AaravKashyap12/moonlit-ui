import { expect, open, test } from "./watch";

test("checkout: the days move with the way it is sent, then it is paid", async ({ page }) => {
  await open(page, "/preview/checkout?state=filled");
  const main = page.locator("main");
  const days = main.getByRole("list").last();
  await expect(days).toContainText("£23.00 leaves the card ending 4242");
  await expect(days).toContainText("SMALLHOURS BRISTOL");
  await expect(days).toContainText("Friday 15 JanuaryAt your door");
  await expect(days).toContainText("Friday 12 FebruaryLast day to send it back");
  await main.getByRole("radio", { name: /Tomorrow/ }).click();
  await expect(days).toContainText("TomorrowAt your door");
  await expect(days).toContainText("Wednesday 10 February");
  await main.getByRole("button", { name: "Pay £28.95" }).click();
  await expect(main.getByRole("heading", { name: "It’s yours, Sample" })).toBeVisible();
  await expect(days).toContainText("£28.95 has left");
});

test("checkout: says what is wrong, and goes to the first of it", async ({ page }) => {
  await open(page, "/preview/checkout?state=empty");
  const main = page.locator("main");
  await main.getByLabel("Number", { exact: true }).fill("4242424242424224");
  await main.getByLabel("Expires").fill("0420");
  await main.getByRole("button", { name: /^Pay/ }).click();
  await expect(main.getByLabel("Email")).toBeFocused();
  await expect(main).toContainText("two have changed places");
  await expect(main).toContainText("This card has run out.");
  await main.getByLabel("Email").fill("name@example.com");
  await expect(main).not.toContainText("Write it in full");
});

test("checkout: when the bank says no, nothing was taken", async ({ page }) => {
  await open(page, "/preview/checkout?state=refused");
  const main = page.locator("main");
  await main.getByRole("button", { name: /^Pay/ }).click();
  await expect(main.getByRole("alert")).toContainText("nothing was taken");
  await expect(main.getByRole("button", { name: /^Pay/ })).toBeEnabled();
});
