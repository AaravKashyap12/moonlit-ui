import { expect, open, test } from "./watch";

const count = (page: import("@playwright/test").Page) => page.locator(".moon-range-count b").innerText().then((t) => Number(t.replace(/\D/g, "")));

test("takes the stretch it offers, and the promise is kept", async ({ page }) => {
  await open(page, "/preview/range?state=stays");
  const before = await count(page);
  const offer = page.getByRole("button", { name: /brings/ });
  const gain = Number((await offer.innerText()).match(/brings\s+(\d+)/)![1]);
  await expect(page.locator(".moon-range-dots > i[data-next]")).toHaveCount(gain); // a dot for each of them
  await offer.click();
  await expect.poll(() => count(page)).toBe(before + gain);
});

test("is never left at nothing, and the figures can be typed", async ({ page }) => {
  await open(page, "/preview/range?state=none");
  expect(await count(page)).toBe(0);
  await page.getByRole("button", { name: /brings/ }).click();
  await expect.poll(() => count(page)).toBeGreaterThan(0);
  await page.getByRole("textbox", { name: "Price a night, from" }).fill("60");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("slider", { name: "Price a night, from" })).toHaveValue("60");
  const upTo = page.getByRole("slider", { name: "Price a night, up to" });
  await upTo.focus();
  await page.keyboard.press("End");
  await expect(upTo).toHaveValue("240");
  await expect(upTo).toHaveAttribute("aria-valuetext", /^£240, \d+ stays$/);
});

test("other filters thin it out without moving the page", async ({ page }) => {
  await open(page, "/preview/range?state=stays");
  const part = page.locator(".moon-range");
  const was = await part.boundingBox();
  const before = await count(page);
  await page.getByRole("button", { name: "Garden" }).click();
  await expect.poll(() => count(page)).toBeLessThan(before);
  expect((await part.boundingBox())!.height).toBe(was!.height);
});

test("thousands: a dot stands for several, and says so", async ({ page }) => {
  await open(page, "/preview/range?state=many");
  await expect(page.locator(".moon-range-count")).toContainText(/a dot is \d+/);
  expect(await page.locator(".moon-range-dots > i").count()).toBeLessThan(400);
});
