import { expect, open, sound, test } from "./look";

test("nights: an earlier bed gives them back, and it can be put back", async ({ page }) => {
  await open(page, "/preview/nights?state=was");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName(/^43 nights under seven hours, of the 91/);
  await main.getByRole("button", { name: "In bed by eleven" }).click();
  await expect(told).toHaveAccessibleName(/^5 nights .* In bed by 23:00 you’d have slept \d+ hours more/);
  await main.getByRole("button", { name: "Put it back" }).click();
  await expect(told).toHaveAccessibleName(/^43 nights/);
  const bed = main.getByRole("slider", { name: "In bed by" });
  await bed.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp");
  await expect(bed).toHaveAttribute("aria-valuetext", "01:00");
});

test("nights: one night, and a stretch of them", async ({ page }) => {
  await open(page, "/preview/nights?state=was");
  const field = page.getByRole("group", { name: /^Every night/ });
  await field.focus();
  await page.keyboard.press("ArrowRight");
  const said = page.locator("main [aria-live=polite]");
  await expect(said).toContainText("Tue 1 September. 23:");
  const box = (await field.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + box.height - 12);
  await page.mouse.down();
  await page.mouse.move(box.x + 240, box.y + box.height - 12, { steps: 6 });
  await page.mouse.up();
  await expect(said).toContainText(/\d+ nights, \d h \d\d each/);
});

test("nights: the line can be pulled up by hand, and the number follows it", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await open(page, "/preview/nights?state=was");
  const main = page.locator("main");
  const field = (await main.getByRole("group", { name: /^Every night/ }).boundingBox())!;
  const line = (await main.locator(".moon-nights-bed").boundingBox())!;
  await page.mouse.move(field.x + 300, line.y + line.height / 2);
  await page.mouse.down();
  await page.mouse.move(field.x + 300, field.y + 30, { steps: 8 });
  await page.mouse.up();
  await expect(main.getByRole("slider", { name: "In bed by" })).toHaveAttribute("aria-valuetext", /^2[23]:/);
  await expect(main.getByRole("status").first()).toHaveAccessibleName(/^\d nights under seven hours/);
});

sound("nights", ["was", "eleven"]);
