import { expect, open, test } from "./watch";

/*
 * The page where hands use the parts. They are the page's, not the reader's: they may never take the
 * keyboard, write to the clipboard, move the page, or get between the reader and what they are dragging.
 */
test("the hands use the parts, and keep off what is the reader's", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 804 });
  await page.addInitScript(() => {
    const seen = { clipboard: 0, keyboard: 0, most: 0, used: {} as Record<string, true> };
    Object.assign(window, { seen });
    if (navigator.clipboard) navigator.clipboard.writeText = async () => void seen.clipboard++;
    setInterval(() => {
      if (document.activeElement?.closest("[data-cell]")) seen.keyboard++;
      const busy = [...document.querySelectorAll<HTMLElement>("[data-by-hand]")];
      seen.most = Math.max(seen.most, busy.length);
      for (const b of busy) seen.used[b.dataset.cell ?? ""] = true;
    }, 40);
  });
  await open(page, "/");
  const state = () => page.locator("[data-cell]").evaluateAll((all) => all.map((c) => [...c.querySelectorAll("[aria-checked],[aria-pressed],[aria-selected],[aria-valuenow],input")].map((x) => [x.getAttribute("aria-checked"), x.getAttribute("aria-pressed"), x.getAttribute("aria-selected"), x.getAttribute("aria-valuenow"), (x as HTMLInputElement).value].join()).join("|")));
  const first = await state();
  const changed = new Set<number>();
  await expect(async () => {
    (await state()).forEach((s, i) => s !== first[i] && changed.add(i));
    // some of them only show a name or turn a globe, which leaves no value to read
    expect(changed.size, "parts a hand has changed").toBeGreaterThan(3);
    expect(Object.keys(await page.evaluate(() => (window as unknown as { seen: { used: object } }).seen.used)).length, "parts a hand has used").toBeGreaterThan(5);
  }).toPass({ timeout: 50_000, intervals: [150] });
  const seen = await page.evaluate(() => (window as unknown as { seen: { clipboard: number; keyboard: number; most: number } }).seen);
  expect(seen.clipboard).toBe(0);
  expect(seen.keyboard).toBe(0);
  expect(seen.most).toBeLessThanOrEqual(4);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

for (const [when, ready] of [
  ["the hands are busy elsewhere", null],
  ["another hand is holding something", "[data-cell=time] svg[data-holding]"],
  ["its own hand is holding it", "[data-cell=slider] svg[data-holding]"],
] as const)
  test(`the reader's drag is theirs, when ${when}`, async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 804 });
    await open(page, "/");
    // down the table, where the slider and the tape of the day lie side by side
    const centre = () => page.locator("[data-cell=slider]").evaluate((e) => {
      // by the window: what is in an example can't bring itself into view (site/still.ts)
      const at = e.getBoundingClientRect();
      scrollBy({ top: at.top + at.height / 2 - innerHeight / 2, behavior: "instant" });
      return Math.round(scrollY);
    });
    await expect(async () => expect(await centre()).toBe((await page.waitForTimeout(400), await centre()))).toPass();
    if (ready) await page.waitForSelector(ready, { state: "attached", timeout: 60_000 });
    else await page.waitForTimeout(3500);
    const track = (await page.locator("[data-cell=slider] [data-slot=moon-slider-track]").boundingBox())!;
    const input = page.locator("[data-cell=slider] input");
    // away from where a hand may have left the thumb: taken hold of off its middle, it would rightly stay off
    await page.mouse.move(track.x + track.width * 0.06, track.y + 14);
    await page.mouse.down();
    // taken hold of off its middle, which a slow machine can bring about, the thumb keeps that distance all the way: it is
    // theirs as long as the distance never changes
    let off: number | null = null;
    for (let i = 0; i <= 30; i++) {
      const k = 0.06 + (0.6 * i) / 30;
      await page.mouse.move(track.x + track.width * k, track.y + 14);
      await page.waitForTimeout(40);
      // pulled away, it would stay away until the next move
      const away = async () => Number(await input.inputValue()) - k * 100;
      if (off === null) {
        await expect.poll(async () => Math.abs(await away()), { timeout: 5000 }).toBeLessThan(9);
        off = await away();
      }
      await expect.poll(async () => Math.abs((await away()) - off!), { timeout: 5000, message: `at ${Math.round(k * 100)}, taken hold of ${off.toFixed(1)} off` }).toBeLessThan(3);
    }
    await page.mouse.up();
    await expect.poll(async () => Math.abs(Number(await input.inputValue()) - 66 - off!)).toBeLessThan(3);
  });

test("the hands can be stopped", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("button", { name: "Stop the hands" }).click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-by-hand]")).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(page.locator("[data-by-hand]")).toHaveCount(0);
});

test("a hand that loses its part goes nowhere, and not to the corner of the page", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 804 });
  await open(page, "/");
  // every pointer, at every moment for a while, as parts wake and are taken from under it
  const stray = await page.evaluate(async () => {
    let near = 0;
    const until = performance.now() + 9000;
    let taken = false;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      for (const h of document.querySelectorAll("[data-cell] svg[data-here]")) {
        const r = h.getBoundingClientRect();
        if (Math.abs(r.left) < 12 && Math.abs(r.top) < 12) near++;
      }
      const stars = document.querySelector("[data-cell=rating][data-by-hand] [data-slot=moon-rating]");
      if (stars && !taken) {
        taken = true;
        stars.replaceWith(stars.cloneNode(true));
      }
    }
    return near;
  });
  expect(stray).toBe(0);
});
