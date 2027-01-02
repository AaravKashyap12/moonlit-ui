import { expect, open, sound, test } from "./look";

test("trip: the minute it falls down, and what an earlier one buys", async ({ page }) => {
  await open(page, "/preview/trip?state=plan");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("18:40 at the house. The first train can be 26 min late. After that you miss the second train, and it’s 22:40.");
  const late = main.getByRole("slider");
  await late.focus();
  for (let i = 0; i < 26; i++) await page.keyboard.press("ArrowRight");
  await expect(told).toHaveAccessibleName(/^18:40/);
  await page.keyboard.press("ArrowRight");
  await expect(told).toHaveAccessibleName("22:40 at the house. You’d have missed the second train by 1 min, and waited 1 h 7 at Halden for the next.");
  await main.getByRole("button", { name: "Leave at 08:10 instead" }).click();
  await expect(told).toHaveAccessibleName(/^18:40 .* The first train can be 1 h 26 late/);
  await main.getByRole("button", { name: /^Port of Aske/ }).click();
  await expect(told).toHaveAccessibleName(/You’d have missed the bus by 12 min/);
  await open(page, "/preview/trip?state=lost");
  await expect(told).toHaveAccessibleName(/tomorrow, and a night somewhere on the way/);
});

test("trip: a train can be pulled along by hand, and the chosen part is the one that is late", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page, "/preview/trip?state=plan");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  const view = (await main.locator(".moon-trip-view").boundingBox())!;
  const ruler = main.getByRole("slider");
  // the sky holds nothing to take hold of
  await page.mouse.move(view.x + view.width * 0.6, view.y + 20);
  await page.mouse.down();
  await page.mouse.move(view.x + view.width * 0.7, view.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(ruler).toHaveAttribute("aria-valuenow", "0");
  // the first train is over there on the left, and pulled far enough the second goes without it
  const y = view.y + view.height * 0.72;
  const x = view.x + view.width * 0.12;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + view.width * 0.05, y, { steps: 6 });
  await page.mouse.up();
  await expect(told).toHaveAccessibleName(/^22:40 .* You’d have missed the second train/);
  await expect(main.getByRole("button", { name: /^Home/ })).toHaveAttribute("aria-pressed", "true");
  // and now the boat
  await page.mouse.click(view.x + view.width * 0.8, y);
  await expect(main.getByRole("button", { name: /^Port of Aske/ })).toHaveAttribute("aria-pressed", "true");
});

sound("trip", ["plan", "late", "lost", "air"]);
