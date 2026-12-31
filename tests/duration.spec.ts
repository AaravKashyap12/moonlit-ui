import { expect, open, test } from "./watch";

test("it says how many were done in that time, and offers a wiser one", async ({ page }) => {
  await open(page, "/preview/duration?state=hope");
  const field = page.getByRole("textbox", { name: "Proofreading, how long" });
  const says = page.getByRole("status");
  await expect(says).toHaveText("2 of the last 9 were done in that time");
  await expect(page.getByText("Done at 10:15")).toBeVisible();
  await page.getByRole("button", { name: "Make it 1 h 15 min" }).click();
  await expect(field).toHaveValue("1 h 15 min");
  await expect(says).toHaveText("7 of the last 9 were done in that time");
  await expect(page.locator(".moon-duration-field > i[data-done]")).toHaveCount(7);
});

test("reads a length of time as it is said", async ({ page }) => {
  await open(page, "/preview/duration?state=hope");
  const field = page.getByRole("textbox", { name: "Proofreading, how long" });
  for (const [typed, reads] of [["an hour and a half", "1 h 30 min"], ["half an hour", "30 min"], ["1h30", "1 h 30 min"], ["1:05", "1 h 5 min"], ["2.5 hours", "2 h 30 min"], ["90", "1 h 30 min"], ["two hours 10", "2 h 10 min"]]) {
    await field.fill(typed);
    await field.press("Enter");
    await expect(field).toHaveValue(reads);
  }
  await field.fill("soon");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("status")).toHaveText("Try 45 min, 1h 30 or half an hour");
  await field.press("Escape");
  await expect(field).toHaveValue("2 h 10 min");
});

test("the line is pulled, and moved by keys", async ({ page }) => {
  await open(page, "/preview/duration?state=hope");
  const f = (await page.locator(".moon-duration-field").boundingBox())!;
  await page.mouse.move(f.x + f.width * 0.3, f.y + 40);
  await page.mouse.down();
  await page.mouse.move(f.x + f.width - 2, f.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("status")).toContainText("All 9 of the last ones were done in that time");
  const line = page.getByRole("slider");
  const was = Number(await line.inputValue());
  await line.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(line).toHaveValue(String(was - 5));
});
