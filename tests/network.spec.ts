import { expect, open, test } from "./watch";

test("what hung by one thread alone falls, and is hung up again", async ({ page }) => {
  await open(page, "/preview/network?state=shop");
  const words = page.locator(".moon-network-foot p");
  await expect(words).toHaveText(/Most hangs on Shop: without it, 5 would fall/);
  const suppliers = page.getByRole("button", { name: /^Suppliers/ });
  await page.waitForTimeout(1500);
  const hung = (await suppliers.boundingBox())!.y;
  const stock = page.getByRole("button", { name: /^Stock/ });
  await stock.hover();
  await expect(words).toHaveText("Without Stock, Warehouse and Suppliers would fall.");
  await stock.click();
  await expect(words).toHaveText("Without Stock, 2 are cut off: Warehouse and Suppliers.");
  await expect(suppliers).toHaveAccessibleName(/^Suppliers ?, cut off$/);
  await expect.poll(async () => (await suppliers.boundingBox())!.y).toBeGreaterThan(hung + 30);
  // photos had another way round, through search
  await expect(page.getByRole("button", { name: /^Photos/ })).toHaveAccessibleName("Photos");
  await page.getByRole("button", { name: "Hang it all up again" }).click();
  await expect.poll(async () => Math.abs((await suppliers.boundingBox())!.y - hung)).toBeLessThan(4);
});

test("by keyboard, and it comes to rest", async ({ page }) => {
  await open(page, "/preview/network?state=stations");
  await page.getByRole("button", { name: /^Old Mill/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Old Mill/ })).toHaveAttribute("aria-pressed", "true");
  const lane = page.getByRole("button", { name: /^Long Lane/ });
  await expect(lane).toHaveAccessibleName(/^Long Lane ?, cut off$/);
  await expect(page.getByRole("button", { name: /^Castle/ })).toHaveAccessibleName(/holds up/); // there is still the way by Market Street
  // two looks nearly half a second apart find it in the same place
  let was = "";
  await expect.poll(async () => was === (was = await lane.evaluate((el) => el.style.transform)), { intervals: [400] }).toBe(true);
});

/** Threads that run behind a chip they are not joined to, which would read as being joined to it. */
const behind = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const stage = document.querySelector(".moon-network-stage")!.getBoundingClientRect();
    const chips = [...document.querySelectorAll<HTMLElement>(".moon-network-chip")].map((el) => ({ name: el.firstChild!.textContent!, box: el.getBoundingClientRect() }));
    const owner = (x: number, y: number) => chips.find((c) => Math.abs((c.box.left + c.box.right) / 2 - x) < 3 && Math.abs((c.box.top + c.box.bottom) / 2 - y) < 3)?.name;
    const wrong: string[] = [];
    for (const path of document.querySelectorAll<SVGPathElement>(".moon-network-thread")) {
      const long = path.getTotalLength();
      const [a, b] = [path.getPointAtLength(0), path.getPointAtLength(long)];
      const ends = [owner(a.x + stage.left, a.y + stage.top), owner(b.x + stage.left, b.y + stage.top)];
      for (let k = 0; k <= 60; k++) {
        const p = path.getPointAtLength((long * k) / 60);
        const on = chips.find((c) => p.x + stage.left > c.box.left && p.x + stage.left < c.box.right && p.y + stage.top > c.box.top && p.y + stage.top < c.box.bottom);
        if (on && !ends.includes(on.name)) wrong.push(`${ends.join(" to ")} behind ${on.name}`);
      }
    }
    return [...new Set(wrong)];
  });

for (const width of [420, 390, 375, 360, 340, 320])
  test(`${width} wide, no thread runs behind somebody it isn't joined to`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "/preview/network?state=shop");
    await expect(page.locator(".moon-network-chip")).toHaveCount(13);
    await expect(page.locator(".moon-network-thread")).toHaveCount(14);
    // once it hangs still: before that everything is on its way, and there is nothing to say about it. On a slow machine two looks a quarter of a second apart can fall into one frame
    const places = () => page.locator(".moon-network-chip").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map((r) => `${Math.round(r.x)} ${Math.round(r.y)}`).join());
    let was = "";
    await expect.poll(async () => [was, (was = await places())].every((now, _, all) => now && now === all[0]), { timeout: 25_000, intervals: [800] }).toBe(true);
    expect(await behind(page)).toEqual([]);
    expect(await page.evaluate(() => (scrollTo(9999, 0), scrollX))).toBe(0);
  });

test("a thread that holds something up by itself is a heavier one", async ({ page }) => {
  await open(page, "/preview/network?state=shop");
  const widths = await page.locator(".moon-network-thread").evaluateAll((all) => all.map((el) => parseFloat(getComputedStyle(el).strokeWidth)));
  // five hang by one thread alone, two of them one under the other; the other nine threads share what they carry
  expect(widths.filter((v) => v > 1.6)).toHaveLength(5);
  expect(widths.filter((v) => v < 1.3)).toHaveLength(9);
});
