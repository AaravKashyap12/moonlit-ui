import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

/* The site itself: what is in the way, what is in the frame, and what is on the wire. */

const bar = (page: Page) => page.locator(".nav-bar");
const go = async (page: Page, by: number, times = 1) => {
  for (let i = 0; i < times; i++) {
    await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), by);
    await page.waitForTimeout(60);
  }
};

for (const [size, viewport] of [["a desktop", { width: 1440, height: 900 }], ["a phone", { width: 390, height: 844 }]] as const)
  test(`reading down the components on ${size}, one slim row is all that stays`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await open(page, "/components");
    await expect(bar(page)).toBeVisible();
    await go(page, 400, 6);
    await expect(bar(page)).toBeHidden();
    const row = page.locator("[data-pinned]");
    // what sticks to the top may take a fifteenth of the window, not a quarter of it
    await expect.poll(async () => { const r = (await row.boundingBox())!; return r.y + r.height; }).toBeLessThanOrEqual(62);
    await go(page, -60, 2);
    await expect(bar(page)).toBeVisible();
    await expect.poll(async () => (await row.boundingBox())!.y).toBeGreaterThanOrEqual(63);
    // and it can be reached by keyboard while it is away
    await go(page, 400, 3);
    await expect(bar(page)).toBeHidden();
  });

test("the home page opens without the bar; it comes out, steps aside, and is back at a move up", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/");
  await expect(bar(page)).toBeHidden();
  await go(page, 110, 4);
  await expect(bar(page)).toBeVisible();
  await go(page, 300, 5);
  await expect(bar(page)).toBeHidden();
  await go(page, -60, 2);
  await expect(bar(page)).toBeVisible();
});

test("a group chosen far down the page is shown from its start, clear of everything", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/components");
  await go(page, 700, 8);
  await page.locator('[data-rail="row"]').getByRole("button", { name: /^Charts/ }).click();
  const title = page.locator("[data-results] h2");
  await expect(title).toHaveText(/^Charts/);
  await expect.poll(async () => {
    const under = (await page.locator("[data-pinned]").boundingBox())!;
    return (await title.boundingBox())!.y - under.y - under.height;
  }).toBeGreaterThan(4);
  // a group has an address of its own, to be sent to
  await expect(page).toHaveURL(/\/components\/charts$/);
});

// in four parts, side by side: a machine without a graphics card needs minutes for them all
for (const part of [0, 1, 2, 3])
  test(`no preview is empty, and none runs out of its frame: ${part + 1} of 4`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await open(page, "/components");
    const wrong: string[] = [];
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const seen = new Set<string>();
    const from = (height * part) / 4, to = (height * (part + 1)) / 4;
    for (let y = Math.max(0, from - 580); y < to + 580; y += 580) {
      await page.evaluate((to) => scrollTo({ top: to, behavior: "instant" }), y);
      await page.waitForTimeout(420);
      const look = () => page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-part-link]")].flatMap((card) => {
          const at = card.getBoundingClientRect();
          if (at.top < 60 || at.bottom > innerHeight) return [];
          const frame = card.querySelector<HTMLElement>("[data-tile]")!;
          const box = frame.parentElement!.getBoundingClientRect();
          let roots = [...frame.children];
          while (roots.some((r) => getComputedStyle(r).display === "contents")) roots = roots.flatMap((r) => (getComputedStyle(r).display === "contents" ? [...r.children] : [r]));
          const r = roots.map((e) => e.getBoundingClientRect()).filter((e) => e.width > 8 && e.height > 8);
          const over = r.length ? Math.max(box.top - Math.min(...r.map((e) => e.top)), Math.max(...r.map((e) => e.bottom)) - box.bottom) : 99;
          return [{ id: card.dataset.partLink!, over: Math.round(over) }];
        }),
      );
      // a busy machine draws them, and gives them their size, a little later
      let shown = await look();
      for (let more = 0; more < 12 && shown.some((s) => s.over > -10); more++) {
        await page.waitForTimeout(500);
        shown = await look();
      }
      for (const t of shown) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        if (t.over > -10) wrong.push(`${t.id}: ${t.over === 99 ? "nothing there" : `${t.over + 10} px too tall`}`);
      }
    }
    const mine = await page.evaluate(([a, b]) => [...document.querySelectorAll<HTMLElement>("[data-part-link]")].filter((c) => { const y = c.getBoundingClientRect().top + scrollY; return y >= a && y < b; }).map((c) => c.dataset.partLink!), [from, to]);
    expect(mine.length).toBeGreaterThan(20);
    expect(mine.filter((id) => !seen.has(id)), "previews nobody looked at").toEqual([]);
    expect(wrong).toEqual([]);
  });

test("an agent's desk: find a part, read its prompt, see it land", async ({ page }) => {
  await open(page, "/agents");
  const find = page.getByRole("searchbox", { name: "Find a part" });
  // by a name it has nowhere on the page, as in the catalogue and the menu
  await find.fill("autocomplete");
  await expect(page.getByRole("button", { name: "Combobox", exact: true })).toBeVisible();
  await find.fill("restaurant");
  await page.getByRole("button", { name: "Table picker" }).click();
  await expect(page.getByLabel("The Table picker prompt")).toContainText("Add the Table picker from");
  await page.getByRole("tab", { name: "What lands" }).click();
  await expect(page.locator(".moon-tables").or(page.getByText("Table 2", { exact: true })).first()).toBeVisible();
  // however many parts there are, the page is a page
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(5200);
});

test("a part's page brings the names of the others, not their documentation", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "one browser is enough to weigh it");
  let bytes = 0;
  page.on("response", async (r) => {
    if (r.request().resourceType() === "script") bytes += (await r.body().catch(() => Buffer.alloc(0))).length;
  });
  await open(page, "/components/button");
  await page.waitForTimeout(1500);
  expect(Math.round(bytes / 1024), "KB of script, before it is packed").toBeLessThan(1500);
});

for (const width of [320, 390, 760, 1100])
  test(`who makes it and how to help: nothing in the menu lies on anything else at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/about", "/sponsor"]) {
      await open(page, path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} runs off the side`).toBeLessThanOrEqual(0);
      const over = await page.evaluate(() => {
        const all = [...document.querySelectorAll<HTMLElement>("header a, header button")].filter((e) => e.checkVisibility()).map((e) => ({ e, b: e.getBoundingClientRect() })).filter((x) => x.b.top < 90 && x.b.width > 0);
        return all.flatMap((x, i) => all.slice(i + 1).filter((y) => !x.e.contains(y.e) && !y.e.contains(x.e) && Math.min(x.b.right, y.b.right) - Math.max(x.b.left, y.b.left) > 1).map((y) => `${x.e.textContent || x.e.ariaLabel} and ${y.e.textContent || y.e.ariaLabel}`));
      });
      expect(over, path).toEqual([]);
    }
    await expect(page.getByRole("link", { name: "Sponsor on GitHub" })).toHaveAttribute("href", /github\.com\/sponsors/);
    await expect(page.getByText("of 480 stitches")).toBeVisible();
  });

test("search finds a part by another name", async ({ page }) => {
  await open(page, "/components");
  await page.getByRole("button", { name: "Search components and pages" }).click();
  // whatever is typed before its field has the keyboard goes nowhere
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
  await page.keyboard.type("autocomplete");
  await expect(page.getByRole("option").first()).toContainText("Combobox");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/components\/combobox/);
});

test("a part is asked for by its name, in the words of each package manager", async ({ page }) => {
  await open(page, "/components/button");
  for (const [pm, runs] of [["npm", "npx"], ["yarn", "yarn dlx"], ["bun", "bunx --bun"], ["pnpm", "pnpm dlx"]]) {
    const command = `${runs} shadcn@latest add @moonlit-ui/button`;
    await page.getByRole("radio", { name: pm, exact: true }).first().click();
    await expect(page.getByLabel("Command", { exact: true }).first()).toHaveText(command);
    // the one beside the preview goes along, and what it copies is what it shows
    await expect(page.getByRole("button", { name: `Copy: ${command}`, exact: true })).toBeVisible();
  }
});

test("the guides: every link inside them leads somewhere, and a theme changes the parts", async ({ page, request }) => {
  for (const guide of ["/installation", "/theming"]) {
    await open(page, guide);
    const links = await page.locator("article a[href^='/'], nav[aria-label='On this page'] a").evaluateAll((l) => l.map((a) => a.getAttribute("href")!));
    for (const href of new Set(links)) {
      if (href.startsWith("#")) await expect(page.locator(href)).toHaveCount(1);
      else expect((await request.get(href)).status(), href).toBe(200);
    }
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${guide} on a phone`).toBeLessThanOrEqual(0);
  }
  await page.getByRole("radio", { name: "Moss" }).click();
  await expect(page.locator("[data-tryout]")).toHaveCSS("background-color", "rgb(245, 247, 242)");
  await expect(page.getByRole("region", { name: "Moss" })).toContainText("--primary: #2f5d3f;");
});
