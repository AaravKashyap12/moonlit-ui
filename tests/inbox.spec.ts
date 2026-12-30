import { expect, open, test } from "./watch";

test("answers write the reply, can be changed, and the letter is sent", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/preview/inbox");
  const reply = page.getByRole("textbox", { name: "Reply to Ines Moreau" });
  await page.getByRole("button", { name: "Yes, Thursday" }).click();
  await expect(reply).toHaveValue("Hi Ines,\nThursday at 10 is good for me.\n\nAda");
  await page.getByRole("button", { name: "Keep Tuesday" }).click();
  await expect(reply).toHaveValue("Hi Ines,\nLet’s keep Tuesday, and record it for Lisbon.\n\nAda");
  await page.getByRole("button", { name: "Mei", exact: true }).click();
  await expect(reply).toHaveValue(/Lisbon\.\nMei should sign it/);
  await expect(page.getByText("2 of 3")).toBeVisible();
  await reply.press("ControlOrMeta+Enter");
  await expect(page.getByRole("button", { name: "File it and open the next" })).toBeInViewport();
  await page.getByRole("button", { name: "File it and open the next" }).click();
  await expect(page.getByRole("heading", { name: "Two words for the settings page" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Launch day, three small things" })).toBeVisible();
});

test("works from the keyboard, and stays quiet while you type", async ({ page }) => {
  await open(page, "/preview/inbox");
  await page.keyboard.press("j");
  await expect(page.getByRole("heading", { name: "Two words for the settings page" })).toBeVisible();
  await page.keyboard.press("/");
  await page.keyboard.type("invoice");
  await expect(page.locator("[data-letter]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-letter]")).toHaveCount(7);
  await page.keyboard.press("e");
  await expect(page.locator("[data-letter]")).toHaveCount(6);
});

test("on a phone the letter covers the list, and back returns to it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/inbox");
  await expect(page.getByRole("heading", { name: "Launch day, three small things" })).toBeHidden();
  await page.locator("[data-letter=words]").click();
  await expect(page.getByRole("heading", { name: "Two words for the settings page" })).toBeVisible();
  await page.getByRole("button", { name: "Back to the letters" }).click();
  await expect(page.locator("[data-letter=words]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
