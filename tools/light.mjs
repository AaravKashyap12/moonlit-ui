// Writes site/light.ts: the names of the parts, which every page needs, without the rest of what is written
// about them, which only a part's own page does. node tools/light.mjs, or --check to see that it is up to date.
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

/** What every page may know about a part. The whole of it is in site/catalogue, which is for the server. */
export type LightPart = { id: string; name: string; purpose: string; /** What people call it. */ called: string; states: { id: string; label: string }[] };
export const lightGroups = rows.map(([id, title, parts]) => ({ id, title, parts: parts.map(([id, name, purpose, first, called]): LightPart => ({ id, name, purpose, called, states: [{ id: first, label: "" }] })) }));
export const lightParts: LightPart[] = lightGroups.flatMap((g) => g.parts);
export const lightById: Record<string, LightPart> = Object.fromEntries(lightParts.map((p) => [p.id, p]));
export const lightGroupOf: Record<string, string> = Object.fromEntries(lightGroups.flatMap((g) => g.parts.map((p) => [p.id, g.title])));
`;
const at = "site/light.ts", was = fs.existsSync(at) ? fs.readFileSync(at, "utf8") : "";
if (process.argv.includes("--check")) { if (was !== out) { console.error("site/light.ts is out of date: node tools/light.mjs"); process.exit(1); } }
else { fs.writeFileSync(at, out); console.log(groups.reduce((n, g) => n + g[2].length, 0), "parts,", Math.round(out.length / 1024), "KB"); }
