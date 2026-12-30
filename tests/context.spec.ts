import { fitContext } from "../registry/moonlit/context-fit";
import { expect, open, sound, test } from "./look";

test("the oldest go first, what's kept never does", () => {
  const p = (id: string, tokens: number, more = {}) => ({ id, tokens, ...more });
  const all = [p("rules", 10, { fixed: true }), p("a", 20), p("b", 30, { kept: true }), p("c", 25)];
  expect(fitContext(all, 100)).toEqual({ gone: [], leaving: [], used: 85, over: false });
  expect(fitContext(all, 100, 20)).toEqual({ gone: [], leaving: ["a"], used: 85, over: false });
  expect(fitContext(all, 70, 0)).toMatchObject({ gone: ["a"], used: 65 });
  expect(fitContext(all, 70, 20)).toMatchObject({ gone: ["a"], leaving: ["c"], over: false });
  expect(fitContext(all, 70, 40)).toMatchObject({ over: true });
});

test("it says what a message would push out, before and after; a kept piece is safe", async ({ page }) => {
  await open(page, "/preview/context");
  const row = (name: string) => page.locator("li", { hasText: name });
  await expect(page.locator(".moon-context-status")).toHaveText("Sending this pushes out 1 thing");
  await expect(row("The brief you wrote")).toContainText("Goes next");
  await page.getByRole("button", { name: "Keep The brief you wrote on Monday" }).click();
  await expect(row("The brief you wrote")).toContainText("Kept");
  await expect(row("First questions")).toContainText("Goes next");
  await page.getByRole("button", { name: "Send it" }).click();
  await expect(row("First questions")).toContainText("Forgotten");
  await expect(page.locator(".moon-context-status")).toHaveText("1 thing forgotten");
  // nothing in the strip lies past its end, and the kept piece stands behind the instructions
  await page.waitForTimeout(700);
  const at = await page.evaluate(() => {
    const strip = document.querySelector(".moon-context-strip")!.getBoundingClientRect();
    const kept = document.querySelector(".moon-context-strip [data-state=kept]")!.getBoundingClientRect();
    const fixed = document.querySelector(".moon-context-strip [data-state=fixed]")!.getBoundingClientRect();
    return { gap: kept.left - fixed.right, over: Math.max(...[...document.querySelectorAll(".moon-context-strip > i:not([data-state=gone])")].map((e) => e.getBoundingClientRect().right)) - strip.right };
  });
  expect(Math.abs(at.gap)).toBeLessThan(1);
  expect(at.over).toBeLessThan(1);
});

sound("context", ["writing", "closed", "gone", "over", "empty", "rtl"]);
