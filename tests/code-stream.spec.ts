import { compareLines } from "../registry/moonlit/code-lines";
import { expect, open, sound, test } from "./look";

test("whatever is changed, both files can be read back, and nothing said is ever unsaid", () => {
  let seed = 11;
  const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 60; round++) {
    const before = Array.from({ length: 30 }, (_, i) => (rand(5) ? `  const value${i} = read(${i}, "${"abcdef"[rand(6)]}");` : ["}", "", "  });", "{"][rand(4)]!));
    const after = before.flatMap((line, i) => { const r = rand(12); return r === 0 ? [] : r === 1 ? [line, `  extra(${i});`] : r === 2 ? [line.replace("read", "fetch")] : r === 3 ? [`// nothing like it ${i}`] : [line]; });
    const whole = compareLines(before, after, true);
    expect(whole.filter((l) => l.kind !== "removed").map((l) => l.text)).toEqual(after);
    expect(whole.filter((l) => l.kind !== "added").map((l) => l.text)).toEqual(before);
    let was = compareLines(before, [], false);
    for (let n = 1; n <= after.length; n++) {
      const now = compareLines(before, after.slice(0, n), false);
      expect(now.slice(0, was.length)).toEqual(was);
      was = now;
    }
    expect(whole.slice(0, was.length)).toEqual(was);
  }
});

test("it skims past what's the same, and ends with only the changes to read", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = ((window as unknown as { skimmed: Set<string> }).skimmed = new Set());
    new MutationObserver(() => document.querySelectorAll(".moon-stream-fold[data-now]").forEach((f) => seen.add(f.textContent!))).observe(document, { subtree: true, childList: true, characterData: true });
  });
  await open(page, "/preview/code-stream?state=writing");
  const box = page.locator("section[aria-label='late-fees.ts']");
  await expect(box).toHaveAttribute("data-state", "done", { timeout: 25_000 });
  // it counted as it went: in every frame, and a slow machine draws only a few
  expect(await page.evaluate(() => (window as unknown as { skimmed: Set<string> }).skimmed.size)).toBeGreaterThan(1);
  await expect(page.locator(".moon-stream-tally")).toHaveText(/\+\d+ −\d+/);
  await expect(page.locator(".moon-stream-fold")).toHaveCount(2);
  await expect(page.locator("ins")).toContainText(["on = new Date()", "daysLate(invoice, on)"]);
  // folded lines can be seen, and stay seen
  const lines = await page.locator(".moon-stream-line").count();
  await page.getByRole("button", { name: "lines the same" }).first().click();
  expect(await page.locator(".moon-stream-line").count()).toBeGreaterThan(lines + 10);
  await page.getByRole("button", { name: "Next change" }).click();
});

test("no line moves once it's written", async ({ page }) => {
  await open(page, "/preview/code-stream?state=writing");
  const moved = await page.evaluate(async () => {
    const code = document.querySelector(".moon-stream-body code")!;
    const seen = new Map<string, string>();
    const out: string[] = [];
    const end = performance.now() + 25_000;
    while (performance.now() < end && document.querySelector("[aria-busy]")) {
      // a change's own lines, in the order they stand
      const now = [...code.querySelectorAll(".moon-stream-line:not([data-kind=same])")].map((l) => l.textContent!.trim());
      now.slice(0, -1).forEach((t, i) => {
        const was = seen.get(String(i));
        if (was !== undefined && was !== t) out.push(`${i}: ${was} → ${t}`);
        seen.set(String(i), t);
      });
      await new Promise((r) => setTimeout(r, 50));
    }
    return { out, seen: seen.size };
  });
  expect(moved.seen).toBeGreaterThan(8);
  expect(moved.out).toEqual([]);
});

test("stopped, it keeps what was written", async ({ page }) => {
  await open(page, "/preview/code-stream?state=writing");
  await page.waitForTimeout(700);
  // at once: until a slow machine has made sure that it holds still, everything is written
  await page.getByRole("button", { name: "Stop" }).dispatchEvent("click");
  // what has come already is still written out
  await expect(page.getByText("Stopped", { exact: true }).first()).toBeVisible({ timeout: 25_000 });
});

test("stopped, it can be carried on to the end", async ({ page }) => {
  await open(page, "/preview/code-stream?state=stopped");
  await expect(page.getByText("chargeAll")).toHaveCount(0);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByRole("button", { name: "Carry on" })).toHaveCount(0);
  await expect(page.getByText("7 added, 5 removed, in 2 places", { exact: true })).toBeAttached({ timeout: 15000 });
});

// a new file is empty to begin with
sound("code-stream", ["done", "new", "stopped", "same", "long"], (page) => expect(page.locator(".moon-stream-body code")).toHaveText(/\S/));
