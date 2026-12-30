import { expect, open, sound, test } from "./look";
import { readThoughts } from "../registry/moonlit/thinking-words";

test("it finds where it changed its mind", () => {
  expect(readThoughts("Sort by date. That puts 2044 first. Wait, that’s when it was sent. So 2039.\n\nEmail them.\n\nActually, ring.")).toEqual([
    { text: "Sort by date. That puts 2044 first.", dropped: true },
    { text: "Wait, that’s when it was sent. So 2039." },
    { text: "Email them.", dropped: true },
    { text: "Actually, ring." },
  ]);
  expect(readThoughts("We wait for them. No one is late.").some((t) => t.dropped)).toBe(false);
  expect(readThoughts("")).toEqual([]);
});

test("watched as it thinks, a dropped idea steps aside without breaking its lines again", async ({ page }) => {
  await open(page, "/preview/thinking?state=watching");
  const second = page.locator("li").nth(1);
  await expect(page.locator("li")).toHaveCount(2, { timeout: 8000 });
  await expect(second).toContainText("2044 at the top.", { timeout: 8000 });
  const before = (await second.boundingBox())!.height;
  await expect(second).toHaveAttribute("data-dropped", "true", { timeout: 6000 });
  await page.waitForTimeout(700);
  expect(Math.abs((await second.boundingBox())!.height - before)).toBeLessThan(1);
  await expect(page.getByRole("button")).toHaveAccessibleName(/changed its mind twice/, { timeout: 15000 });
});

test("closed, it's one line high from start to finish, and opens by keyboard", async ({ page }) => {
  await open(page, "/preview/thinking?state=thinking");
  const heights = await page.evaluate(async () => {
    const seen = new Set<number>();
    const end = performance.now() + 6500;
    while (performance.now() < end) {
      seen.add(document.querySelector<HTMLElement>(".moon-thinking")!.offsetHeight);
      await new Promise(requestAnimationFrame);
    }
    return [...seen];
  });
  expect(heights).toEqual([32]);
  await page.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Ringing is better.", { exact: false })).toBeVisible();
});

sound("thinking", ["done", "open", "straight", "rtl"]);
