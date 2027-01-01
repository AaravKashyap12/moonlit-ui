import { expect, open, test } from "./watch";

test("somebody can never come, and one late evening lets them", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  const who = page.getByRole("list", { name: "Who could come" });
  await expect(who.getByRole("listitem").first()).toHaveText("At work nine to sixcan never come");
  await expect(page.getByRole("status")).toContainText("Thursday until 20:00 would let in those at work nine to six");
  await page.getByRole("button", { name: "Stay open" }).click();
  await expect(who.getByRole("listitem").first()).toContainText("1.5 h, only on Thursday");
  await expect(page.locator(".moon-opening-sign")).toContainText("Thu9 to 8");
  await expect(page.getByRole("slider", { name: "Thursday closes" })).toHaveAttribute("aria-valuetext", "20:00");
});

test("drawn across the days, they all open", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  const g = (await page.locator(".moon-opening-grid").boundingBox())!;
  const at = (h: number, d: number) => [g.x + (g.width * (h - 6)) / 18, g.y + (g.height * (d + 0.5)) / 7] as const;
  await page.mouse.move(...at(10, 5));
  await page.mouse.down();
  await page.mouse.move(...at(14, 6), { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".moon-opening-sign")).toContainText("Sat and Sun10 to 2");
  // an end is pulled
  await page.mouse.move(at(14, 5)[0] - 4, at(14, 5)[1]);
  await page.mouse.down();
  await page.mouse.move(at(16, 5)[0] - 4, at(16, 5)[1], { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("slider", { name: "Saturday closes" })).toHaveAttribute("aria-valuetext", "16:00");
  await expect(page.getByRole("slider", { name: "Sunday closes" })).toHaveAttribute("aria-valuetext", "14:00");
});

test("by keyboard, and a day shut and opened again", async ({ page }) => {
  await open(page, "/preview/opening?state=lunch");
  await expect(page.locator(".moon-opening-sign")).toContainText("Tue to Fri9.30 to 12.30, 2 to 6");
  const opens = page.getByRole("slider", { name: "Tuesday opens, first time" });
  await opens.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(opens).toHaveAttribute("aria-valuetext", "08:15");
  const day = page.getByRole("button", { name: /^Tuesday/ });
  await day.click();
  await expect(day).toHaveAttribute("aria-pressed", "false");
  await day.click();
  await expect(opens).toHaveAttribute("aria-valuetext", "08:15");
});

test("a day whose hours are taken away keeps the keyboard, and Enter brings them back", async ({ page }) => {
  await open(page, "/preview/opening?state=week");
  await page.getByRole("slider", { name: "Tuesday opens" }).focus();
  await page.keyboard.press("Delete");
  const tuesday = page.getByRole("button", { name: /^Tue/ });
  await expect(tuesday).toBeFocused();
  await expect(tuesday).toHaveAccessibleName(/closed/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("slider", { name: "Tuesday opens" })).toHaveAttribute("aria-valuetext", "09:00");
});
