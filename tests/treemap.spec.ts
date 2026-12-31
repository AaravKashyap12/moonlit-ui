import { expect, open, test } from "./watch";

test("it says what would have to go, finds another way, and takes it out", async ({ page }) => {
  await open(page, "/preview/treemap?state=storage");
  const words = page.locator(".moon-treemap-foot p");
  await expect(page.locator(".moon-treemap-sum")).toHaveText(/139\.9 GB of 100 GB\s*39\.9 GB too much/);
  const first = await words.textContent();
  expect(first).toMatch(/would have to go/);
  await page.getByRole("button", { name: "Another way" }).click();
  await expect(words).not.toHaveText(first!);
  await page.getByRole("button", { name: /Take (them|it) out/ }).click();
  await expect(words).toHaveText(/^It fits/);
  // what went lies below the line, at the size it was
  const line = (await page.getByRole("slider", { name: "Room for" }).boundingBox())!;
  const gone = page.locator(".moon-treemap-tile[aria-pressed=true]").first();
  await expect.poll(async () => (await gone.boundingBox())!.y).toBeGreaterThan(line.y);
  await page.getByRole("button", { name: "Put everything back" }).click();
  await expect(page.locator(".moon-treemap-tile[aria-pressed=true]")).toHaveCount(0);
});

test("by keyboard: walk the tiles, take one out, move the line", async ({ page }) => {
  await open(page, "/preview/treemap?state=storage");
  const photos = page.getByRole("button", { name: /^Photos/ });
  await photos.focus();
  await page.keyboard.press("Enter");
  await expect(photos).toHaveAttribute("aria-pressed", "false"); // it has to stay
  await page.keyboard.press("ArrowRight");
  const next = page.locator(".moon-treemap-tile:focus");
  await expect(next).toHaveAccessibleName(/^(Videos|Old backup)/);
  await page.keyboard.press("Enter");
  await expect(next).toHaveAttribute("aria-pressed", "true");
  const line = page.getByRole("slider", { name: "Room for" });
  await line.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowDown");
  await expect(line).toHaveAttribute("aria-valuetext", /It fits/);
});

for (const width of [1000, 320])
  test(`the line never runs through anybody's words, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "/preview/treemap?state=storage");
    const line = page.getByRole("slider", { name: "Room for" });
    await line.focus();
    for (let i = 0; i < 9; i++) await page.keyboard.press("Shift+ArrowUp");
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press("Shift+ArrowDown");
      await page.keyboard.press("ArrowUp"); // so it stops at uneven places too
      await expect
        .poll(() =>
          line.evaluate((el) => {
            const y = el.getBoundingClientRect().y + 1;
            const struck = [...document.querySelectorAll<HTMLElement>(".moon-treemap-words .moon-treemap-name, .moon-treemap-words .moon-treemap-value, .moon-treemap-mark")].filter((w) => {
              const box = w.getBoundingClientRect();
              return y > box.top + 2 && y < box.bottom - 2;
            });
            return struck.map((w) => w.textContent);
          }),
        )
        .toEqual([]);
    }
  });

test("a name is never cut short, and one with no room is said when pointed at", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await open(page, "/preview/treemap?state=storage");
  const cut = await page.locator(".moon-treemap-name").evaluateAll((all) => all.filter((n) => !n.closest(".sr-only") && [n, n.querySelector(":scope > span")!].some((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline")).map((n) => n.textContent));
  expect(cut).toEqual([]);
  const small = page.locator('.moon-treemap-tile[data-way="mark"]').first();
  const name = (await small.locator(".moon-treemap-words > .sr-only").first().textContent())!;
  await small.hover();
  await expect(page.locator(".moon-treemap-told")).toContainText(name);
});

test("the line can be pulled from anywhere along it", async ({ page }) => {
  await open(page, "/preview/treemap?state=page");
  const line = page.getByRole("slider", { name: "Room for" });
  const box = (await line.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + 1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y - 60, { steps: 6 });
  await page.mouse.up();
  expect(Number(await line.getAttribute("aria-valuenow"))).toBeLessThan(800);
  // and no tile was pressed on the way
  await expect(page.locator(".moon-treemap-tile[aria-pressed=true]")).toHaveCount(0);
});
