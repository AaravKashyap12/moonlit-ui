import { expect, open, test } from "./watch";

/*
 * Hatching, dashes and shelves are repeating gradients. Firefox draws one without its lines, or floods it, as soon as one
 * of its colours is oklch() or color-mix(), and that is what shadcn's themes are written in. It draws the same gradient
 * right when its colours are in rgb(), so each is laid beside that.
 */
const SHADCN = ":root, .light { --background: oklch(1 0 0); --card: oklch(1 0 0); --foreground: oklch(0.145 0 0); --muted: oklch(0.97 0 0); --muted-foreground: oklch(0.556 0 0); --border: oklch(0.922 0 0); --input: oklch(0.922 0 0) }";
const HATCHED = ["event-calendar/month", "treemap/fits", "gantt/plan", "timeline/invoice", "bookshelf/was", "shop-week/was", "booking/tight", "meter/storage", "progress/waiting", "json-viewer/settings", "password/weak", "subscriptions/less", "opening/week", "notification-settings/loud", "reword/yours", "window/loose"];

test("hatching keeps its lines in a theme written in oklch()", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" }); // a bar that waits is dashed then, and still
  const wrong: string[] = [];
  for (const at of HATCHED) {
    await open(page, `/preview/${at}`);
    await page.addStyleTag({ content: SHADCN });
    // every repeating gradient the page's stylesheets have for something on it, and the same in rgb(): two tiles, on a ground no theme has
    const gradients = await page.evaluate(() => {
      const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      const rgb = (colour: string) => {
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
        return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
      };
      const board = document.body.appendChild(document.createElement("div"));
      board.id = "tiles";
      board.style.cssText = "position: fixed; inset: 0; z-index: 2147483647; display: flex; flex-wrap: wrap; align-content: flex-start; background: #f0f";
      const found: string[] = [];
      const tile = (gradient: string, names: string[], from: CSSStyleDeclaration) => {
        const el = board.appendChild(document.createElement("i"));
        el.style.cssText = "width: 60px; height: 460px"; // a shelf comes every 200 px
        for (const name of names) el.style.setProperty(name, from.getPropertyValue(name));
        el.style.color = from.color;
        el.style.backgroundImage = gradient;
        return getComputedStyle(el).backgroundImage;
      };
      const look = (rules: CSSRuleList) => {
        for (const rule of rules) {
          if (rule instanceof CSSStyleRule && /repeating-/.test(rule.cssText.split("{")[1] ?? "")) {
            // a state it isn't in now, such as a day that won't do while a booking is in hand, still has its colours to show
            const wearer = document.querySelector(rule.selectorText.replace(/::?(before|after)/g, "").replace(/\[data-[\w-]+(="[^"]*")?\]/g, ":is(*)")) ?? document.querySelector("main");
            for (const [written] of rule.cssText.matchAll(/repeating-\w+-gradient\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)/g)) {
              const names = [...written.matchAll(/--[\w-]+/g)].map(([name]) => name);
              const painted = tile(written, names, getComputedStyle(wearer!));
              if (painted === "none") {
                board.lastElementChild!.remove(); // it takes a length from something that isn't here
                continue;
              }
              tile(painted.replace(/(?:oklch|oklab|lch|lab|color)\([^()]*\)/g, rgb).replace(/ in srgb|in srgb (?=\S)/, ""), [], getComputedStyle(wearer!));
              found.push(written);
            }
          }
          if ("cssRules" in rule && !(rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches)) look((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of document.styleSheets) look(sheet.cssRules);
      return found;
    });
    expect(gradients.length, `${at} has hatching`).toBeGreaterThan(0);
    const picture = (await page.locator("#tiles").screenshot()).toString("base64");
    // how much of each tile is painted, and how unevenly
    const ink = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const pen = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d")!;
      pen.drawImage(img, 0, 0);
      const scale = img.width / innerWidth;
      return [...document.querySelectorAll("#tiles i")].map((tile) => {
        const r = tile.getBoundingClientRect();
        const d = pen.getImageData(r.x * scale, r.y * scale, r.width * scale, r.height * scale).data;
        let [sum, squares] = [0, 0];
        for (let i = 0; i < d.length; i += 4) {
          const v = (255 - d[i] + d[i + 1] + (255 - d[i + 2])) / 765;
          sum += v;
          squares += v * v;
        }
        const mean = sum / (d.length / 4);
        return [mean, Math.sqrt(Math.max(0, squares / (d.length / 4) - mean * mean))];
      });
    }, picture);
    gradients.forEach((g, i) => {
      const [is, should] = [ink[i * 2], ink[i * 2 + 1]];
      if (is.some((v, k) => Math.abs(v - should[k]) > 0.001 + should[k] * 0.1)) wrong.push(`${at}: painted ${is.map((v) => v.toFixed(3))} and not ${should.map((v) => v.toFixed(3))}: ${g}`);
    });
  }
  expect(wrong).toEqual([]);
});
