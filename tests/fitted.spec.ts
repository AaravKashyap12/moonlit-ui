import { expect, open, test } from "./watch";

const rows = (page: import("@playwright/test").Page) =>
  page.locator(".moon-fitted-line").evaluateAll((els) => els.map((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { text: el.textContent, size: parseFloat(s.fontSize), weight: Number(s.fontWeight), left: r.left, right: r.right, top: r.top };
  }));

test("every line is as wide as the next, and the larger ones are lighter", async ({ page }) => {
  await open(page, "/preview/fitted");
  await page.waitForTimeout(500);
  const all = await rows(page);
  expect(all.length).toBeGreaterThan(2);
  expect(all.map((r) => r.text).join(" ")).toBe("Good bread is mostly a matter of waiting");
  const by = [...all].sort((a, b) => a.size - b.size);
  for (let i = 1; i < by.length; i++) expect(by[i].weight).toBeLessThanOrEqual(by[i - 1].weight);
  expect(by[by.length - 1].weight).toBeLessThan(by[0].weight);
  // boxes differ only by the space round a letter
  for (const r of all) expect(Math.abs(r.right - all[0].right)).toBeLessThan(r.size * 0.09);
  await expect(page.getByRole("heading", { name: "Good bread is mostly a matter of waiting" })).toBeVisible();
});

test("a narrower poster breaks elsewhere, and other words can be set", async ({ page }) => {
  await open(page, "/preview/fitted");
  await page.waitForTimeout(300);
  const before = (await rows(page)).map((r) => r.text);
  await page.getByRole("slider", { name: "Width of the poster" }).focus();
  await page.keyboard.press("Home");
  await expect.poll(async () => (await rows(page)).map((r) => r.text)).not.toEqual(before);
  await page.getByLabel("Your words").fill("Yes");
  await expect(page.getByRole("heading", { name: "Yes" })).toBeVisible();
  expect((await rows(page)).length).toBe(1);
});
