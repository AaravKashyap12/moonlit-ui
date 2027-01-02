// Writes each part's package list from what its files import: node tools/fix-deps.mjs
// The build refuses a list that disagrees with the code (site/registry.ts); this puts it right.
import fs from "node:fs";

const DIR = "registry/moonlit/";
const GIVEN = new Set(["react", "react-dom", "clsx", "tailwind-merge"]);
const imports = (t) => [...t.matchAll(/^(?:import|export)\b(?:[^;"']*?\sfrom)?\s*["']([^"']+)["']/gm)].map((m) => m[1]);
function walk(name, seen, needs) {
  if (!/\.(css|tsx?)$/.test(name)) name += fs.existsSync(`${DIR}${name}.tsx`) ? ".tsx" : ".ts";
  if (seen.has(name)) return;
  seen.add(name);
  if (name.endsWith(".css")) return;
  for (const from of imports(fs.readFileSync(DIR + name, "utf8"))) {
    if (from.startsWith("./")) walk(from.slice(2), seen, needs);
    else if (!from.startsWith("@/")) needs.add(from.split("/").slice(0, from.startsWith("@") ? 2 : 1).join("/"));
  }
}
for (const f of fs.readdirSync("site/parts")) {
  const path = `site/parts/${f}`;
  const text = fs.readFileSync(path, "utf8");
  const file = text.match(/file: "registry\/moonlit\/([^"]+)"/)?.[1];
  if (!file) continue;
  const seen = new Set();
  const needs = new Set();
  walk(file, seen, needs);
  // read as it is written in the file, where a new line may be spelled \n
  for (const from of imports((text.match(/imports: `([^`]*)`/)?.[1] ?? "").replaceAll("\\n", "\n"))) if (from.startsWith("@/components/moonlit/")) walk(from.slice(21), seen, needs);
  const deps = [...needs].filter((n) => !GIVEN.has(n)).sort();
  const next = text.replace(/deps: \[[^\]]*\]/, `deps: [${deps.map((d) => `"${d}"`).join(", ")}]`);
  if (next !== text) {
    fs.writeFileSync(path, next);
    console.log(f, deps.join(", "));
  }
}
