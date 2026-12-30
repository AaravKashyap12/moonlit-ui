import { expect, open, test } from "./watch";

const notes = (page: import("@playwright/test").Page, which: string) => page.locator(`.moon-money-note${which}`).count();

test("groups figures as they come, and the caret keeps its place", async ({ page }) => {
  await open(page, "/preview/money?state=empty");
  const field = page.getByRole("textbox", { name: "To Ines" });
  await field.click();
  await field.pressSequentially("1234.5");
  await expect(field).toHaveValue("£1,234.5");
  // a figure put in the middle stays under the hand
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("99");
  await expect(field).toHaveValue("£129,934.5");
  await field.fill("1250/2");
  await field.press("Enter");
  await expect(field).toHaveValue("£625");
  await expect(page.locator(".moon-money-words")).toHaveText("Six hundred and twenty-five pounds");
  await field.fill("");
  await field.blur();
  await expect(page.locator(".moon-money-words")).toHaveText("Nothing yet");
});

test("the notes go from one pile to the other, and none is lost", async ({ page }) => {
  await open(page, "/preview/money?state=send");
  const all = await notes(page, "");
  const mine = await notes(page, "[data-mine]");
  const field = page.getByRole("textbox", { name: "To Ines" });
  await field.fill("£2,500");
  expect(await notes(page, "")).toBe(all);
  expect(await notes(page, "[data-mine]")).toBe(mine - 25); // £1,250 more, in fifties
  await field.fill("£12,500");
  await expect(page.locator(".moon-money-left")).toContainText("£8,679.60 short");
  await expect(page.locator(".moon-money-words")).toContainText("About 10 times your usual £1,250.");
  expect(await notes(page, "[data-mine]")).toBe(0);
  expect(await notes(page, "[data-owed]")).toBeGreaterThan(30);
});

test("yen has no small coins", async ({ page }) => {
  await open(page, "/preview/money?state=yen");
  const field = page.getByRole("textbox");
  await field.fill("5000.75");
  await expect(field).toHaveValue(/^[¥￥]500,075$/);
  await field.press("ArrowUp");
  await expect(page.locator(".moon-money-words")).toHaveText("Five hundred thousand and seventy-six yen");
});
