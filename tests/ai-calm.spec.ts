import { middle } from "./finger";
import { expect, open, test } from "./look";

/* What moves, for someone who has asked for less of it. And the drags, in a page that reads from the right. */
test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the waits stand still at their full length, with their seconds", async ({ page }) => {
    await open(page, "/preview/model-picker");
    const waits = page.locator(".moon-model-wait > span:last-child");
    await expect(waits).toHaveText(["3.9 s", "8.4 s", "24 s"]);
    await page.locator(".moon-model-row").nth(2).hover();
    await page.waitForTimeout(300);
    await expect(waits).toHaveText(["3.9 s", "8.4 s", "24 s"]);
  });
  test("the thread folds at once, and still keeps your place", async ({ page }) => {
    await open(page, "/preview/thread");
    const box = page.locator(".moon-thread-box");
    await page.getByRole("button", { name: "Stand back" }).click();
    expect(await box.evaluate((el) => el.style.getPropertyValue("--thread-part"))).toBe("0.0000");
    const top = () => page.locator('[data-turn="interest"]').evaluate((el) => el.getBoundingClientRect().top);
    const was = await top();
    await page.getByRole("button", { name: /^What interest/ }).click();
    expect(await box.evaluate((el) => el.style.getPropertyValue("--thread-part"))).toBe("1.0000");
    expect(Math.abs((await top()) - was)).toBeLessThan(3);
  });
  test("the end of the usage line goes straight there", async ({ page }) => {
    await open(page, "/preview/usage-line");
    const end = page.locator(".moon-usage-end");
    const was = (await middle(page, ".moon-usage-end"))[0];
    await page.getByRole("switch").first().click();
    await expect.poll(async () => (await middle(page, ".moon-usage-end"))[0], { timeout: 400 }).toBeGreaterThan(was + 20);
    await expect(end).toBeVisible();
  });
});

test("from right to left, the end is pulled the other way, and so are the arrows", async ({ page }) => {
  await open(page, "/preview/usage-line?state=rtl");
  const on = page.getByRole("switch", { checked: true });
  const from = await middle(page, ".moon-usage-end");
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0] - 40, from[1], { steps: 4 });
  await expect(on).toHaveCount(1);
  await page.mouse.up();
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(on).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(on).toHaveCount(1);
});

test("from right to left, pages are chosen the way they run", async ({ page }) => {
  await open(page, "/preview/what-it-read?state=rtl");
  await page.getByRole("group").first().focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("[data-caret]")).toHaveAttribute("data-word", "2");
});
