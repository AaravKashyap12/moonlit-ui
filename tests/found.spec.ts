import { CALLED } from "@/site/called";
import { lightParts } from "@/site/light";
import { finds, wordsOf } from "@/site/search";
import { expect, open, test } from "./watch";

/* What a search engine is given, without JavaScript, on every page in the site map. */

test.skip(({ browserName }) => browserName !== "chromium", "no browser is needed: one is enough");

const first = (html: string, find: RegExp) => find.exec(html)?.[1] ?? "";

test("every page says what it is, once, and differently from every other", async ({ request }) => {
  test.setTimeout(120_000);
  const map = await (await request.get("/sitemap.xml")).text();
  const paths = [...map.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
  expect(paths.length).toBeGreaterThan(250);
  const wrong: string[] = [];
  const titles = new Map<string, string>(), said = new Map<string, string>(), pictures = new Set<string>();
  const queue = [...paths];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        const answer = await request.get(path);
        const html = await answer.text();
        const fault = (what: string) => wrong.push(`${path}: ${what}`);
        if (answer.status() !== 200) fault(`answers ${answer.status()}`);
        const title = first(html, /<title>(.*?)<\/title>/s), about = first(html, /<meta name="description" content="([^"]*)"/);
        if (title.length < 20 || title.length > 75) fault(`its title has ${title.length} letters: ${title}`);
        if (about.length < 60 || about.length > 170) fault(`its description has ${about.length} letters`);
        if (titles.has(title)) fault(`has the title of ${titles.get(title)}`);
        if (said.has(about)) fault(`has the description of ${said.get(about)}`);
        titles.set(title, path);
        said.set(about, path);
        const own = first(html, /rel="canonical" href="https?:\/\/[^/"]+([^"]*)"/) || "/";
        if (own !== path) fault(`says its address is ${own}`);
        const picture = first(html, /property="og:image" content="https?:\/\/[^/"]+([^"]*)"/);
        if (picture) pictures.add(picture);
        else fault("has no picture for a link");
        const body = html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, "");
        const heads = body.match(/<h1\b/g)?.length ?? 0;
        if (heads !== 1) fault(`has ${heads} first headings`);
        for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);
      }
    }),
  );
  for (const p of pictures) if (!(await request.get(p)).ok()) wrong.push(`${p} isn't there`);
  expect(wrong).toEqual([]);
});

test("an address that leads nowhere says so, and knows what was meant", async ({ page }) => {
  for (const [asked, meant] of [["/components/sheats", "Seat picker"], ["/components/date-picker", "Date picker"], ["/components/modal", "Dialog"], ["/pricing", "Pricing"]]) {
    const answer = await page.request.get(asked);
    expect(answer.status(), asked).toBe(404);
    expect(await answer.text()).toMatch(/<meta name="robots" content="noindex/);
    // the page itself, whose own 404 the browser writes in its console
    await page.route(`**${asked}`, async (r) => r.fulfill({ response: await r.fetch(), status: 200 }));
    await open(page, asked);
    await expect(page.locator("[data-slot=moon-not-found] li a").filter({ hasText: "Perhaps this one" }), asked).toContainText(meant);
  }
});

test("an address from before leads to the home page", async ({ request }) => {
  for (const old of ["/winter", "/art/moonlight.avif", "/art/moonlight-small.avif", "/art/boughs.avif"]) {
    const answer = await request.get(old, { maxRedirects: 0 });
    expect([answer.status(), answer.headers().location], old).toEqual([308, "/"]);
  }
  // and nothing that is there is taken for one of them
  expect((await request.get("/art/night.avif", { maxRedirects: 0 })).status()).toBe(200);
});

test("no address is taken for a part because every object in JavaScript has something by that name", async ({ request }) => {
  for (const name of ["constructor", "toString", "__proto__"])
    for (const path of [`/components/${name}`, `/components/${name}.md`, `/preview/${name}`, `/preview/${name}/any`, `/prompt/${name}`, `/r/${name}.json`]) expect((await request.get(path)).status(), path).toBe(404);
});

test("a part is found by its everyday name, in the catalogue and in the menu", async ({ page }) => {
  expect(lightParts.filter((p) => !finds(wordsOf(p), CALLED[p.id].called)).map((p) => p.id)).toEqual([]);
  await open(page, "/components");
  await page.getByRole("searchbox", { name: "Search components" }).fill("bar progress");
  await expect(page.locator("[data-part-link=progress]")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeFocused();
  await page.keyboard.type("login page");
  await expect(page.getByRole("option", { name: /^Sign in/ })).toBeVisible();
});
