import type { Page } from "@playwright/test";
import { expect, open, sound, test } from "./look";

const at = (page: Page, state: string) => open(page, `/preview/run?state=${state}`);
const line = (page: Page) => page.locator(".moon-run-said").first();

test("at work it stays one line of one height, then says what came of it", async ({ page }) => {
  await at(page, "working");
  const heights = await page.evaluate(async () => {
    const el = document.querySelector<HTMLElement>(".moon-run")!;
    const seen = new Set<number>();
    const end = performance.now() + 9500;
    while (performance.now() < end) {
      seen.add(Math.round(el.getBoundingClientRect().height));
      await new Promise(requestAnimationFrame);
    }
    return [...seen];
  });
  expect(heights).toEqual([44]);
  await expect(line(page)).toHaveText("3 invoices are late, £8,185 in all");
});

test("no step flickers past: each is said for at least half a second", async ({ page }) => {
  await at(page, "working");
  const said = await page.evaluate(async () => {
    const out: { text: string; at: number }[] = [];
    const end = performance.now() + 9500;
    while (performance.now() < end) {
      const text = document.querySelector(".moon-run-said")!.textContent!;
      if (out.at(-1)?.text !== text) out.push({ text, at: performance.now() });
      await new Promise(requestAnimationFrame);
    }
    return out.map((o, i) => ({ text: o.text, ms: (out[i + 1]?.at ?? end) - o.at }));
  });
  expect(said.length).toBeGreaterThan(3);
  for (const s of said.slice(1, -1)) expect(s.ms, s.text).toBeGreaterThan(500);
});

test("running along the strip says what it was doing then", async ({ page }) => {
  await at(page, "done");
  const s = (await page.locator(".moon-run-strip").boundingBox())!;
  const point = async (f: number, dy = 0) => page.mouse.move(s.x + s.width * f, s.y + s.height / 2 + dy);
  await point(0.03);
  await expect(line(page)).toHaveText("Read 12 invoices");
  await point(0.5);
  await expect(line(page)).toHaveText("Checked them against payments");
  await point(0.99);
  await expect(line(page)).toHaveText("Told the studio");
  await page.mouse.move(10, 10);
  await expect(line(page)).toHaveText("3 invoices are late, £8,185 in all");
});

test("opened, each piece lands in its own row; closing, none leaves the card", async ({ page }) => {
  await at(page, "done");
  await page.getByRole("button", { name: "Show all 6 steps" }).click();
  const off = await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 740));
    return [...document.querySelectorAll<HTMLElement>(".moon-run-strip > i")].map((bar) => {
      const cell = document.querySelector(`[data-row="${bar.dataset.step}"] .moon-run-cell`)!.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      return Math.abs(b.top + b.height / 2 - (cell.top + cell.height / 2));
    });
  });
  for (const o of off) expect(o).toBeLessThan(1.2);
  await page.waitForTimeout(500);
  await expect(page.locator(".moon-run")).toHaveAttribute("data-landed", "true");
  // every ten milliseconds of it, each with everything held at that same moment: a slow machine draws only a few, and the bars a frame behind the card
  const worst = await page.evaluate(async () => {
    const card = document.querySelector(".moon-run")!;
    card.querySelector<HTMLElement>(".moon-run-more")!.click();
    const moving = () => document.getAnimations().filter((a): a is CSSTransition => a instanceof CSSTransition && card.contains((a.effect as KeyframeEffect).target));
    while (!moving().some((a) => a.transitionProperty === "grid-template-rows")) await new Promise(requestAnimationFrame);
    const all = moving();
    all.forEach((a) => a.pause());
    let most = -Infinity;
    for (let t = 0; t <= Math.max(...all.map((a) => Number(a.effect!.getComputedTiming().endTime))); t += 10) {
      all.forEach((a) => (a.currentTime = t));
      const foot = card.getBoundingClientRect().bottom;
      for (const bar of card.querySelectorAll(".moon-run-strip > i")) most = Math.max(most, bar.getBoundingClientRect().bottom - foot);
    }
    all.forEach((a) => a.play());
    return most;
  });
  expect(worst).toBeLessThanOrEqual(0);
});

test("caught half open, it turns round without a jump", async ({ page }) => {
  await at(page, "done");
  const jump = await page.evaluate(async () => {
    const more = document.querySelector<HTMLElement>(".moon-run-more")!;
    const last = [...document.querySelectorAll(".moon-run-strip > i")].at(-1)!;
    const y = () => last.getBoundingClientRect().top;
    more.click();
    await new Promise((r) => setTimeout(r, 170));
    const before = y();
    const at = performance.now();
    more.click();
    await new Promise(requestAnimationFrame);
    // what it may move in one frame, however long a slow machine takes over that frame
    return Math.abs(y() - before) / Math.max(1, (performance.now() - at) / 16.7);
  });
  expect(jump).toBeLessThan(45);
  await page.waitForTimeout(900);
  await expect(page.locator(".moon-run")).not.toHaveAttribute("data-open");
});

test("by keyboard: open it, open a step, close it", async ({ page }) => {
  await at(page, "done");
  const more = page.getByRole("button", { name: "Show all 6 steps" });
  await more.focus();
  await page.keyboard.press("Enter");
  const step = page.getByRole("button", { name: /Read 12 invoices/ });
  await step.focus();
  await page.keyboard.press("Enter");
  await expect(step).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("where paid_at is null")).toBeVisible();
  await page.getByRole("button", { name: "Hide the steps" }).press("Enter");
  await expect(page.getByRole("listitem").first()).not.toBeInViewport();
});

test("it can't go on: tried again, stopped halfway, carried on", async ({ page }) => {
  await at(page, "failed");
  await expect(line(page)).toHaveText("Payments turned it away", { timeout: 8000 });
  await expect(page.getByText("The 12 invoices it has read are kept", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(line(page)).toHaveText("Stopping after this step");
  await expect(line(page)).toHaveText("Stopped with 2 of 3 done", { timeout: 6000 });
  const time = await page.locator(".moon-run-time").first().textContent();
  await page.waitForTimeout(1200);
  expect(await page.locator(".moon-run-time").first().textContent()).toBe(time);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(line(page)).toHaveText("3 invoices are late, £8,185 in all", { timeout: 8000 });
});

test("waiting for a person isn't counted as work, and the answer goes on from there", async ({ page }) => {
  await at(page, "asking");
  await expect(line(page)).toHaveText("Waiting for you", { timeout: 12000 });
  const time = await page.locator(".moon-run-time").first().textContent();
  await page.waitForTimeout(1500);
  expect(await page.locator(".moon-run-time").first().textContent()).toBe(time);
  await page.getByRole("button", { name: "Send once" }).click();
  await expect(line(page)).toHaveText("Three reminders sent", { timeout: 9000 });
});

test("it says it's trying again, and counts down", async ({ page }) => {
  await at(page, "retry");
  await expect(line(page)).toHaveText(/Payments didn’t answer\. Again in [12] s/, { timeout: 8000 });
});

test("a finger reads the strip without opening it", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName === "firefox", "Playwright has no touch in Firefox");
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 760, height: 700 }, baseURL });
  await at(page, "done");
  const s = (await page.locator(".moon-run-strip").boundingBox())!;
  await page.touchscreen.tap(s.x + s.width * 0.5, s.y + s.height / 2);
  await page.waitForTimeout(300);
  await expect(page.locator(".moon-run")).not.toHaveAttribute("data-open");
  await page.touchscreen.tap(s.x - 200, s.y + s.height / 2);
  await expect(page.locator(".moon-run")).toHaveAttribute("data-open", "true");
  await page.close();
});

sound("run", ["open", "failed", "asking", "stopped", "many", "long", "rtl"], async (page, state) => {
  if (state === "failed") await expect(page.getByRole("button", { name: "Try again" })).toBeVisible({ timeout: 9000 });
  if (state === "asking") await expect(page.getByText("Send three reminders?")).toBeVisible({ timeout: 12000 });
});

test("with reduced motion nothing travels", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await at(page, "done");
  await page.getByRole("button", { name: "Show all 6 steps" }).click();
  await page.waitForTimeout(160);
  await expect(page.locator(".moon-run")).toHaveAttribute("data-landed", "true");
});
