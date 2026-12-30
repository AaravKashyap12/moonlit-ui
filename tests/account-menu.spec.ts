import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const places = (page: Page) => page.getByRole("region", { name: "Where you are signed in" });

test("the strange one is marked, read about, and put out", async ({ page }) => {
  await open(page, "/preview/account-menu?state=page");
  const you = page.getByRole("button", { name: "Your account, Ada Lindqvist. One place you may not know" });
  await you.click();
  await expect(places(page)).toContainText("Signed in on 4 screens");
  await expect(places(page)).toContainText("Is it yours?");
  await expect(places(page)).toContainText("New, Tuesday, 02:14, Lisbon");
  await places(page).getByRole("button", { name: "Sign out A computer" }).click();
  await expect(places(page)).toContainText("Signed in on 3 screens");
  // it stays where it was, dark
  await expect(places(page).getByRole("button", { name: "A computer, signed out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(places(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Your account, Ada Lindqvist", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Your account/ }).click();
  await expect(places(page).getByRole("button", { name: /^A computer/ })).toHaveCount(0);
});

test("all the others at once, and you stay", async ({ page }) => {
  await open(page, "/preview/account-menu");
  await places(page).getByRole("button", { name: "Sign out the rest" }).click();
  await expect(places(page)).toContainText("Signed in only here");
  await expect(places(page).getByRole("button", { name: /signed out$/ })).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
});

test("it was theirs after all", async ({ page }) => {
  await open(page, "/preview/account-menu");
  await places(page).getByRole("button", { name: "Yes, A computer is mine" }).click();
  await expect(places(page)).not.toContainText("Is it yours?");
  await expect(places(page).getByRole("button", { name: "Sign out A computer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Your account, Ada Lindqvist", exact: true })).toBeAttached();
});

test("by keyboard, and an item shuts it", async ({ page }) => {
  await open(page, "/preview/account-menu?state=page");
  const you = page.getByRole("button", { name: /^Your account/ });
  await you.focus();
  await page.keyboard.press("Enter");
  // not on a button that signs people out
  await expect(page.locator(".moon-account-pop")).toBeFocused();
  await places(page).getByRole("button", { name: "Kitchen" }).focus();
  await page.keyboard.press("Enter");
  await expect(places(page)).toContainText("Three weeks ago, Leith");
  await page.getByRole("button", { name: "Settings" }).focus();
  await page.keyboard.press("Enter");
  await expect(places(page)).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Settings, opened" })).toBeVisible();
  await expect(you).toBeFocused();
});
