import { expect, open, test } from "./watch";

test("a talk is settled, folded, found and opened again", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/preview/chat-app");
  await page.getByRole("button", { name: "Settle it", exact: true }).click();
  await expect(page.getByText("Fold 6 messages behind this")).toBeVisible();
  await page.getByRole("button", { name: "Begin one message later" }).click();
  await expect(page.getByText("Fold 5 messages behind this")).toBeVisible();
  await page.getByRole("button", { name: "Begin one message earlier" }).click();
  await page.getByRole("textbox", { name: "What was decided" }).fill("We launch on Thursday at 10");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "We launch on Thursday at 10" })).toBeVisible();
  await expect(page.getByText("Wednesday is pay day")).toBeHidden();
  const list = page.getByRole("complementary", { name: "Decided here" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("navigation", { name: "Rooms" }).getByRole("button", { name: /Launch/ })).toContainText("We launch on Thursday at 10");
  await page.getByRole("button", { name: /6 messages, 9 min/ }).click();
  await expect(page.getByText("Wednesday is pay day")).toBeVisible();
});

test("agreeing offers to settle, and a message is sent, on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/chat-app");
  await page.getByRole("button", { name: /Support/ }).click();
  await expect(page.getByRole("button", { name: "Settle it", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: /1 agrees\s*: Priya/ }).click();
  await expect(page.getByRole("button", { name: "Settle it", exact: true })).toBeVisible();
  const box = page.getByRole("textbox", { name: "Write in Support" });
  await box.fill("I’ll write to them.");
  await box.press("Enter");
  await expect(page.getByRole("log")).toContainText("I’ll write to them.");
  await page.getByRole("button", { name: "Back to the rooms" }).click();
  await expect(page.getByRole("button", { name: /Everyone/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("a room where nothing has been said says so", async ({ page }) => {
  await open(page, "/preview/chat-app?state=new");
  await expect(page.getByRole("log")).toContainText("Nothing has been said in Garden");
  await expect(page.getByRole("button", { name: /Garden/ })).toContainText("Nothing said yet");
  await page.getByRole("textbox", { name: "Write in Garden" }).fill("Who has the keys?");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log")).toContainText("Who has the keys?");
  await expect(page.getByRole("log")).not.toContainText("Nothing has been said");
});

test("people who have a picture are shown by it, and the rest by their initials", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/preview/chat-app/faces");
  await expect(page.locator('img[src="/art/face-ines.avif"]').first()).toBeVisible();
  await expect(page.locator('img[src="/art/face-mei.avif"]').first()).toBeVisible();
  await expect(page.getByText("TL", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("IM", { exact: true })).toHaveCount(0);
});
