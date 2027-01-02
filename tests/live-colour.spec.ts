import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

/*
 * Whatever is in use, chosen or alive wears one colour, --moon-live, taken from the theme's own --primary. The site has
 * exact values of its own, so the sums are tried on the stylesheet itself, as a project gets it.
 */
const css = readFileSync("registry/moonlit/moonlit.css", "utf8");

type Mode = "light" | "dark";
type Shade = [number, number, number];
const TOKENS = ["--primary", "--moon-live", "--moon-live-foreground", "--moon-live-deep", "--moon-brand", "--moon-brand-text", "--moon-brand-foreground", "--moon-brand-soft"] as const;
type Made = Record<(typeof TOKENS)[number], Shade>;

/** What is painted for each of these main colours. `own` is what the project says in its own stylesheet. */
async function made(page: Page, mode: Mode, mains: string[], own = "", sheet = css): Promise<Made[]> {
  await page.setContent(`<!doctype html><style>${sheet}</style><style>.light, .dark { ${own} }</style><body></body>`);
  return page.evaluate(
    ({ mode, mains, tokens }) => {
      const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      const ink = mode === "light" ? "oklch(0.145 0 0)" : "oklch(0.985 0 0)";
      const all = mains.map((main) => {
        const el = document.body.appendChild(document.createElement("div"));
        el.className = mode;
        el.style.cssText = `--primary: ${main}; --primary-foreground: #fafafa; --foreground: ${ink}`;
        el.innerHTML = tokens.map((t) => `<i style="background: var(${t})"></i>`).join("");
        return el;
      });
      return all.map((el) =>
        Object.fromEntries(
          tokens.map((t, i) => {
            // a tint is seen on a card
            pen.fillStyle = mode === "light" ? "#ffffff" : "#171717";
            pen.fillRect(0, 0, 1, 1);
            pen.fillStyle = getComputedStyle(el.children[i]).backgroundColor;
            pen.fillRect(0, 0, 1, 1);
            return [t, [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3)];
          }),
        ),
      ) as never;
    },
    { mode, mains, tokens: [...TOKENS] },
  );
}

const light = (c: Shade) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((y, v, i) => y + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: Shade, b: Shade) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const apart = (a: Shade, b: Shade) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

/** 216 colours, from all over what a screen can show. */
const STEPS = ["00", "33", "66", "99", "cc", "ff"];
const EVERY = STEPS.flatMap((r) => STEPS.flatMap((g) => STEPS.map((b) => `#${r}${g}${b}`)));
const BLUE: Record<Mode, Shade> = { light: [47, 91, 255], dark: [127, 155, 255] };
/** The page, a card and a quiet ground, as shadcn has them. */
const GROUNDS: Record<Mode, Shade[]> = { light: [[255, 255, 255], [245, 245, 245]], dark: [[10, 10, 10], [23, 23, 23], [38, 38, 38]] };

for (const mode of ["light", "dark"] as const) {
  test(`${mode}: a theme in black, white or grey gets our blue, for a mark in its own colour would say nothing`, async ({ page }) => {
    const greys = ["#000", "#fff", "#0c0d10", "hsl(0 0% 9%)", "oklch(0.205 0 0)", "oklch(0.922 0 0)", "oklch(0.205 none none)", "oklch(0.208 0.042 265.755)", "oklch(0.554 0.046 257.417)", "oklch(0.21 0.034 264.665)", "oklch(0.216 0.006 56.043)"];
    for (const [i, c] of (await made(page, mode, greys)).entries()) {
      expect(apart(c["--moon-live"], BLUE[mode]), `${greys[i]} → ${c["--moon-live"]}`).toBeLessThanOrEqual(1);
      expect(apart(c["--moon-live-deep"], BLUE.light), `${greys[i]}, deep → ${c["--moon-live-deep"]}`).toBeLessThanOrEqual(1);
    }
  });

  test(`${mode}: a theme in a colour gets that colour, and whatever it is can be read`, async ({ page }) => {
    // as it is, where nothing needs doing
    const good = mode === "light" ? ["#1447e6", "#7f22fe", "#c10007", "#007a55"] : ["#a3c9ab", "#fdc700", "#c4b4ff", "#00d5be"];
    for (const c of await made(page, mode, good)) expect(apart(c["--moon-live"], c["--primary"]), `${c["--primary"]} → ${c["--moon-live"]}`).toBeLessThanOrEqual(1);

    const mains = [...EVERY];
    // shadcn's own: some of them are a little more than a screen can show
    mains.push("oklch(0.577 0.245 27.325)", "oklch(0.586 0.253 17.585)", "oklch(0.646 0.222 41.116)", "oklch(0.648 0.2 131.684)", "oklch(0.424 0.199 265.638)", "oklch(0.852 0.199 91.936)", "oklch(0.541 0.281 293.009)");
    const least: Record<string, [number, string]> = {};
    for (const [i, c] of (await made(page, mode, mains)).entries()) {
      const say = (what: string, n: number) => (least[what] = n < (least[what]?.[0] ?? Infinity) ? [n, mains[i]] : least[what]);
      for (const g of GROUNDS[mode]) say("as a mark, or as a word", contrast(c["--moon-live"], g)), say("as a small word", contrast(c["--moon-brand-text"], g));
      say("as a small word on its own tint", contrast(c["--moon-brand-text"], c["--moon-brand-soft"]));
      say("with words on it", contrast(c["--moon-live-foreground"], c["--moon-live"]));
      say("with white words on the deep one", contrast([255, 255, 255], c["--moon-live-deep"]));
      expect([c["--moon-brand"], c["--moon-brand-foreground"]]).toEqual([c["--moon-live"], c["--moon-live-foreground"]]);
    }
    for (const [what, [n, main]] of Object.entries(least)) expect(n, `${what}: ${main} is the worst`).toBeGreaterThanOrEqual(4.5);
  });
}

test("what a project says itself is taken as it is, and the rest follows", async ({ page }) => {
  const [c] = await made(page, "light", ["#16a34a"], "--moon-live: #b4236a");
  expect(c["--moon-live"]).toEqual([180, 35, 106]);
  expect(c["--moon-brand"]).toEqual([180, 35, 106]);
  expect(c["--moon-live-deep"]).toEqual([180, 35, 106]);
  expect(c["--moon-live-foreground"]).toEqual([255, 255, 255]);
  // the main colour exactly, whatever it is: then what is written on it goes by that
  for (const own of await made(page, "light", EVERY, "--moon-live: var(--primary)")) {
    expect(own["--moon-live"]).toEqual(own["--primary"]);
    expect(contrast(own["--moon-live-foreground"], own["--moon-live"]), `words on ${own["--primary"]}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast([255, 255, 255], own["--moon-live-deep"]), `white words on the deep one of ${own["--primary"]}`).toBeGreaterThanOrEqual(4.5);
  }
});

test("a browser too old for the sums keeps what it had: the main colour, as it is", async ({ page }) => {
  const older = `${css.slice(0, css.indexOf("@supports (color: oklch("))}}`;
  const [green] = await made(page, "light", ["#16a34a"], "", older);
  expect(green["--moon-live"]).toEqual([22, 163, 74]);
  expect(green["--moon-brand"]).toEqual([22, 163, 74]);
  expect(green["--moon-live-foreground"]).toEqual([250, 250, 250]);
  expect(green["--moon-live-deep"]).toEqual(BLUE.light);
});

/** Every colour anything on the page is painted in: in the example, or within `at`. */
const worn = (page: Page, at = "main") =>
  page.locator(at).evaluate((root) => {
    const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
    const found = new Set<string>();
    for (const el of root.querySelectorAll("*"))
      for (const part of [null, "::before", "::after"]) {
        const css = getComputedStyle(el, part);
        for (const name of ["color", "background-color", "background-image", "border-top-color", "box-shadow", "outline-color", "fill", "stroke"])
          for (const [colour] of css.getPropertyValue(name).matchAll(/(?:rgba?|oklch|oklab|lab|color)\([^()]+\)/g)) {
            pen.clearRect(0, 0, 1, 1);
            pen.fillStyle = colour;
            pen.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
            if (a === 255) found.add([r, g, b].join(" "));
          }
      }
    return [...found];
  });

test("said once, it is the colour of every part that had ours written in", async ({ page }) => {
  test.setTimeout(90_000);
  const ours = [BLUE.light.join(" "), BLUE.dark.join(" ")];
  for (const at of ["crop/one", "curve/use", "duration/hope", "gradient/poster", "quantity/five", "range/stays", "repeat/second", "pad/shadow", "seats/chosen", "shortcut/set", "size/shelf", "tables/evening", "wheel/alarm"]) {
    await open(page, `/preview/${at}`);
    // some come a moment later, and some go over to the other colour by degrees
    const look = async () => {
      const colours = await worn(page);
      return { ours: colours.some((c) => ours.includes(c)), theirs: colours.includes("180 35 106") };
    };
    await expect.poll(look, at).toEqual({ ours: true, theirs: false });
    await page.addStyleTag({ content: ":root, .light { --moon-live: #b4236a !important; --moon-live-deep: #b4236a !important }" });
    await expect.poll(look, at).toEqual({ ours: false, theirs: true });
  }
});

test("the example on Theming: a black theme wears our blue, and a green one its own green", async ({ page }) => {
  await open(page, "/theming");
  const blue = BLUE.light.join(" ");
  const colours = () => worn(page, "[data-tryout]");
  await expect.poll(colours).toContain(blue);
  await page.getByRole("radio", { name: "Moss" }).click();
  // #2f5d3f is as good as black beside its own ink, so it is a little lighter
  await expect.poll(colours).toContain("50 99 67");
  // the last of the blue fades a little later
  await expect.poll(colours).not.toContain(blue);
});
