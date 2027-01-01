// Writes the three lists that are made from site/parts/index.ts, the one place where the parts are listed by hand:
// site/light.ts: the names of the parts, which every page needs, without the rest of what is written about them, which
//   only a part's own page does
// site/demos/index.ts and all.ts: where each part's example is, for the browser and for the server
// node tools/light.mjs, or --check to see that they are up to date.
import fs from "node:fs";
const index = fs.readFileSync("site/parts/index.ts", "utf8");
const fileOf = Object.fromEntries([...index.matchAll(/^import \{ part as (p_\w+) \} from "\.\/([\w-]+)";/gm)].map((m) => [m[1], m[2]]));
const word = (text, key, from = 0) => { const m = new RegExp(`\\b${key}:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(text.slice(from)); return m && JSON.parse(m[1]); };
const called = fs.readFileSync("site/called.ts", "utf8");
const groups = [...index.matchAll(/\{ id: "([\w-]+)", title: "([^"]+)", parts: \[([^\]]*)\] \}/g)].map(([, id, title, list]) => [id, title, list.split(",").map((p) => p.trim()).filter(Boolean).map((p) => {
  const text = fs.readFileSync(`site/parts/${fileOf[p]}.ts`, "utf8"), one = [word(text, "id"), word(text, "name"), word(text, "purpose"), word(text, "id", text.indexOf("states: [")), word(called, "called", called.search(new RegExp(`^  "?${word(text, "id")}"?: `, "m")))];
  if (one.some((x) => !x)) throw new Error(`site/parts/${fileOf[p]}.ts: can't find its ${["id", "name", "purpose", "first state", "everyday name (site/called.ts)"][one.findIndex((x) => !x)]}`);
  return one;
})]);
const out = `// Made by tools/light.mjs from site/parts: id, name, what it is for, its first state, and what people call it. Don't change it by hand.
type Row = [id: string, name: string, purpose: string, first: string, called: string];
const rows: [id: string, title: string, parts: Row[]][] = [
${groups.map(([id, title, parts]) => `  [${JSON.stringify(id)}, ${JSON.stringify(title)}, [\n${parts.map((p) => `    ${JSON.stringify(p)},`).join("\n")}\n  ]],`).join("\n")}
];

/** What every page may know about a part. The whole of it is in site/parts, which is for the server. */
export type LightPart = { id: string; name: string; purpose: string; /** What people call it. */ called: string; /** The state its examples open in. */ first: string };
export const lightGroups = rows.map(([id, title, parts]) => ({ id, title, parts: parts.map(([id, name, purpose, first, called]): LightPart => ({ id, name, purpose, first, called })) }));
export const lightParts: LightPart[] = lightGroups.flatMap((g) => g.parts);
export const lightById: Record<string, LightPart> = Object.fromEntries(lightParts.map((p) => [p.id, p]));
export const lightGroupOf: Record<string, string> = Object.fromEntries(lightGroups.flatMap((g) => g.parts.map((p) => [p.id, g.title])));
`;
const ids = groups.flatMap(([, , parts]) => parts.map(([id]) => id)), key = (id) => (/-/.test(id) ? `"${id}"` : id), name = (id) => `d_${id.replaceAll("-", "_")}`;
const browser = `"use client";

// Made by tools/light.mjs from site/parts/index.ts. Don't change it by hand.
import { lazyDemo } from "./lazy-demo";
import type { Demo } from "./types";

/** Where each part's demo lives. The code is fetched when the part comes near: see lazy-demo. */
const files: Record<string, () => Promise<{ demo: Demo }>> = {
${ids.map((id) => `  ${key(id)}: () => import("./${id}"),`).join("\n")}
};

export const demos: Record<string, Demo> = Object.fromEntries(Object.entries(files).map(([id, load]) => [id, lazyDemo(id, load)]));
`;
const server = `/*
 * Every demo at once, for the server only: it renders the page from these, so
 * each part's place and look are in the first paint. The browser never loads
 * this file; it fetches parts one at a time (lazy-demo.tsx).
 *
 * Made by tools/light.mjs from site/parts/index.ts. Don't change it by hand.
 */
import type { Demo } from "./types";
${ids.map((id) => `import { demo as ${name(id)} } from "./${id}";`).join("\n")}

export const all: Record<string, Demo> = {
${ids.map((id) => `  ${key(id)}: ${name(id)},`).join("\n")}
};
`;
const made = { "site/light.ts": out, "site/demos/index.ts": browser, "site/demos/all.ts": server };
for (const [at, text] of Object.entries(made)) {
  if (!process.argv.includes("--check")) fs.writeFileSync(at, text);
  else if (!fs.existsSync(at) || fs.readFileSync(at, "utf8") !== text) { console.error(`${at} is out of date: node tools/light.mjs`); process.exitCode = 1; }
}
if (!process.argv.includes("--check")) console.log(ids.length, "parts in", Object.keys(made).join(", "));
