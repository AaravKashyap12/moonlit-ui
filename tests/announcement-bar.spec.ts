import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const bar = (page: Page) => page.getByRole("region", { name: "Notice" });

test("the words follow the clock, and the line is to scale", async ({ page }) => {
  await open(page, "/preview/announcement-bar");
  await expect(bar(page)).toContainText("We are moving the shop tonight.");
  await expect(bar(page)).toContainText("22:00 to 01:00, your time");
  await expect(bar(page).locator(".moon-announce-gap")).toHaveText("in 3 h 20 min");
  const [gap, span] = await Promise.all([bar(page).locator(".moon-announce-gap").boundingBox(), bar(page).locator(".moon-announce-span").boundingBox()]);
  // 3 h 20 min against 3 h
  expect(gap!.width / span!.width).toBeCloseTo(200 / 180, 1);
  const clock = page.getByRole("slider", { name: /^Move the clock/ });
  await clock.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("PageUp");
  await page.keyboard.press("End");
  await expect(bar(page)).toContainText("The shop is open again.");
  await bar(page).getByRole("button", { name: "Close" }).click();
  await expect(bar(page)).toHaveCount(0);
});

test("put away, the line stays, and brings the words back", async ({ page }) => {
  await open(page, "/preview/announcement-bar?state=during");
  await expect(bar(page)).toContainText("Orders wait until it is over.");
  await expect(bar(page)).toContainText("Until tomorrow 01:00, your time");
  const tall = (await bar(page).boundingBox())!.height;
  await bar(page).getByRole("button", { name: "Put the words away" }).click();
  const line = bar(page).getByRole("button", { name: "Show the notice. It is over in 1 h 10 min." });
  await expect(line).toBeVisible();
  await expect.poll(async () => (await bar(page).boundingBox())!.height).toBeLessThan(32);
  await expect(line).toContainText("1 h 10 min left");
  await line.focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => Math.round((await bar(page).boundingBox())!.height)).toBe(Math.round(tall));
});

test("with little time to go, the words find room elsewhere", async ({ page }) => {
  await page.setViewportSize({ width: 330, height: 640 });
  await open(page, "/preview/announcement-bar?state=during");
  await expect(bar(page).locator(".moon-announce-gap")).toHaveText("1 h 10 min left");
  const clock = page.getByRole("slider", { name: /^Move the clock/ });
  const line = bar(page).locator(".moon-announce-line");
  // the ruler starts at six and goes by five minutes
  const set = async (minutes: number) => clock.fill(String(minutes / 5));
  await page.waitForTimeout(50);
  await set(225);
  await expect(line).toContainText("in 15 min, for 3 h");
  await set(410);
  await expect(line).toContainText("10 min left");
});

test("left to itself it keeps its own time", async ({ page }) => {
  await open(page, "/preview/announcement-bar?state=away");
  await expect(bar(page).getByRole("button", { name: "Show the notice. It begins in 3 h 20 min and lasts 3 h." })).toBeVisible();
  await expect(bar(page).getByRole("button", { name: "Put the words away" })).toBeHidden();
});
