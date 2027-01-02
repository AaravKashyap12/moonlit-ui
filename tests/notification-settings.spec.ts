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
  await tag.scrollIntoViewIfNeeded();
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

test("a bell has a dot for each time it rang, a few left in colour when it may ring once a day, and none when it may not", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/notification-settings");
  const bell = (name: string) => page.getByRole("radiogroup", { name }).locator(".moon-bell");
  /** How many dots are drawn in it, and how many of them can be seen in the strong colour. */
  const dots = (name: string) =>
    bell(name).evaluate((el) => {
      const many = (q: string) => [...el.querySelectorAll(q)].filter((p) => getComputedStyle(p).opacity === "1").reduce((n, p) => n + (p.getAttribute("d")!.match(/M/g)?.length ?? 0), 0);
      return { all: many(".moon-bell-was"), strong: many(".moon-bell-now"), wide: el.querySelector("svg")!.getBoundingClientRect().width };
    });
  // ninety-four times, and two of them opened; twenty-one, and all but one
  expect(await dots("Builds and checks")).toMatchObject({ all: 94, strong: 2 });
  expect(await dots("Someone names you")).toMatchObject({ all: 21, strong: 20 });
  expect((await dots("Builds and checks")).wide).toBeGreaterThan((await dots("Someone names you")).wide * 1.8);
  await page.getByRole("button", { name: "Make it quieter" }).click();
  // never, once a day on each of the seven, and as it was
  await expect.poll(() => dots("Builds and checks")).toMatchObject({ all: 94, strong: 0 });
  await expect.poll(() => dots("Replies")).toMatchObject({ all: 40, strong: 7 });
  await expect(page.getByRole("radiogroup", { name: "Replies" })).toContainText("17:00");
  expect(await dots("Someone names you")).toMatchObject({ all: 21, strong: 20 });
  await page.getByRole("switch", { name: "Notifications" }).click();
  await expect(page.locator('.moon-bell[data-left="0"]')).toHaveCount(6);
});

test("a page that starts quiet says what quiet costs", async ({ page }) => {
  await open(page, "/preview/notification-settings?state=quiet");
  await expect(page.locator("main")).toContainText("Of the 54 you opened, 51 still come.");
});

test.describe("before its script is there", () => {
  test.use({ javaScriptEnabled: false });
  test("each of its switches has its name", async ({ page }) => {
    await page.goto("/components/notification-settings");
    const switches = page.locator("main").getByRole("switch");
    await expect(switches).not.toHaveCount(0);
    for (const one of await switches.all()) await expect(one).toHaveAccessibleName(/^(Notifications|Quiet hours)/);
  });
});

sound("notification-settings", ["loud", "quiet"]);
