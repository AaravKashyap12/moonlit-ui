/*
 * The moon with the hare in front of it, from our mark, cut in one line for each part: public/art/moon-day.avif and
 * moon-night.avif, and site/hero/moon-lines.ts, which says which line is which.
 *
 *   node tools/art/moon-lines.mjs
 *
 * Run it again whenever a part is added. They go in the order of the catalogue, from the top of the moon to its foot, so
 * what belongs together lies together. A line is never broken for a shape: it swells where it is dark, and the hare is
 * where it swells most. By night it is the other way about, since there the lines are the light. The seas and the bright
 * craters are where they really are.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const ids = [...read("site/light.ts").matchAll(/\["([\w-]+)","/g)].map((m) => m[1]);
const parts = ids.map((id) => {
  const file = read(`site/parts/${id}.ts`).match(/file:\s*"([^"]+)"/)[1];
  const size = [file, file.replace(/\.tsx$/, ".css")].reduce((n, f) => n + (fs.existsSync(path.join(root, f)) ? fs.statSync(path.join(root, f)).size : 0), 0);
  return [id, size];
});
const mark = Object.fromEntries([...read("site/logo.tsx").matchAll(/(far|near|body): "([^"]+)"/g)].map((m) => [m[1], m[2]]));

function cut({ parts, mark, night }) {
  const R = 336, PITCH = 6.72, GAP = 4;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const chance = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const grain = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return mix(mix(grain(i, j), grain(i + 1, j), u), mix(grain(i, j + 1), grain(i + 1, j + 1), u), v); };
  const rough = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 5, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 9) * 0.15 + noise(x * 9, y * 9) * 0.08;
  // across, down, and how wide and tall, in moons: Imbrium, Serenity, Tranquillity, Crises, Fertility, Nectar, the Ocean of Storms, Humours, Clouds, Cold, Vapours
  const SEAS = [[-0.27, -0.5, 0.29, 0.26], [0.27, -0.44, 0.19, 0.17], [0.46, -0.15, 0.22, 0.17], [0.81, -0.29, 0.1, 0.1], [0.72, 0.1, 0.13, 0.19], [0.55, 0.27, 0.1, 0.09], [-0.64, -0.16, 0.24, 0.44], [-0.59, 0.41, 0.12, 0.12], [-0.3, 0.34, 0.2, 0.16], [0.02, -0.83, 0.42, 0.055], [0.06, -0.22, 0.09, 0.08]];
  // and the bright craters with their rays: Tycho, Copernicus, Kepler, Aristarchus
  const RAYS = [[-0.14, 0.68, 0.3], [-0.33, -0.16, 0.13], [-0.6, -0.13, 0.08], [-0.68, -0.4, 0.06]];
  /** How dark the moon itself is there. */
  const dark = (x, y) => {
    let s = 0;
    for (const [a, b, w, h] of SEAS) s = Math.max(s, smooth(1.5, 0.5, Math.hypot((x - a) / w, (y - b) / h) + 0.7 * (rough(x * 5 + 4, y * 5 + 2) - 0.5)));
    let t = 0.2 + 0.56 * s + 0.2 * (rough(x * 8, y * 8) - 0.5) + 0.22 * smooth(0.66, 1.03, Math.hypot(x + 0.14, y + 0.16));
    for (const [a, b, r] of RAYS) { const d = Math.hypot(x - a, y - b), q = Math.atan2(y - b, x - a); t -= 0.5 * Math.exp(-d / r) * (0.4 + 0.6 * Math.max(0, Math.sin(q * 6 + a * 20)) ** 2); }
    return clamp(t, 0, 1);
  };
  const pen = document.createElement("canvas").getContext("2d"), shapes = Object.values(mark).map((d) => new Path2D(d));
  // she sits on the hill at the foot of it, and a line that comes to her runs on across her, as wide as it can
  const SHE = { scale: 0.96, x: 0.03, y: 0.77 };
  const inside = (x, y) => y > R * (0.765 - 0.07 * Math.exp(-(((x / R - 0.02) / 0.44) ** 2)) + 0.05 * (x / R + 0.3) ** 2) || shapes.some((p) => pen.isPointInPath(p, (x / R - SHE.x) / SHE.scale, (y / R - SHE.y) / SHE.scale));
  /** 0 outside her, 1 inside, and in between for a hair's breadth, so that a line swells into her. */
  const she = (x, y) => { let n = 0; for (let i = -4; i <= 4; i++) for (const j of [-1.6, 0, 1.6]) n += inside(x + i * 1.5, y + j); return smooth(0, 1, n / 27); };
  const width = (x, y) => {
    const d = dark(x / R, y / R), q = she(x, y);
    return PITCH * (night ? mix(0.86 - 0.66 * d, 0.045, q) : mix(0.085 + 0.44 * d, 0.9, q));
  };

  /* each rule, from one side of the moon to the other, broken in two or three so that there are as many as there are parts */
  const rules = [];
  for (let y = -R + PITCH * 0.6, row = 0; y < R; y += PITCH, row++) rules.push({ row, y, half: Math.sqrt(R * R - y * y) });
  const pieces = (long) => rules.map((r) => Math.max(1, Math.round((r.half * 2) / long)));
  let n = pieces(200);
  for (let long = 120, best = Infinity; long < 400; long += 0.25) { const got = pieces(long), off = Math.abs(got.reduce((a, b) => a + b) - parts.length); if (off < best) [best, n] = [off, got]; }
  for (let off = parts.length - n.reduce((a, b) => a + b); off; off -= Math.sign(off)) {
    // one more where the pieces are longest, or one fewer where they are shortest
    const i = rules.reduce((m, r, k) => { const v = (r.half * 2) / n[k], w = (rules[m].half * 2) / n[m]; return off > 0 ? (v > w ? k : m) : n[k] > 1 && (n[m] < 2 || v < w) ? k : m; }, 0);
    n[i] += Math.sign(off);
  }
  const lines = rules.flatMap(({ row, y, half }, i) => {
    const at = [-half];
    for (let k = 1; k < n[i]; k++) at.push(-half + (half * 2 * (k + (chance(i * 13 + k) - 0.5) * 0.66)) / n[i]);
    at.push(half);
    return at.slice(1).map((b, k) => ({ row, y, a: at[k] + (k ? GAP / 2 : 0), b: b - (k < n[i] - 1 ? GAP / 2 : 0) }));
  });
  const edge = [];
  for (const l of lines) {
    // a point where there is something to say: at the ends, every so often, and close together where she begins
    const xs = [l.a];
    let was = width(l.a, l.y), last = l.a;
    for (let x = l.a + 1.5; x < l.b - 1; x += 1.5) { const w = width(x, l.y); const tip = Math.min(x - l.a, l.b - x); if (Math.abs(w - was) > 0.3 || x - last > 18 || (tip < 15 && x - last > 2.9)) { xs.push(x); was = w; last = x; } }
    xs.push(l.b);
    const up = [], foot = [];
    xs.forEach((x, i) => {
      const end = clamp(Math.min(x - l.a, l.b - x) / 15), half = i && i < xs.length - 1 ? Math.max(0.18, (width(x, l.y) / 2) * Math.sqrt(1 - (1 - end) ** 2)) : 0;
      const y = l.y + Math.sin(x * 0.017 + l.row * 1.7) * 0.4 + Math.sin(x * 0.05 + l.row) * 0.2;
      up.push(`${+x.toFixed(1)} ${+(y - half).toFixed(1)}`); if (half) foot.unshift(`${+x.toFixed(1)} ${+(y + half).toFixed(1)}`);
    });
    l.d = `M${up.join(" ")} ${foot.join(" ")}Z`;
  }
  // which part is which line: in the order of the catalogue, from the top of the moon to its foot
  return lines.map((l, i) => [parts[i][0], l.row, Math.round(l.a), Math.round(l.b), Math.round(parts[i][1] / 1024), l.d]);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const [day, night] = [await page.evaluate(cut, { parts, mark, night: false }), await page.evaluate(cut, { parts, mark, night: true })];
await browser.close();
if (day.length !== parts.length) throw new Error(`${day.length} lines for ${parts.length} parts`);
// filed as ink on nothing, like the other drawings: the page gives it its colour
for (const [name, lines] of [["day", day], ["night", night]])
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1680" height="1680" viewBox="-350 -350 700 700"><path d="${lines.map((l) => l[5]).join("")}"/></svg>`)).avif({ quality: 46, effort: 7 }).toFile(path.join(root, `public/art/moon-${name}.avif`));
fs.writeFileSync(path.join(root, "site/hero/moon-lines.ts"), `// Made by tools/art/moon-lines.mjs, with public/art/moon-day.avif and moon-night.avif. Don't change it by hand.
/** One line of the moon: the part it stands for, which rule it is on, where it begins and ends, and how many KB of code the part is. The middle of the moon is 0, 0. */
export type MoonLine = [id: string, row: number, from: number, to: number, kb: number];
export const MOON = { radius: 336, pitch: 6.72, first: ${(-336 + 6.72 * 0.6).toFixed(3)} };
export const lines: MoonLine[] = ${JSON.stringify(day.map((l) => l.slice(0, 5)))};
`);
const kb = (f) => (fs.statSync(path.join(root, f)).size / 1024).toFixed(0);
console.log(parts.length, "parts,", day.length, "lines,", kb("public/art/moon-day.avif"), "and", kb("public/art/moon-night.avif"), "KB");
