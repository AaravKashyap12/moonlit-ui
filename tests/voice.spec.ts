import { expect, open, sound, test } from "./look";

test("said, one word put right by saying only that again, then sent and answered", async ({ page }) => {
  await open(page, "/preview/voice");
  await page.getByRole("button", { name: "Start listening" }).click();
  await expect(page.locator(".moon-voice-line > .moon-voice-sound i").first()).toBeVisible();
  const odd = page.getByRole("button", { name: "Holden, not sure" });
  await expect(odd).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Not sure of one word")).toBeVisible();
  const words = await page.locator(".moon-voice-word").allTextContents();
  await odd.click();
  await page.getByRole("button", { name: "Say “Holden” again" }).click();
  // the new sound stands where the word stood, and the others are still there
  const place = await page.evaluate(() => { const l = document.querySelector(".moon-voice-line")!; return [...l.children].findIndex((c) => c.classList.contains("moon-voice-sound")); });
  expect(place).toBe(1);
  await expect(page.getByRole("button", { name: "Halden", exact: true })).toBeVisible({ timeout: 6000 });
  expect(await page.locator(".moon-voice-word").allTextContents()).toEqual(words.map((w) => w.replace("Holden", "Halden")));
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator(".moon-voice-word[data-said]", { hasText: "Friday" })).toBeVisible({ timeout: 6000 });
  await expect(page.getByText("Press, and say it")).toBeVisible({ timeout: 6000 });
});

test("several words are held by drawing across them, or with Shift", async ({ page }) => {
  await open(page, "/preview/voice?state=done");
  const at = async (i: number) => { const b = (await page.locator(`[data-word="${i}"]`).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
  await page.mouse.move(...(await at(1)));
  await page.mouse.down();
  await page.mouse.move(...(await at(3)), { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Say “Holden Press when” again" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator('[data-word="4"]').focus();
  await page.keyboard.press("Enter");
  await page.locator('[data-word="5"]').focus();
  await page.keyboard.press("Shift+Enter");
  await expect(page.locator(".moon-voice-word[data-held]")).toHaveText(["they’ll", "pay"]);
});

sound("voice", ["try", "done", "long", "rtl"]);
