import { expect, open, test } from "./watch";

const lines = (page: import("@playwright/test").Page) => page.evaluate(() => {
  const v = document.querySelector(".moon-album-view")!.getBoundingClientRect();
  const rows = new Map<number, { right: number; day: boolean; h: number }[]>();
  document.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => { const b = el.getBoundingClientRect(); const y = Math.round(b.top); rows.set(y, [...(rows.get(y) ?? []), { right: b.right - v.left, day: el.dataset.day !== undefined, h: b.height }]); });
  const all = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r.sort((a, b) => a.right - b.right));
  return { wide: v.width, ends: all.map((r) => r[r.length - 1]) };
});

test("every line but the last is full, no date ends one, and nothing is cropped", async ({ page }) => {
  await open(page, "/preview/album");
  for (const press of ["Smaller", "Smaller", null]) {
    await expect(async () => {
      const { wide, ends } = await lines(page);
      ends.slice(0, -1).forEach((e) => expect(Math.abs(e.right - wide)).toBeLessThan(1.5));
      expect(ends.some((e) => e.day)).toBe(false);
    }).toPass({ timeout: 25_000 });
    if (press) await page.getByRole("button", { name: press }).click();
    await page.waitForTimeout(850);
  }
  const bent = await page.locator(".moon-album-picture img").evaluateAll((all) => (all as HTMLImageElement[]).filter((i) => Math.abs(i.clientWidth / i.clientHeight / (Number(i.getAttribute("width")) / Number(i.getAttribute("height"))) - 1) > 0.02).length);
  expect(bent).toBe(0);
  // and every one of them can be shown in this browser
  const missing = await page.locator(".moon-album-picture img").evaluateAll((all) => Promise.all((all as HTMLImageElement[]).map((i) => { i.loading = "eager"; return i.decode().then(() => "", () => i.src); })).then((r) => r.filter(Boolean)));
  expect(missing).toEqual([]);
});

test("a day is a group with its date, and there is a smallest size", async ({ page }) => {
  await open(page, "/preview/album");
  await expect(page.getByRole("group", { name: /^Sunday,? 9 May 2027, 1 picture$/ })).toBeAttached();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Smaller" }).click();
  await expect(page.getByRole("button", { name: "Smaller" })).toBeDisabled();
});
