import { inkOn, OKLCH } from "./ink";
import { expect, open, sound, test } from "./look";

test("somebody can never come, and one late evening lets them", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  const who = page.getByRole("list", { name: "Who could come" });
  await expect(who.getByRole("listitem").first()).toHaveText("1At work nine to sixcan never come");
  await expect(page.getByRole("status")).toContainText("Thursday until 20:00 would let in those at work nine to six");
  await page.getByRole("button", { name: "Stay open" }).click();
  await expect(who.getByRole("listitem").first()).toContainText("1.5 h, only on Thursday");
  await expect(page.locator(".moon-opening-sign")).toContainText("Thu9 to 8");
  await expect(page.getByRole("slider", { name: "Thursday closes" })).toHaveAttribute("aria-valuetext", "20:00");
});

test("drawn across the days, they all open", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  // a window for each day, and the day runs down the glass
  const g = (await page.locator(".moon-opening-track").boundingBox())!;
  const at = (h: number, d: number) => [g.x + (g.width * (d + 0.5)) / 7, g.y + (g.height * (h - 6)) / 18] as const;
  await page.mouse.move(...at(10, 5));
  await page.mouse.down();
  await page.mouse.move(...at(14, 6), { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".moon-opening-sign")).toContainText("Sat and Sun10 to 2");
  // an end is pulled
  await page.mouse.move(at(14, 5)[0], at(14, 5)[1] + 6);
  await page.mouse.down();
  await page.mouse.move(at(16, 5)[0], at(16, 5)[1] + 6, { steps: 6 });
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

test("somebody's number is filled in if they'd find it open, and a ring on the shutter if they wouldn't", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  const lane = (day: number) => page.locator(".moon-opening-lane").nth(day);
  // on Thursday two of them get in, and the one who is at work until six doesn't
  await expect(lane(3).locator(".moon-opening-caller")).toHaveCount(3);
  await expect(lane(3).locator(".moon-opening-caller[data-out]")).toHaveCount(1);
  await page.getByRole("button", { name: "Stay open" }).click();
  await expect(lane(3).locator(".moon-opening-caller[data-out]")).toHaveCount(0);
  // and a lunch hour, where the shop has one too, is on the shutter between its two times
  await open(page, "/preview/opening?state=lunch");
  const noon = lane(1).locator(".moon-opening-caller[data-out]");
  const middle = await lane(1).evaluate((el) => { const [, b] = el.querySelectorAll(":scope > b"); const r = b!.getBoundingClientRect(); return [r.top, r.bottom] as const; });
  const face = (await noon.last().boundingBox())!;
  expect(face.y + face.height / 2).toBeGreaterThan(middle[0]);
  expect(face.y + face.height / 2).toBeLessThan(middle[1]);
});

test("what is lit is as tall as the hours it's open", async ({ page }) => {
  await open(page, "/preview/opening?state=never");
  const lane = (day: number) => page.locator(".moon-opening-lane").nth(day);
  await page.getByRole("button", { name: "Stay open" }).click();
  await page.waitForTimeout(600);
  const [lit, all] = await lane(3).evaluate((el) => [el.querySelector("[data-bar]")!.getBoundingClientRect().height, el.parentElement!.getBoundingClientRect().height]);
  expect(lit / all).toBeCloseTo(11 / 18, 2);
});

test("a shutter is drawn in hairs, however the colours are written", async ({ page }) => {
  await open(page, "/preview/opening?state=week");
  const shut = (await page.locator(".moon-opening-lane").last().boundingBox())!;
  const slats = { x: shut.x + 24, y: shut.y + shut.height * 0.6, width: shut.width - 30, height: shut.height * 0.3 };
  for (const colours of ["ours", OKLCH]) {
    if (colours !== "ours") await page.addStyleTag({ content: colours });
    const ink = await inkOn(page, slats);
    expect(ink, "there are slats").toBeGreaterThan(0.02);
    expect(ink, "and light between them").toBeLessThan(0.12);
  }
});

test("down the glass is later, for a key as for a hand", async ({ page }) => {
  await open(page, "/preview/opening?state=week");
  const shuts = page.getByRole("slider", { name: "Monday closes" });
  const top = async () => (await shuts.boundingBox())!.y;
  const was = await top();
  await shuts.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
  await expect(shuts).toHaveAttribute("aria-valuetext", "18:30");
  await expect.poll(top).toBeGreaterThan(was + 8);
});

sound("opening", ["week", "never", "lunch"]);
