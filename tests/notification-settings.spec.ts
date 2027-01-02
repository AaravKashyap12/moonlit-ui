import { expect, open, sound, test } from "./look";

test("choices change what last week would have been, and can be put back", async ({ page }) => {
  await open(page, "/preview/notification-settings");
  const said = page.getByRole("status");
  await expect(said).toHaveAccessibleName(/^274 interruptions last week\. You opened 54\.$/);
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
  // all seven days are in one line until they're asked for one by one
  await page.getByRole("tab", { name: "By day" }).click();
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

test("a bell is as big as it was loud, rings once a day when it may, and is tied up when it may not", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/notification-settings");
  const bell = (name: string) => page.getByRole("radiogroup", { name }).locator(".moon-bell");
  const size = (name: string) => bell(name).evaluate((el) => new DOMMatrix(getComputedStyle(el.querySelectorAll(".moon-bell-part")[1]!).transform).a);
  // ninety-four to sixty-eight, by how much bell there is
  expect(((await size("Builds and checks")) / (await size("Things you follow"))) ** 2).toBeCloseTo(94 / 68, 1);
  // and the one nobody answers is duller than the one they do
  const shine = (name: string) => bell(name).evaluate((el) => Number((el as SVGElement).style.getPropertyValue("--shine")));
  expect(await shine("Builds and checks")).toBeLessThan(0.1);
  expect(await shine("Someone names you")).toBe(1);
  await page.getByRole("button", { name: "Make it quieter" }).click();
  await expect(bell("Builds and checks")).toHaveAttribute("data-tied", "");
  await expect(bell("Replies").getByText("17:00")).toBeVisible();
  await expect(bell("Someone names you")).not.toHaveAttribute("data-tied", "");
  await page.getByRole("switch", { name: "Notifications" }).click();
  await expect(page.locator(".moon-bell[data-tied]")).toHaveCount(6);
});

test("a page that starts quiet says what quiet costs", async ({ page }) => {
  await open(page, "/preview/notification-settings?state=quiet");
  await expect(page.locator("main")).toContainText("Of the 54 you opened, 51 still come.");
});

sound("notification-settings", ["loud", "quiet"]);
