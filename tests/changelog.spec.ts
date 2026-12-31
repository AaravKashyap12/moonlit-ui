import { expect, open, test } from "./watch";

test("saying what you have leaves only what you have missed", async ({ page }) => {
  await open(page, "/preview/changelog");
  await expect(page.getByRole("heading", { level: 4 })).toHaveCount(6);
  await page.getByRole("combobox", { name: "The version you have" }).click();
  await page.getByRole("option", { name: "4.0.0" }).click();
  await expect(page.getByRole("heading", { level: 4 })).toHaveCount(4);
  await expect(page.getByText("You are here").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByText("0 of 1")).toBeVisible();
  await page.getByRole("checkbox", { name: /notify\(\) now waits/ }).click();
  await expect(page.getByText("All done")).toBeVisible();
  // what you have is folded, not gone
  await page.getByRole("button", { name: "One package instead of four" }).click();
  await expect(page.getByText("Shared folders")).toBeVisible();
});

test("the latest is said to be the latest, and the command is copied", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/changelog?state=since");
  await expect(page.getByText("0 of 3")).toBeVisible();
  if (browserName === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy the command" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npm install fieldnotes@4.2.0");
  }
  await page.locator("article").first().getByRole("button", { name: "I have this" }).click({ force: true });
  await expect(page.getByText("You have the latest")).toBeVisible();
  // and with nothing to install, there is no command
  await expect(page.getByRole("button", { name: "Copy the command" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
