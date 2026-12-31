import { expect, open, test } from "./watch";

test("booking: door to door, and what doesn’t fit steps aside", async ({ page }) => {
  await open(page, "/preview/booking?state=open");
  const main = page.locator("main");
  await expect(main).toContainText("Leave at 11:05, home by 12:45");
  await main.getByRole("radio", { name: /^14:30/ }).click();
  await expect(main).toContainText("Leave at 14:05, home by 15:32");
  await main.getByRole("textbox", { name: "Minutes to get there" }).fill("40");
  await page.keyboard.press("Tab");
  await expect(main).toContainText("Leave at 13:50, home by 15:47");
  const back = main.getByRole("slider", { name: "Have to be back by" });
  await back.focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowLeft");
  await expect(back).toHaveAttribute("aria-valuetext", "15:30");
  await expect(main.getByRole("radio", { name: /^14:30/ })).toHaveAccessibleName(/back too late/);
  await expect(main).toContainText("Five of these fit");
});

test("booking: books it, or says that somebody was quicker", async ({ page }) => {
  await open(page, "/preview/booking?state=open");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Book 11:30" }).click();
  await expect(main.getByLabel("Name")).toBeFocused();
  await main.getByLabel("Name").fill("Sample Person");
  await main.getByLabel("Email").fill("name@example.com");
  await main.getByRole("button", { name: "Book 11:30" }).click();
  await expect(main).toContainText("Booked for Thursday 14 January at 11:30");
  const file = await main.getByRole("link", { name: /calendar/ }).getAttribute("href");
  expect(decodeURIComponent(file!)).toContain("DTSTART:20270114T110500");
  await open(page, "/preview/booking?state=taken");
  await main.getByLabel("Name").fill("Sample Person");
  await main.getByLabel("Email").fill("name@example.com");
  await main.getByRole("button", { name: "Book 11:30" }).click();
  await expect(main.getByRole("alert")).toContainText("Somebody has just taken that one");
  await expect(main.getByLabel("Name")).toHaveValue("Sample Person");
});

test("booking: a day with nothing left leads to one that has, or to the nearest", async ({ page }) => {
  await open(page, "/preview/booking?state=tight");
  const main = page.locator("main");
  const back = main.getByRole("slider", { name: "Have to be back by" });
  await back.focus();
  for (let i = 0; i < 11; i++) await page.keyboard.press("ArrowLeft");
  await expect(main).toContainText("Nothing fits, on any day soon.");
  await main.getByRole("button", { name: "The nearest is 10:00, home by 11:36" }).click();
  await expect(main).toContainText("Leave at 09:00, home by 11:36");
  await main.getByRole("slider", { name: "Can’t leave before" }).focus();
  await page.keyboard.press("Home");
  await back.focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await expect(main).toContainText("Nothing on Thursday fits.");
  await main.getByRole("button", { name: /^Go to \w+day/ }).click();
  await expect(main.getByRole("heading", { level: 3 })).not.toHaveText("Thursday 14 January");
  await expect(main).toContainText("Leave at 08:00, home by 10:30");
});
