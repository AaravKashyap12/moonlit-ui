import type { Page } from "@playwright/test";
import { expect, open, sound, test } from "./look";

const row = (page: Page, label: string) => page.locator("main li", { hasText: label });

test("carried over the line, it's ready in time, and the rest say what that costs them", async ({ page }) => {
  await open(page, "/preview/task-queue");
  await expect(page.getByText("2 of 5 ready when you’re back")).toBeVisible();
  await expect(row(page, "Order paper")).toContainText("15:11");
  const grip = (await page.getByRole("button", { name: "Move Order paper for January" }).boundingBox())!;
  await page.mouse.move(grip.x + 10, grip.y + 16);
  await page.mouse.down();
  await page.mouse.move(grip.x + 10, grip.y - 170, { steps: 12 });
  await expect(row(page, "three reminders")).toContainText("+6 min");
  await expect(row(page, "Order paper")).toContainText("−53 min");
  await page.mouse.up();
  await expect(page.getByText("3 of 5 ready when you’re back")).toBeVisible();
  await expect(row(page, "Order paper")).toContainText("14:18");
});

test("the line moves with the time, and what's being worked on can't be jumped", async ({ page }) => {
  await open(page, "/preview/task-queue");
  const later = page.getByRole("button", { name: "Back 15 minutes later" });
  await later.click();
  await expect(page.getByText("3 of 5 ready when you’re back")).toBeVisible();
  const line = page.locator(".moon-queue-back");
  await page.waitForTimeout(600);
  const [above, at] = await Promise.all([row(page, "spring list").boundingBox(), line.boundingBox()]);
  expect(Math.abs(at!.y - (above!.y + above!.height))).toBeLessThan(1.5);
  const grip = page.getByRole("button", { name: "Move Write three reminders" });
  await grip.focus();
  await page.keyboard.press("ArrowUp");
  await expect(row(page, "three reminders")).toContainText("14:26");
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "three reminders")).toContainText("14:56");
  await expect(grip).toBeFocused();
  await page.getByRole("button", { name: "Stop Read the spring list for mistakes" }).click();
  await expect(row(page, "three reminders")).toContainText("14:26");
});

test("one that's waiting for you isn't promised", async ({ page }) => {
  await open(page, "/preview/task-queue?state=asking");
  await expect(row(page, "December against the bank")).not.toContainText(":");
  await expect(page.getByText("2 of 5 ready when you’re back")).toBeVisible();
});

sound("task-queue", ["afternoon", "asking", "plain", "empty", "long", "rtl"]);
