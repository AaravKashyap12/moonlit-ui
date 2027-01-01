import { expect, open, test } from "./watch";

test("pulling the end to a goal says what it would take, and a press tries it", async ({ page }) => {
  await open(page, "/preview/waterfall?state=year");
  const goal = page.getByRole("slider", { name: "Goal" });
  const words = page.locator(".moon-waterfall-foot p");
  // the bars grow into their places first, and a slow machine takes its time over that
  const knob = async () => (await page.locator(".moon-waterfall-pull > i").boundingBox())!;
  let at = await knob();
  await expect.poll(async () => { const was = at; await page.waitForTimeout(700); at = await knob(); return Math.abs(at.x - was.x) + Math.abs(at.y - was.y); }, { timeout: 20_000 }).toBe(0);
  await page.mouse.move(at.x + 5, at.y + 10);
  await page.mouse.down();
  await page.mouse.move(at.x + 65, at.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(words).toHaveText(/needs £[\d,]+ more\. Prints up \d+%, Wages down \d+% or Classes up \d+% would do it alone\./);
  await expect(page.getByRole("slider", { name: "Rent" })).toHaveAttribute("aria-valuetext", /could not do it alone/);
  await page.getByRole("slider", { name: "Wages" }).click();
  await expect(words).toHaveText(/That gets to £[\d,]+: Wages down \d+%, at £[\d,]+\./);
  await page.getByRole("button", { name: "Back to how it was" }).click();
  await expect(goal).toHaveAttribute("aria-valuetext", "None. Left over is £3,400");
});

test("by keyboard, with a goal already set", async ({ page }) => {
  await open(page, "/preview/waterfall?state=goal");
  const prints = page.getByRole("slider", { name: "Prints" });
  await expect(prints).toHaveAttribute("aria-valuetext", "£21,400. Alone it would have to be £24,000. Enter tries it.");
  await prints.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".moon-waterfall-foot p")).toHaveText(/^£6,000 needs £2,\d+ more/);
  await page.keyboard.press("Enter");
  await expect(prints).toHaveAttribute("aria-valuetext", "£24,000.");
  await page.keyboard.press("Escape");
  await expect(prints).toHaveAttribute("aria-valuetext", /^£21,400/);
  // rent has a limit, so it can't be pulled past it
  const rent = page.getByRole("slider", { name: "Rent" });
  await rent.focus();
  await page.keyboard.press("ArrowRight");
  await expect(rent).toHaveAttribute("aria-valuetext", /^−£7,800/);
});
