import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Part } from "@/site/catalogue";
import { parts } from "@/site/catalogue";
import { LIBRARY_NAME, SITE_URL, TAGLINE } from "@/site/config";

/*
 * What installing a part copies, worked out from the source itself: the part's file, whatever its example
 * imports, and every file those import in turn. Nothing here is a list kept by hand, so an install can never
 * miss a file and the example on the page runs as it is. The Manual tab and /r/<part>.json both read it.
 */

const FOLDER = "registry/moonlit";
/** How the examples import a part once it is installed. */
const MINE = "@/components/moonlit/";
/** Every shadcn project has these already: they come with its cn(). */
const GIVEN = new Set(["react", "react-dom", "clsx", "tailwind-merge"]);

export type PartFile = { name: string; code: string };

const read = (name: string) => readFile(path.join(process.cwd(), FOLDER, name), "utf8");
const imports = (code: string) => [...code.matchAll(/^(?:import|export)\b(?:[^;"']*?\sfrom)?\s*["']([^"']+)["']/gm)].map((m) => m[1]);
const packageOf = (from: string) => from.split("/").slice(0, from.startsWith("@") ? 2 : 1).join("/");

/** The files of a part, its own first, then what they share. Also the packages all of them need. */
export async function filesOf(part: Part): Promise<{ files: PartFile[]; packages: string[] }> {
  const files = new Map<string, string>();
  const packages = new Set<string>();
  async function add(name: string) {
    if (files.has(name)) return;
    const code = await read(name);
    files.set(name, code);
    if (name.endsWith(".css")) return;
    for (const from of imports(code)) {
      if (from.startsWith("./")) await add(await resolve(from.slice(2)));
      else if (from !== "@/lib/utils") {
        if (from.startsWith("@/")) throw new Error(`${name} imports ${from}, which would not exist in someone else's project`);
        const pkg = packageOf(from);
        if (!GIVEN.has(pkg)) packages.add(pkg);
      }
    }
  }
  await add(path.basename(part.file));
  for (const from of imports(part.usage?.imports ?? "")) if (from.startsWith(MINE)) await add(await resolve(from.slice(MINE.length)));
  const own = path.basename(part.file).replace(/\.tsx?$/, "");
  const rank = (n: string) => (n.startsWith(`${own}.`) ? (n.endsWith(".css") ? 1 : 0) : n === "moonlit.css" ? 4 : n.endsWith(".css") ? 3 : 2);
  const list = [...files].map(([name, code]) => ({ name, code })).sort((a, b) => rank(a.name) - rank(b.name));
  const needs = [...packages].sort();
  if (needs.join() !== [...part.deps].sort().join())
    throw new Error(`${part.id}: site/parts says it needs [${[...part.deps].sort().join(", ")}], its files import [${needs.join(", ")}]`);
  return { files: list, packages: needs };
}

async function resolve(name: string) {
  if (/\.(css|tsx?)$/.test(name)) return name;
  return read(`${name}.tsx`).then(() => `${name}.tsx`, () => `${name}.ts`);
}

const shell = (part: Part) => ({
  name: part.id,
  type: "registry:component" as const,
  title: part.name,
  description: `${part.purpose} ${part.behaviour}`,
  ...(part.setup && { docs: `${part.setup.say}:\n\n${part.setup.code}` }),
});
const place = (file: PartFile) => ({
  path: `${FOLDER}/${file.name}`,
  type: file.name.endsWith(".css") ? ("registry:file" as const) : ("registry:component" as const),
  target: `@components/moonlit/${file.name}`,
});

/** One part, as the shadcn CLI installs it. */
export async function registryItem(part: Part) {
  const { files, packages } = await filesOf(part);
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...shell(part),
    dependencies: packages,
    files: files.map((f) => ({ ...place(f), content: f.code })),
  };
}

/** The whole registry, for browsing and searching. Its files carry no content, as the shadcn directory asks. */
export async function registryIndex() {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: LIBRARY_NAME.toLowerCase().replace(/\W+/g, "-"),
    homepage: SITE_URL,
    description: TAGLINE,
    items: await Promise.all(
      parts.map(async (part) => {
        const { files, packages } = await filesOf(part);
        return { ...shell(part), dependencies: packages, files: files.map(place) };
      }),
    ),
  };
}
