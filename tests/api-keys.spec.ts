import { expect, open, sound, test } from "./look";

test("api keys: the idle ones go together, and one in use says what would stop", async ({ page }) => {
  await open(page, "/preview/api-keys?state=five");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName(/^2 of your 5 keys haven’t been used for months/);
  await main.getByRole("button", { name: "Switch those off" }).click();
  await expect(told).toHaveAccessibleName(/^0 that nobody uses, now\. We’ll keep the two you switched off for 7 days/);
  await main.getByRole("button", { name: "Put back Test, do not use" }).click();
  await expect(told).toHaveAccessibleName(/^1 of your 5 keys hasn’t/);
  const till = main.getByRole("listitem").filter({ hasText: "w8ra" });
  await till.getByRole("switch").click();
  await expect(main.getByRole("alert")).toContainText("The till in the shop would stop.");
  await main.getByRole("button", { name: "Try it for 5 minutes" }).click();
  await expect(till).toContainText(/Off for [45]:\d\d more, then it comes back/);
  await till.getByRole("button", { name: "Put back The till" }).click();
  await expect(till.getByRole("switch")).toBeChecked();
});

test("api keys: a trial ends by itself, and a new one is shown once", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-31T10:00:00") });
  await open(page, "/preview/api-keys?state=five");
  const main = page.locator("main");
  const till = main.getByRole("listitem").filter({ hasText: "w8ra" });
  await till.getByRole("switch").click();
  await main.getByRole("button", { name: "Try it for 5 minutes" }).click();
  await page.clock.runFor(302_000);
  await expect(till.getByRole("switch")).toBeChecked();
  await main.getByRole("button", { name: "New key" }).click();
  await main.getByRole("button", { name: "Make it" }).click();
  await expect(main).toContainText("What will use it? You’ll be glad of it in a year.");
  await main.getByLabel("What will use it?").fill("The kiosk");
  await main.getByRole("button", { name: "Make it" }).click();
  await expect(main).toContainText("The kiosk. Copy it now, as we can’t show it again.");
  await expect(main.getByRole("listitem").first()).toContainText("Made just now, and not used yet");
});

test("api keys: each is cut by its own use, and one that is off leaves its place empty", async ({ page }) => {
  await open(page, "/preview/api-keys?state=five");
  const main = page.locator("main");
  const one = (ends: string) => main.getByRole("listitem").filter({ hasText: ends });
  const cut = (ends: string) => one(ends).locator(".moon-cutkey-place path").first().getAttribute("d");
  const all = await Promise.all(["4kq7", "9mzt", "c2hd", "w8ra", "j5vn"].map(cut));
  expect(new Set(all).size).toBe(5);
  await expect(main.locator(".moon-cutkey[data-idle]")).toHaveCount(2);
  // its place is only seen once it has gone
  await expect(one("j5vn").locator(".moon-cutkey-place")).toHaveCSS("opacity", "0");
  const key = one("j5vn").locator(".moon-cutkey-itself");
  const place = (await one("j5vn").locator(".moon-cutkey-place").boundingBox())!;
  await one("j5vn").getByRole("switch").click();
  await expect(key).toHaveCSS("opacity", "0");
  await expect(one("j5vn").locator(".moon-cutkey-place")).toHaveCSS("opacity", "1");
  // and its place stays where it was
  const then = (await one("j5vn").locator(".moon-cutkey-place").boundingBox())!;
  expect(Math.abs(then.x - place.x) + Math.abs(then.width - place.width)).toBeLessThan(1);
});

sound("api-keys", ["five", "tidy", "none"]);
