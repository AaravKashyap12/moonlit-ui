import type { Page } from "@playwright/test";
import { expect, open, sound, test } from "./look";

const order = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main ol > li")].sort((a, b) => a.offsetTop - b.offsetTop).map((l) => l.dataset.key));

test("said and left alone: it's heard after the step in hand, and the list says what it changed", async ({ page }) => {
  await open(page, "/preview/steer");
  const main = page.locator("main");
  await expect(main.getByText("Reads this after “Check them against the bank”")).toBeVisible();
  await main.getByLabel("What to tell it").fill("Don’t send anything yet");
  await page.keyboard.press("Enter");
  await expect(main.getByText("Not read yet")).toBeVisible();
  await expect(main.getByText("It won’t send anything")).toBeVisible({ timeout: 9000 });
  await expect(main.locator("[data-state=dropped]")).toContainText("Send the three emails");
  await expect(main.locator("[data-added]")).toContainText("Leave the drafts for you to send");
});

test("dragged above the step in hand, it stops and reads it now", async ({ page }) => {
  await open(page, "/preview/steer?state=waiting");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Take it back" }).click();
  await expect(main.getByText("Not read yet")).toHaveCount(0);
  await main.getByLabel("What to tell it").fill("Use the new bank file");
  const grip = main.getByRole("slider", { name: "When it hears this" });
  const g = (await grip.boundingBox())!;
  await page.mouse.move(g.x + 13, g.y + 16);
  await page.mouse.down();
  await page.mouse.move(g.x + 13, g.y - 40, { steps: 8 });
  await expect(main.getByText("Stops what it’s doing to read this")).toBeVisible();
  await page.mouse.move(g.x + 13, g.y + 130, { steps: 10 });
  await expect(main.getByText("Reads this when it’s finished")).toBeVisible();
  await page.mouse.move(g.x + 13, g.y - 40, { steps: 10 });
  await page.mouse.up();
  await expect(main.getByLabel("What to tell it")).toBeFocused();
  expect((await order(page)).slice(0, 3)).toEqual(["sread", "slip", "scheck"]);
  await page.keyboard.press("Enter");
  await expect(main.getByText("One step added")).toBeVisible();
});

test("by keyboard, from the grip and from the words; and nothing is lost when its place goes by", async ({ page }) => {
  await open(page, "/preview/steer");
  const main = page.locator("main");
  const grip = main.getByRole("slider", { name: "When it hears this" });
  await grip.focus();
  await page.keyboard.press("ArrowDown");
  await expect(grip).toHaveAttribute("aria-valuetext", "Reads this after “Write to whoever is late”");
  await expect(grip).toBeFocused();
  await page.keyboard.press("ArrowUp");
  const words = main.getByLabel("What to tell it");
  await words.focus();
  await page.keyboard.type("Half a thou");
  await page.keyboard.press("Alt+ArrowUp");
  await expect(main.getByText("Stops what it’s doing to read this")).toBeVisible();
  await expect(words).toBeFocused();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(main.getByText("Reads this after “Write to whoever is late”")).toBeVisible({ timeout: 9000 });
  await expect(words).toBeFocused();
  await page.keyboard.type("ght");
  await expect(words).toHaveValue("Half a thought");
});

sound("steer", ["working", "waiting", "read", "long", "rtl"]);
