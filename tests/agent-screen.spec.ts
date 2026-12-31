import { middle, phone } from "./finger";
import { expect, open, sound, test } from "./look";

test("it warns before each press, and won't pay without a yes", async ({ page }) => {
  await open(page, "/preview/agent-screen");
  const main = page.locator("main");
  await expect(main.getByText("Next: press “6”")).toBeVisible();
  await page.waitForTimeout(900);
  await expect(main.locator("[data-people='6']")).toHaveAttribute("aria-pressed", "false");
  await expect(main.locator("[data-people='6']")).toHaveAttribute("aria-pressed", "true", { timeout: 6000 });
  await expect(main.getByText("It won’t do this without you")).toBeVisible({ timeout: 12000 });
  await page.waitForTimeout(3000);
  await expect(main.getByText("Your room is booked")).toHaveCount(0);
  await main.getByRole("button", { name: "Let it" }).click();
  await expect(main.getByText("Friday 8 January, 14:00, for 6")).toBeVisible();
});

test("caught by the hand, nothing is pressed; what you do is left alone", async ({ page }) => {
  await open(page, "/preview/agent-screen");
  const main = page.locator("main");
  await page.waitForTimeout(1100);
  const hand = await middle(page, ".moon-screen-hand");
  await page.mouse.move(...hand);
  await page.mouse.down();
  await page.mouse.move(hand[0] + 90, hand[1] + 50, { steps: 6 });
  await expect(main.getByText("You have it. It’s waiting")).toBeVisible();
  await page.mouse.up();
  await page.waitForTimeout(2600);
  await expect(main.locator("[data-people='6']")).toHaveAttribute("aria-pressed", "false");
  await main.getByRole("button", { name: "10", exact: true }).click();
  await main.getByRole("button", { name: "16:00" }).click();
  await main.getByRole("button", { name: "Give it back" }).click();
  await expect(main.getByText("Next: write “Northfield Studio”")).toBeVisible();
  await expect(main.getByText("Press “Book, £140”")).toBeVisible({ timeout: 8000 });
});

test("on a phone: a finger on the page stops it, and the outline is round its target", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/agent-screen");
  await page.waitForTimeout(300);
  const [ring, target] = await Promise.all([page.locator(".moon-screen-ring").boundingBox(), page.locator("[data-people='6']").boundingBox()]);
  expect(Math.abs(ring!.x + ring!.width / 2 - target!.x - target!.width / 2)).toBeLessThan(1.5);
  await page.waitForTimeout(700);
  await finger.down(await middle(page, ".moon-screen-hand"));
  await finger.to([300, 440]);
  await finger.up();
  await expect(page.getByText("You have it. It’s waiting")).toBeVisible();
  await page.waitForTimeout(2200);
  await expect(page.locator("[data-people='6']")).toHaveAttribute("aria-pressed", "false");
  expect(wrong).toEqual([]);
  await close();
});

sound("agent-screen", ["booking", "asks", "yours", "picture", "long", "rtl"]);
