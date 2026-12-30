import { expect, open, test } from "./watch";

test("it works out the time, and moves the plan to tomorrow", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/preview/call-to-action");
  await expect(page.getByRole("heading", { level: 2 })).toHaveAccessibleName("Start now, and it’s sent by 14:31.");
  await page.getByRole("tab", { name: "Tomorrow at 9" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveAccessibleName("Start tomorrow, and it’s sent by 09:11 on Friday.");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Put it in my calendar" }).click()]);
  expect(file.suggestedFilename()).toBe("set-up-fieldnotes.ics");
  const text = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
  expect(text).toMatch(/BEGIN:VEVENT[\s\S]*DTSTART:2026121[78]T\d{6}Z[\s\S]*SUMMARY:Set up Fieldnotes/);
  await expect(page.getByRole("button", { name: /Saved/ })).toBeVisible();
});

test("on a phone the minutes run down, on the reader’s own clock", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "/preview/call-to-action?state=live");
  const by = await page.evaluate(() => { const d = new Date(Date.now() + 11 * 60000); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; });
  await expect(page.getByRole("heading", { level: 2 })).toHaveAccessibleName(`Start now, and it’s sent by ${by}.`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
