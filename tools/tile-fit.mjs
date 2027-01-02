// Measures the preview of every part against the frame every tile has, and writes how much smaller each has to be
// drawn (site/tile-fit.ts). Build and start the site on 4342 first. node tools/tile-fit.mjs, or --check.
import fs from "node:fs";
import { chromium } from "@playwright/test";
const FRAME = [262, 200], check = process.argv.includes("--check"); // the narrowest tile there is on a wide screen
const b = await chromium.launch(), found = {}, bad = [];
await Promise.all([0, 1, 2, 3].map(async (k) => {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto("http://localhost:4342/components"); await p.waitForTimeout(1500);
  const ids = await p.evaluate(() => [...document.querySelectorAll("[data-part-link]")].map((e) => e.dataset.partLink));
  for (let i = k; i < ids.length; i += 4) {
    const card = p.locator(`[data-part-link="${ids[i]}"]`).first();
    await card.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await p.waitForTimeout(520);
    found[ids[i]] = await card.evaluate((e) => {
      const frame = e.querySelector("[data-tile]"), scale = parseFloat(getComputedStyle(frame).scale) || 1, f = frame.parentElement.getBoundingClientRect();
      let roots = [...frame.children]; while (roots.some((r) => getComputedStyle(r).display === "contents")) roots = roots.flatMap((r) => (getComputedStyle(r).display === "contents" ? [...r.children] : [r]));
      const r = roots.map((x) => x.getBoundingClientRect()).filter((x) => x.width && x.height); if (!r.length) return null;
      const [l, t, R, B] = [Math.min(...r.map((x) => x.left)), Math.min(...r.map((x) => x.top)), Math.max(...r.map((x) => x.right)), Math.max(...r.map((x) => x.bottom))];
      return { w: (R - l) / scale, h: (B - t) / scale, gaps: [t - f.top, f.bottom - B, l - f.left, f.right - R].map(Math.round) };
    });
  }
}));
await b.close();
const fit = {};
for (const [id, m] of Object.entries(found).sort()) {
  if (!m) { bad.push(`${id}: nothing to see`); continue; }
  const k = Math.min(1, FRAME[0] / m.w, FRAME[1] / m.h);
  if (k < 0.995) fit[id] = Math.floor(k * 100) / 100;
  if (k < 0.74) bad.push(`${id}: ${Math.round(m.w)} by ${Math.round(m.h)} has to be drawn at ${k.toFixed(2)}, too small to read`);
  if (m.w < 60 && m.h > 60) bad.push(`${id}: only ${Math.round(m.w)} wide`);
  if (check && Math.min(...m.gaps) < 12) bad.push(`${id}: comes within ${Math.min(...m.gaps)} px of the edge of its tile`);
}
if (!check) fs.writeFileSync("site/tile-fit.ts", `// Made by tools/tile-fit.mjs: how much smaller a preview is drawn so that it stays inside the frame every tile has.\nexport const tileFit: Record<string, number> = {\n${Object.entries(fit).map(([k, v]) => `  ${/^[a-z]\w*$/.test(k) ? k : JSON.stringify(k)}: ${v},`).join("\n")}\n};\n`);
console.log(Object.keys(found).length, "tiles,", Object.keys(fit).length, check ? "larger than the frame before fitting" : "fitted"); if (bad.length) console.log(bad.join("\n"));
process.exitCode = check && bad.length ? 1 : 0;
