import type { Page } from "@playwright/test";
import { phone } from "./finger";
import { expect, open, test } from "./watch";

/*
 * The first screen: five drawings, and whichever of them somebody has reached for is the part itself. A drawing has to
 * answer at once, turn round when the hand does, never jump, and lie exactly under what it is of.
 */
const THINGS = ["weather", "trip", "globe", "model-picker", "turntable"] as const;
/** The picture in each part: what its drawing is of. */
const PICTURE = { weather: ".moon-weather-view", trip: ".moon-trip-view", globe: ".moon-globe-view", "model-picker": ".moon-model-list", turntable: ".moon-turntable-deck" };
type Id = (typeof THINGS)[number];

const thing = (page: Page, id: Id) => page.locator(`[data-thing="${id}"]`);
const part = (page: Page, id: Id) => thing(page, id).locator("[data-part]");
const stopTheHands = (page: Page) => page.getByRole("button", { name: "Stop the hands" }).click();
/** The hand is stopped, and all of them lie ready. */
const ready = async (page: Page) => {
  await stopTheHands(page);
  await expect.poll(() => page.locator("[data-part]").evaluateAll((all) => all.filter((p) => !p.firstElementChild).length), { timeout: 30_000 }).toBe(0);
};
/** A place on a drawing, in the window. */
const on = async (page: Page, id: Id, across: number, down: number) => {
  const b = (await thing(page, id).locator("> i").boundingBox())!;
  return [b.x + b.width * across, b.y + b.height * down] as const;
};
const alive = (page: Page) => page.locator("[data-alive]").evaluateAll((all) => all.map((t) => (t as HTMLElement).dataset.thing));

test.beforeEach(({ page }) => page.setViewportSize({ width: 1440, height: 900 }));

test("the first of them is there at once, by itself, and only that one", async ({ page }) => {
  await open(page, "/");
  await expect(part(page, "weather")).toHaveAttribute("data-live", "", { timeout: 6000 });
  await expect.poll(() => alive(page)).toEqual(["weather"]);
  await expect(page.locator("[data-live]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Copy the command that adds Weather/ })).toBeVisible();
});

test("one hand shows three of them, and then rests", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const seen = { clipboard: 0, keyboard: 0, order: [] as string[], most: 0 };
    Object.assign(window, { seen });
    if (navigator.clipboard) navigator.clipboard.writeText = async () => void seen.clipboard++;
    setInterval(() => {
      if (document.activeElement?.closest("[data-thing]")) seen.keyboard++;
      const now = [...document.querySelectorAll<HTMLElement>("[data-alive]")];
      seen.most = Math.max(seen.most, now.length);
      for (const t of now) if (seen.order.at(-1) !== t.dataset.thing) seen.order.push(t.dataset.thing!);
    }, 40);
  });
  await open(page, "/");
  const seen = () => page.evaluate(() => (window as unknown as { seen: { clipboard: number; keyboard: number; order: string[]; most: number } }).seen);
  await expect.poll(async () => (await seen()).order, { timeout: 100_000, intervals: [500] }).toEqual(["weather", "globe", "model-picker"]);
  // what it had last stays, and the arrow is put away
  await expect(page.locator("[data-thing] ~ svg")).not.toHaveAttribute("data-here", "", { timeout: 20_000 });
  await page.waitForTimeout(1500);
  expect(await seen()).toEqual({ clipboard: 0, keyboard: 0, order: ["weather", "globe", "model-picker"], most: 1 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a drawing answers a pointer in the same moment, and closes behind it", async ({ page }) => {
  await open(page, "/");
  await ready(page);
  await page.mouse.move(720, 640);
  for (const id of ["globe", "turntable", "trip", "model-picker", "weather"] as const) {
    const [x, y] = await on(page, id, 0.4, 0.45);
    await page.evaluate((i) => {
      const t = document.querySelector(`[data-thing="${i}"]`)!, w = window as unknown as { answered?: number };
      w.answered = undefined;
      t.addEventListener("pointerover", () => {
        const from = performance.now(), look = () => (t.querySelector("[data-live]") ? (w.answered = performance.now() - from) : requestAnimationFrame(look));
        look();
      }, { once: true });
    }, id);
    await page.mouse.move(x, y, { steps: 3 });
    await expect.poll(() => page.evaluate(() => (window as unknown as { answered?: number }).answered ?? 999), { message: `${id} answers` }).toBeLessThan(60);
    await expect.poll(() => alive(page), { message: `${id} is the one` }).toEqual([id]);
    await expect(part(page, id)).toHaveCSS("clip-path", "none", { timeout: 10_000 });
    await expect(page.locator("[data-live]"), "and the one before it is a drawing again").toHaveCount(1, { timeout: 10_000 });
    await expect(thing(page, id).getByRole("link").first()).toHaveCSS("opacity", "1");
  }
  await page.mouse.move(720, 420);
  await expect(page.locator("[data-live]")).toHaveCount(0, { timeout: 10_000 });
});

test("turned round halfway it goes back from where it is, and nothing jumps", async ({ page }) => {
  await open(page, "/");
  await ready(page);
  // whatever the hand had is theirs to let go of
  const [x, y] = await on(page, "trip", 0.5, 0.4);
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.move(x, y - 190);
  await expect(page.locator("[data-live]")).toHaveCount(0, { timeout: 10_000 });
  // how wide what is open is, in every frame
  await page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('[data-thing="trip"] [data-part]')!, svg = document.body.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")), path = svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
    svg.setAttribute("style", "position:fixed;visibility:hidden;width:0;height:0;overflow:visible");
    const wide: [number, number][] = [];
    Object.assign(window, { wide });
    const look = (t: number) => {
      const clip = p.style.clipPath;
      if (clip.startsWith("path")) { path.setAttribute("d", clip.slice(clip.indexOf('"') + 1, clip.lastIndexOf('"'))); wide.push([t, Math.min(1400, path.getBBox().width)]); } else if (clip) wide.push([t, 1400]);
      else if (wide.length && wide.at(-1)![1]) wide.push([t, 0]);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  for (const away of [90, 220, 380]) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(away);
    await page.mouse.move(x, y - 190);
    await page.waitForTimeout(70);
    await page.mouse.move(x + 20, y);
    await page.waitForTimeout(120);
    await page.mouse.move(x, y - 190);
    await page.waitForTimeout(900);
  }
  const wide = await page.evaluate(() => (window as unknown as { wide: [number, number][] }).wide);
  expect(wide.length).toBeGreaterThan(20);
  expect(Math.max(...wide.map(([, w]) => w))).toBeGreaterThan(150);
  // from one frame to the next it goes no further than it could have in that time. What is read in a frame was done in it or in the one before
  for (let i = 1; i < wide.length; i++) {
    const [t, w] = wide[i], [s, v] = wide[i - 1], ms = Math.max(t - s, s - (wide[i - 2]?.[0] ?? s));
    if (v && w && v < 1400 && w < 1400) expect(Math.abs(w - v), `in ${Math.round(ms)} ms, at ${Math.round(v)} px`).toBeLessThan(60 + ms * 9);
    if (!w) expect(v, "small when it goes").toBeLessThan(140);
  }
});

test("what was done with one is put back while nobody looks", async ({ page }) => {
  await open(page, "/");
  await ready(page);
  const hour = thing(page, "weather").getByRole("slider", { name: "Hour" });
  const [x, y] = await on(page, "weather", 0.3, 0.4);
  await page.mouse.move(x, y, { steps: 3 });
  await expect(part(page, "weather")).toHaveCSS("clip-path", "none", { timeout: 10_000 });
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + i * 20, y);
  await page.mouse.up();
  await expect.poll(async () => Number(await hour.getAttribute("aria-valuenow"))).toBeGreaterThan(5);
  await page.mouse.move(720, 420);
  await expect(part(page, "weather")).not.toHaveAttribute("data-live", "", { timeout: 10_000 });
  await expect(hour).toHaveAttribute("aria-valuenow", "0", { timeout: 15_000 });
});

test("what nobody is near is asleep, and lets go of its graphics. It is awake again before it is seen", async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const made: WebGLRenderingContext[] = [], get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      const c = (get as (...a: unknown[]) => unknown).apply(this, a);
      if (/webgl/.test(String(a[0])) && c && !made.includes(c as WebGLRenderingContext)) made.push(c as WebGLRenderingContext);
      return c;
    } as typeof get;
    Object.assign(window, { graphics: () => made.filter((c) => !c.isContextLost()).length, made: () => made.length });
  });
  await open(page, "/");
  await ready(page);
  // off the one the hand had
  const [x, y] = await on(page, "trip", 0.5, 0.4);
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.move(720, 420);
  await expect(page.locator("[data-asleep]")).toHaveCount(5, { timeout: 15_000 });
  const graphics = () => page.evaluate(() => (window as unknown as { graphics: () => number }).graphics());
  await expect.poll(graphics, { timeout: 15_000, message: "graphics that are still held" }).toBe(0);
  const [gx, gy] = await on(page, "globe", 0.35, 0.6);
  await page.mouse.move(gx, gy, { steps: 6 });
  await expect(part(page, "globe")).toHaveCSS("clip-path", "none", { timeout: 10_000 });
  // and there is something in it by then: a machine without a graphics card has a plain one instead
  if (await page.evaluate(() => (window as unknown as { made: () => number }).made())) expect(await graphics(), browserName).toBeGreaterThan(0);
  await expect(thing(page, "weather").locator("[data-asleep]")).toHaveCount(1);
});

test("the sand is turned over when somebody comes, and not before", async ({ page }) => {
  await open(page, "/");
  let n = 0;
  const laid = () => page.locator("[data-thing]").evaluateAll((all) => all.filter((t) => t.querySelector("[data-part]")!.firstElementChild).map((t) => (t as HTMLElement).dataset.thing));
  await expect.poll(async () => { await page.mouse.move(718 + (n++ % 2) * 2, 430); return laid(); }, { timeout: 30_000 }).toEqual(["weather", "trip", "globe", "turntable"]);
  const [x, y] = await on(page, "model-picker", 0.5, 0.6);
  await page.mouse.move(x - 40, y, { steps: 3 });
  await page.mouse.move(x, y);
  await expect(part(page, "model-picker")).toHaveAttribute("data-live", "", { timeout: 3000 });
  await expect(thing(page, "model-picker").locator("[data-running]")).not.toHaveCount(0);
});

test("no rule listens to the whole page: every frame of the running sand would restyle all of it", async ({ page }) => {
  await open(page, "/");
  const rules = await page.evaluate(() => {
    const all: string[] = [], go = (list: CSSRuleList) => { for (const r of list) { if ("selectorText" in r) all.push((r as CSSStyleRule).selectorText); if ("cssRules" in r) go((r as CSSGroupingRule).cssRules); } };
    for (const s of document.styleSheets) go(s.cssRules);
    return { many: all.length, whole: all.filter((t) => t.split(",").some((one) => /^\s*(html|body|:root|\*)?(\[[^\]]*\]|\.[\w-]+)*:has\(/.test(one) && /^\s*(html|body|:root|\*|:has)/.test(one))) };
  });
  expect(rules.many).toBeGreaterThan(500);
  expect(rules.whole).toEqual([]);
});

test("the command is for whichever was last, and is left alone by somebody who is at it", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) } }));
  await open(page, "/");
  const [x, y] = await on(page, "globe", 0.4, 0.6);
  await page.mouse.move(x, y, { steps: 4 });
  await expect.poll(() => alive(page)).toEqual(["globe"]);
  const copy = page.getByRole("button", { name: /^Copy the command that adds Globe/ });
  await expect(copy).toHaveText(/npx shadcn@latest add @moonlit-ui\/\s*globe/);
  await copy.click();
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe("npx shadcn@latest add @moonlit-ui/globe");
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toHaveCount(1);
  // the hand would be back by now
  await page.waitForTimeout(6000);
  await expect(copy).toBeVisible();
});

test("with a keyboard: the name of each is first and wakes it, and then come its own controls", async ({ page, browserName }) => {
  await open(page, "/");
  await ready(page);
  // Safari goes past links with Tab, and stops at them with Option
  const next = browserName === "webkit" ? "Alt+Tab" : "Tab";
  const inside = () => page.evaluate(() => { const a = document.activeElement!; return [a.closest<HTMLElement>("[data-thing]")?.dataset.thing ?? null, a.matches("a") ? "name" : "control"]; });
  await page.keyboard.press(next);
  expect(await inside()).toEqual(["weather", "name"]);
  await expect.poll(() => alive(page)).toEqual(["weather"]);
  await page.keyboard.press(next);
  expect(await inside()).toEqual(["weather", "control"]);
  await page.keyboard.press("End");
  await expect(thing(page, "weather").getByRole("slider", { name: "Hour" })).toHaveAttribute("aria-valuenow", "23");
  // a pointer that is only lying about doesn't take it away
  await page.mouse.move(700, 430);
  await page.mouse.move(720, 420);
  await page.waitForTimeout(500);
  expect(await alive(page)).toEqual(["weather"]);
  await page.keyboard.press(next);
  expect(await inside()).toEqual(["trip", "name"]);
  await expect.poll(() => alive(page)).toEqual(["trip"]);
  // what has the keyboard is never behind a drawing, from either side
  await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  expect(await inside()).toEqual(["weather", "control"]);
  await expect.poll(() => alive(page)).toEqual(["weather"]);
});

test("to a screen reader all five are there from the start, each under its own name", async ({ page }) => {
  await open(page, "/");
  await ready(page);
  await page.mouse.move(720, 640);
  await expect(page.getByRole("group", { name: "Weather", exact: true }).getByRole("slider", { name: "Hour" })).toHaveCount(1);
  await expect(page.getByRole("group", { name: "Journey", exact: true }).getByRole("slider")).not.toHaveCount(0);
  await expect(page.getByRole("group", { name: "Globe", exact: true }).getByRole("group", { name: /Arrow keys turn it/ })).toHaveCount(1);
  await expect(page.getByRole("group", { name: "Model picker", exact: true }).getByRole("radio")).toHaveCount(3);
  await expect(page.getByRole("group", { name: "Turntable", exact: true }).getByRole("button")).not.toHaveCount(0);
});

test("where nothing may move by itself, the first is real from the start and the rest change places with their drawings", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/");
  await expect(part(page, "weather")).toHaveCSS("clip-path", "none", { timeout: 6000 });
  await expect(page.getByRole("button", { name: /the hands/ })).toBeHidden();
  await expect.poll(() => page.locator("[data-part]").evaluateAll((all) => all.filter((p) => !p.firstElementChild).length), { timeout: 30_000 }).toBe(0);
  await page.waitForTimeout(1200);
  await expect(page.locator("[data-by-hand]")).toHaveCount(0);
  expect(await alive(page)).toEqual(["weather"]);
  // never anything in between
  await page.evaluate(() => {
    const w = window as unknown as { between: number };
    w.between = 0;
    new MutationObserver((all) => { for (const m of all) if ((m.target as HTMLElement).style.clipPath.startsWith("path")) w.between++; }).observe(document.querySelector("main")!, { attributes: true, attributeFilter: ["style"], subtree: true });
  });
  const [x, y] = await on(page, "globe", 0.4, 0.6);
  await page.mouse.move(x, y, { steps: 3 });
  await expect.poll(() => alive(page)).toEqual(["globe"]);
  await expect(part(page, "globe")).toHaveCSS("clip-path", "none");
  await expect(page.locator("[data-live]")).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { between: number }).between)).toBe(0);
});

for (const [what, width, height] of [["a table", 1440, 900], ["a tablet", 820, 1180], ["a phone", 390, 844], ["a small phone", 360, 660]] as const)
  test(`on ${what} every drawing lies exactly where its part's picture is, in the room kept for it`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, "/");
    if (width > 1100) await ready(page);
    for (const id of THINGS) {
      const it = thing(page, id);
      if (!(await it.isVisible())) continue;
      if (width > 1100) {
        await page.mouse.move(...(await on(page, id, 0.45, 0.4)), { steps: 3 });
        await expect(part(page, id)).toHaveAttribute("data-live", "");
      } else await it.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect.poll(() => part(page, id).evaluate((p) => !!p.firstElementChild), { timeout: 15_000 }).toBe(true);
      const [drawn, real, kept, tall] = await it.evaluate((e, sel) => {
        const box = (q: Element) => { const r = q.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        const p = e.querySelector<HTMLElement>("[data-part]")!, min = parseFloat(getComputedStyle(p).minHeight) || 0;
        p.style.minHeight = "0";
        const t = p.getBoundingClientRect().height;
        p.style.minHeight = "";
        return [box(e.querySelector(":scope > i")!), box(p.querySelector(sel)!), min, t] as const;
      }, PICTURE[id]);
      // the sand timers' drawing takes in the line they stand on, and not the words under it
      const sides = id === "model-picker" ? [0, 2] : [0, 1, 2, 3];
      for (const i of sides) expect(Math.abs(drawn[i] - real[i]), `${id}, ${["left", "top", "right", "bottom"][i]}`).toBeLessThan(0.8);
      if (width <= 1100) expect(Math.abs(kept - tall), `${id}: ${tall} px tall, ${kept} kept`).toBeLessThan(2);
    }
  });

test.describe("under a finger", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "only Chromium can be given real touches");

  test("one pull wakes a drawing and goes on with what is in it", async ({ browser, baseURL }) => {
    const { page, finger, wrong, close } = await phone(browser, baseURL, "/");
    await page.waitForTimeout(1200);
    const hour = thing(page, "weather").getByRole("slider", { name: "Hour" });
    // nothing of it is there yet: it comes, and wakes, and goes along, all under the same finger
    expect(await part(page, "weather").evaluate((p) => p.childElementCount)).toBe(0);
    const b = (await thing(page, "weather").locator("> i").boundingBox())!, y = Math.min(page.viewportSize()!.height - 12, b.y + b.height * 0.3);
    await finger.down([b.x + 90, y]);
    await expect(part(page, "weather")).toHaveAttribute("data-live", "", { timeout: 1000 });
    for (let i = 1; i <= 10; i++) { await finger.to([b.x + 90 + i * 14, y], 2); await page.waitForTimeout(30); }
    await finger.up();
    await expect.poll(async () => Number(await hour.getAttribute("aria-valuenow"))).toBeGreaterThan(5);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(wrong).toEqual([]);
    await close();
  });
});

for (const [width, height] of [[390, 700], [320, 568]])
  test(`on a phone ${width} px wide each comes alive as you get to it, and is let go of once it is out of sight`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, "/");
    await expect(part(page, "globe")).toHaveAttribute("data-live", "", { timeout: 10_000 });
    await expect(part(page, "weather")).not.toHaveAttribute("data-live", "");
    await expect(page.getByRole("button", { name: /^Copy the command that adds Globe/ })).toBeVisible();
    const tall = () => page.locator("[data-thing]").first().evaluate((t) => t.parentElement!.offsetHeight);
    const before = await tall();
    for (const id of ["weather", "trip"] as const) {
      await thing(page, id).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect(part(page, id)).toHaveCSS("clip-path", "none", { timeout: 15_000 });
      expect(Math.abs((await tall()) - before), "nothing under it has moved").toBeLessThan(2);
    }
    expect(await part(page, "globe").evaluate((p) => p.childElementCount)).toBe(0);
    await page.evaluate(() => scrollTo({ top: 3200, behavior: "instant" }));
    await expect.poll(() => page.locator("[data-part]").evaluateAll((all) => all.filter((p) => p.firstElementChild).length)).toBe(0);
  });
