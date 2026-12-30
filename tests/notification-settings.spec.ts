import { expect, open, test } from "./watch";

test("choices change what last week would have been, and can be put back", async ({ page }) => {
  await open(page, "/preview/notification-settings");
  const said = page.getByRole("status");
  await expect(said).toHaveAccessibleName(/^274 would have reached you last week, instead of 274\. Of the 54 you opened, 54 still come/);
  await page.getByRole("radiogroup", { name: "Builds and checks" }).getByRole("radio", { name: "Never" }).click();
  await expect(said).toHaveAccessibleName(/^180 .* 52 still come/);
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(said).toHaveAccessibleName(/^274/);
  await page.getByRole("button", { name: "Make it quieter" }).click();
  await expect(page.getByRole("radiogroup", { name: "Replies" }).getByRole("radio", { name: "Daily" })).toBeChecked();
  await expect(said).toHaveAccessibleName(/^42 .* 51 still come/);
});

test("the quiet hours move by hand and by key", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/notification-settings");
  await page.getByRole("switch", { name: /Quiet hours/ }).click();
  const until = page.getByRole("slider", { name: "Quiet until" });
  await until.focus();
  await page.keyboard.press("ArrowRight");
  await expect(until).toHaveAttribute("aria-valuetext", "08:30");
  const tag = page.getByText("22:00", { exact: true });
  const box = (await tag.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("slider", { name: "Quiet from" })).not.toHaveAttribute("aria-valuetext", "22:00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a mark says what it was, several say what they were together, and midnight can be pulled in", async ({ page }) => {
  await open(page, "/preview/notification-settings");
  const week = page.getByRole("group", { name: /^Last week/ });
  await week.focus();
  await page.keyboard.press("ArrowRight");
  const said = page.locator("main [aria-live=polite]");
  await expect(said).toContainText(/Mon \d\d:\d\d, (not )?opened/);
  const box = (await week.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.45, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + 75, { steps: 6 });
  await page.mouse.up();
  await expect(said).toContainText(/came from 10:45 to 14:30, \d+ opened/);
  await page.keyboard.press("Escape");
  await expect(said).toHaveText("");
  await page.getByRole("slider", { name: "Quiet until" }).focus();
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("switch", { name: /Quiet hours/ })).toBeChecked();
  await expect(page.getByRole("status").first()).toHaveAccessibleName(/^241/);
  await page.getByRole("tab", { name: "By kind" }).click();
  await expect(page.getByRole("status").first()).toHaveAccessibleName(/^241/);
});

test("a page that starts quiet says what quiet costs", async ({ page }) => {
  await open(page, "/preview/notification-settings?state=quiet");
  await expect(page.locator("main")).toContainText("Of the 54 you opened, 51 still come.");
});
