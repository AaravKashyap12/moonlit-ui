import type { Page } from "@playwright/test";
import { expect, open, sound, test } from "./look";

const chip = (page: Page, name: string) => page.getByRole("button", { name });
/** Pulls a chip, and leaves it in the hand. */
const pull = async (page: Page, name: string, dx: number, dy = 0) => {
  const b = (await chip(page, name).boundingBox())!;
  await page.mouse.move(b.x + 20, b.y + 16);
  await page.mouse.down();
  await page.mouse.move(b.x + 20 + dx, b.y + 16 + dy, { steps: 10 });
};

test("pulled, it says more, the letter answers, and nothing else in the row moves", async ({ page }) => {
  await open(page, "/preview/suggestions");
  const before = (await chip(page, "Firmer").boundingBox())!;
  await pull(page, "Shorter", 50);
  await expect(chip(page, "Half as long")).toBeVisible();
  await expect(page.getByText("When might we expect it?")).toBeVisible();
  await page.mouse.move((await chip(page, "Half as long").boundingBox())!.x + 125, before.y + 16, { steps: 6 });
  await expect(chip(page, "One sentence")).toBeVisible();
  expect((await chip(page, "Firmer").boundingBox())!.x).toBe(before.x);
  await page.mouse.up();
  await expect(page.getByText("Asked for: One sentence.")).toBeVisible();
  await expect(page.getByText("Ines, when will invoice 2039")).toBeVisible();
  await expect(chip(page, "Shorter")).toBeVisible();
});

test("moving away changes nothing; a plain press asks for the least", async ({ page }) => {
  await open(page, "/preview/suggestions");
  await pull(page, "Firmer", 95);
  await expect(page.getByText("pass the debt to our solicitor", { exact: false })).toBeVisible();
  await page.mouse.move(400, 40, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText("I hope the spring list is going well").last()).toBeVisible();
  await expect(page.getByText("Asked for")).toHaveCount(0);
  await chip(page, "Firmer").click();
  await expect(page.getByText("Asked for: A little firmer.")).toBeVisible();
  await chip(page, "Add my phone number").click();
  await expect(page.getByText("020 7946 0182", { exact: false }).last()).toBeVisible();
});

test("by keyboard, and in either reading direction", async ({ page }) => {
  await open(page, "/preview/suggestions");
  await chip(page, "Shorter").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(chip(page, "Half as long")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(chip(page, "Shorter")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Asked for: A little shorter.")).toBeVisible();
  await open(page, "/preview/suggestions?state=rtl");
  await chip(page, "أقصر").focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Asked: أقصر قليلًا")).toBeVisible();
});

test("on a phone a pulled chip stays inside the window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "/preview/suggestions?state=start");
  await pull(page, "Who owes us money?", 96);
  const box = (await page.locator(".moon-suggest-chip[data-pulled]").boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(321);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.mouse.up();
  await expect(page.getByText("Asked: Who owes us money, and write to each of them")).toBeVisible();
});

sound("suggestions", ["reply", "start", "long", "rtl"]);
