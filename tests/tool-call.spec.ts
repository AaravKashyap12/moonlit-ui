import { expect, open, sound, test } from "./look";

test("a value in the sentence can be changed and the call run again", async ({ page }) => {
  await open(page, "/preview/tool-call");
  await expect(page.getByText("No payment found")).toBeVisible();
  await page.getByRole("button", { name: "Change reference, now INV-2039" }).click();
  await page.keyboard.type("INV-2041");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Searching")).toBeVisible();
  await expect(page.getByText("One payment, £1,120")).toBeVisible({ timeout: 4000 });
  await page.getByRole("button", { name: "Show the call itself" }).click();
  await expect(page.locator(".moon-tool-place[data-value=reference]")).toHaveText('"INV-2041",');
  await expect(page.locator(".moon-tool-out pre")).toContainText('"amount": 1120');
  // Escape leaves it as it was
  await page.getByRole("button", { name: "Change table, now payments" }).click();
  await page.keyboard.type("elsewhere");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Change table, now payments" })).toBeFocused();
});

test("each value sets off from its word and lands in the call, and nothing spills under the card", async ({ page }) => {
  await open(page, "/preview/tool-call");
  const seen = await page.evaluate(async () => {
    const mid = (el: Element) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const; };
    document.querySelector<HTMLElement>(".moon-tool-toggle")!.click();
    let first: number[] | null = null;
    const end = performance.now() + 900;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const places = [...document.querySelectorAll(".moon-tool-place[data-said]")];
      if (places.length && !first)
        first = places.map((p) => {
          // put back to where it sets off from: on a slow machine the first frame there is may find it half way
          const [move] = p.getAnimations(), now = move?.currentTime ?? null;
          if (move) move.currentTime = 0;
          const a = mid(p.firstElementChild!), b = mid(document.querySelector(`.moon-tool-value[data-value="${(p as HTMLElement).dataset.value}"]`)!);
          if (move) move.currentTime = now;
          return Math.hypot(a[0] - b[0], a[1] - b[1]);
        });
    }
    const card = document.querySelector(".moon-tool-call")!.getBoundingClientRect();
    return { first, inside: [...document.querySelectorAll(".moon-tool-place")].every((p) => p.getBoundingClientRect().bottom < card.bottom), moving: document.querySelectorAll(".moon-tool-place").length };
  });
  expect(seen.first).toHaveLength(3);
  for (const d of seen.first!) expect(d).toBeLessThan(60);
  expect(seen).toMatchObject({ inside: true, moving: 4 });
});

test("caught half way, the values turn round; a failure can be tried again", async ({ page }) => {
  await open(page, "/preview/tool-call?state=failed");
  await page.evaluate(async () => {
    const t = document.querySelector<HTMLElement>(".moon-tool-toggle")!;
    t.click();
    await new Promise((r) => setTimeout(r, 160));
    t.click();
  });
  await page.waitForTimeout(700);
  await expect(page.locator(".moon-tool-place")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No payment found")).toBeVisible({ timeout: 4000 });
});

sound("tool-call", ["done", "open", "failed", "several", "long", "rtl"]);
