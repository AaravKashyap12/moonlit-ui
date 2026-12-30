import { expect, open, test } from "./watch";

/** Waits until the globe has stopped turning, however slow the machine. */
const still = (page: import("@playwright/test").Page) =>
  page.evaluate(() => new Promise<void>((done) => {
    const at = () => document.querySelector<HTMLElement>(".moon-globe-place")!.style.transform;
    let was = "";
    let same = 0;
    const look = () => {
      same = at() === was ? same + 1 : 0;
      was = at();
      if (same > 20) done();
      else requestAnimationFrame(look);
    };
    look();
  }));

test("places have their own clocks, and the time can be moved", async ({ page }) => {
  await open(page, "/preview/globe?state=dusk");
  // 18:30 in Greenwich on the longest day of 2027
  await expect(page.getByRole("button", { name: "Lisbon 19:30" })).toBeAttached();
  await expect(page.getByRole("button", { name: /^Osaka 0?3:30$/ })).toBeAttached();
  await expect(page.getByText("4 of 6 are awake")).toBeVisible();
  const time = page.getByRole("slider", { name: "Move the time" });
  await time.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Lisbon 20:30" })).toBeAttached();
  await expect(time).toHaveAttribute("aria-valuetext", "In 1 h. 3 of 6 are awake");
  await page.getByRole("button", { name: "Back to now" }).click();
  await expect(page.getByText("4 of 6 are awake")).toBeVisible();
});

test("a place comes round when it is reached, and the globe turns by hand", async ({ page }) => {
  await open(page, "/preview/globe?state=dusk");
  await still(page);
  const view = (await page.locator(".moon-globe-view").boundingBox())!;
  const osaka = page.locator(".moon-globe-place", { hasText: "Osaka" });
  const nairobi = page.locator(".moon-globe-place", { hasText: "Nairobi" });
  await expect(osaka).toHaveAttribute("data-away", ""); // on the far side, so out of sight
  // facing what it was asked to face: 22 degrees east, so Nairobi is a little right of the middle
  const middle = view.x + view.width / 2;
  expect((await nairobi.boundingBox())!.x - middle).toBeGreaterThan(20);
  expect((await nairobi.boundingBox())!.x - middle).toBeLessThan(90);
  const from = (await nairobi.boundingBox())!;
  await page.mouse.move(view.x + view.width * 0.5, view.y + view.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(view.x + view.width * 0.4, view.y + view.height * 0.8, { steps: 6 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await still(page);
  expect((await nairobi.boundingBox())!.x).toBeLessThan(from.x - 25);
  await page.locator(".moon-globe-view").focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
  await expect(osaka).not.toHaveAttribute("data-away", "", { timeout: 5000 });
});

test("the keyboard reaches a place on the far side, and it comes round", async ({ page, browserName }) => {
  await open(page, "/preview/globe?state=dusk");
  await still(page);
  const osaka = page.locator(".moon-globe-place", { hasText: "Osaka" });
  await expect(osaka).toHaveCSS("opacity", "0");
  await page.locator(".moon-globe-view").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab"); // Safari goes past buttons without Option
  await expect(osaka).toBeFocused();
  await expect(osaka).toHaveCSS("opacity", "1", { timeout: 5000 });
});
