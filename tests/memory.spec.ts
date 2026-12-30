import { fallsWith } from "../registry/moonlit/memory-rests";
import { expect, open, sound, test } from "./look";

test("a guess falls only when nothing it rests on is left", () => {
  const f = [{ id: "a" }, { id: "b" }, { id: "g", guess: true, because: ["a", "b"] }, { id: "h", guess: true, because: ["g"] }];
  expect(fallsWith(f, ["a"])).toEqual(["a"]);
  expect(fallsWith(f, ["a", "b"])).toEqual(["a", "b", "g", "h"]);
});

test("where it came from, then taken back with the guess on it, lifted, and gone for good", async ({ page }) => {
  await open(page, "/preview/memory");
  const main = page.locator("main");
  const client = main.getByRole("button", { name: "Halden Press" });
  await client.click();
  await expect(main.getByText("Halden are nearly half our work")).toBeVisible();
  await expect(main.getByText("1 guess will go with it")).toBeVisible();
  await expect(main.locator("[data-falls]")).toContainText("worried about money");
  await main.getByRole("button", { name: "Forget it" }).click();
  await expect(main.getByText("2 things forgotten")).toBeVisible();
  await expect(main.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(main.locator("[data-gone]")).toHaveCount(0);
  await client.focus();
  await page.keyboard.press("Delete");
  await expect(main.locator("[data-gone]")).toHaveCount(2);
  await expect(main.getByText("Halden Press")).toHaveCount(0, { timeout: 9000 });
  await expect(main.getByText("worried about money")).toHaveCount(0);
  await expect(main.getByText("print studio in Leeds")).toBeVisible();
});

test("a guess can be traced, confirmed or put right", async ({ page }) => {
  await open(page, "/preview/memory?state=guess");
  const main = page.locator("main");
  await expect(main.getByText("2 are guesses")).toBeVisible();
  await main.getByRole("listitem").getByRole("button").click();
  await expect(main.getByText("You can look at my calendar.")).toBeVisible();
  await main.getByRole("button", { name: /don’t work on Fridays/ }).click();
  await main.getByRole("button", { name: "That’s right" }).click();
  await expect(main.getByText("1 is a guess")).toBeVisible();
  await main.getByRole("button", { name: "Change" }).click();
  await main.getByRole("textbox", { name: "Change" }).fill("work every day but Sunday");
  await page.keyboard.press("Enter");
  await expect(main.getByRole("button", { name: "work every day but Sunday" })).toBeFocused();
});

test("everything can go at once", async ({ page }) => {
  await open(page, "/preview/memory");
  await page.getByRole("button", { name: "Forget everything" }).click();
  await expect(page.getByText("It knows nothing about you.")).toBeVisible({ timeout: 9000 });
});

sound("memory", ["you", "said", "guess", "empty", "long", "rtl"]);
