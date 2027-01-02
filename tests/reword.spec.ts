import { sews } from "../registry/moonlit/sewing";
import { sound } from "./look";
import { expect, open, test } from "./watch";

test("the word changes, and is ordinary text when it is still", async ({ page }) => {
  await open(page, "/preview/reword?state=yours");
  const line = page.getByText(/We meet on/);
  await expect(line).toHaveText("We meet on Wednesday, at ten.");
  await page.getByRole("button", { name: "Friday" }).click();
  await expect(page.locator(".moon-reword")).toHaveAttribute("data-lines", "");
  await expect(line).toHaveText("We meet on Friday, at ten.");
  await expect(page.locator(".moon-reword")).not.toHaveAttribute("data-lines", "");
  // changed twice in quick succession, it ends on the last
  await page.getByRole("button", { name: "Monday" }).click();
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Tuesday" }).click();
  await expect(line).toHaveText("We meet on Tuesday, at ten.");
});

test("it goes on by itself, and waits under a pointer", async ({ page }) => {
  await page.goto("/preview/reword");
  const word = page.locator(".moon-reword-text");
  await expect(word).toHaveText("letters");
  await expect(word).toHaveText("photographs", { timeout: 8000 });
  await word.hover();
  await page.waitForTimeout(3300);
  await expect(word).toHaveText("photographs");
});

test("the word is one length of thread, as long as the place it has in the sentence", async ({ page }) => {
  await open(page, "/preview/reword?state=yours");
  const at = () =>
    page.locator(".moon-reword").evaluate((el) => {
      const box = (q: string) => el.querySelector(q)!.getBoundingClientRect();
      return { place: el.getBoundingClientRect(), thread: box('.moon-reword-thread [data-layer="thread"]'), needle: box(".moon-reword-needle") };
    });
  for (const day of ["Wednesday", "Friday"]) {
    await page.getByRole("button", { name: day }).click();
    await expect(page.locator(".moon-reword-text")).toHaveText(day);
    await expect(page.locator(".moon-reword")).not.toHaveAttribute("data-lines", "");
    const { place, thread, needle } = await at();
    // it fills its place, and the bend at the end of it stays off the comma
    expect(thread.right).toBeLessThanOrEqual(place.right + 2);
    expect(thread.right).toBeGreaterThan(place.right - 8);
    expect(thread.left).toBeGreaterThan(place.left - 6);
    // the needle lies under the word
    expect(needle.top).toBeGreaterThan(place.top + place.height / 2);
    expect(needle.left).toBeGreaterThan(place.left - 2);
  }
});

test("nothing of the next word is seen before the needle has got there", async ({ page }) => {
  await open(page, "/preview/reword?state=yours");
  await page.getByRole("button", { name: "Thursday" }).click();
  // a round end shows even where no thread is out yet: as a dot, wherever a piece of the word will begin
  const pieces = await page.waitForFunction(() => {
    const next = [...document.querySelectorAll('[data-cut="next"] path')];
    return next.length && next.map((p) => p.getAttribute("visibility"));
  });
  expect(new Set((await pieces.jsonValue()) as string[])).toEqual(new Set(["hidden"]));
  await expect(page.locator(".moon-reword-text")).toHaveText("Thursday");
});

test("a word the thread can’t spell is woven instead, and any can be left as it is", async ({ page }) => {
  for (const word of ["letters", "Crème brûlée", "Ångström", "5 March", "don’t"]) expect(sews(word), word).toBe(true);
  for (const word of ["Ελληνικά", "日本語", "हिन्दी", "العربية"]) expect(sews(word), word).toBe(false);
  await page.goto("/preview/reword?state=other");
  await expect(page.locator(".moon-reword")).toHaveAttribute("data-look", "woven");
  await expect(page.locator(".moon-reword-text")).toHaveText("日本語", { timeout: 8000 });
  await page.goto("/preview/reword?state=plain");
  await expect(page.locator(".moon-reword")).toHaveAttribute("data-look", "plain");
});

test("with less motion the word is simply another word", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/preview/reword?state=yours");
  await page.getByRole("button", { name: "Monday" }).click();
  await expect(page.locator(".moon-reword-text")).toHaveText("Monday", { timeout: 300 });
  await expect(page.locator(".moon-reword")).not.toHaveAttribute("data-lines", "");
});

sound("reword", ["headline", "yours", "other", "plain"]);
