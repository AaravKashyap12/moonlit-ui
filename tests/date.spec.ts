import { addDays, format, startOfWeek } from "date-fns";
import { enGB } from "date-fns/locale";
import { expect, keyboardIsFree, open, test } from "./watch";

test("date picker: words ring a day, the arrows move it, Enter inks it", async ({ page }) => {
  await open(page, "/preview/date?state=single");
  const field = page.locator("[data-slot=moon-date-entry]");
  const note = page.locator("[data-slot=moon-date-picker-note]");
  const ring = page.locator("[data-slot=moon-pencil-ring]");
  await expect(field).toHaveValue("next friday");
  await expect(ring).toHaveCount(1);
  expect(await keyboardIsFree(page)).toBe(true);
  const today = new Date();
  const say = (d: Date) => format(d, "PPPP", { locale: enGB });
  const friday = addDays(startOfWeek(addDays(today, 7), { weekStartsOn: 1 }), 4);
  await expect(note).toContainText(say(friday));
  // the line that says how it was read is never under the calendar
  await page.waitForTimeout(500);
  const read = (await note.boundingBox())!;
  const card = (await page.locator("[data-slot=moon-date-picker-popup]").boundingBox())!;
  expect(card.y).toBeGreaterThanOrEqual(read.y + read.height);
  await field.click();
  await field.fill("in 3 weeks");
  await expect(note).toContainText(say(addDays(today, 21)));
  await page.keyboard.press("ArrowDown");
  await expect(note).toContainText(say(addDays(today, 22)));
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue(format(addDays(today, 22), "PP", { locale: enGB }));
  await expect(page.locator("[data-slot=moon-calendar]")).toHaveCount(0);
  await expect(field).toBeFocused();
  await field.fill("yesterday");
  await expect(note).toContainText("isn’t available");
  await expect(ring).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  // a date written out obeys the same limits
  await field.fill("14/12/2020");
  await page.keyboard.press("Enter");
  await expect(note).toContainText("isn’t available");
});
