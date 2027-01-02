import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/*
 * Which styles a page needs. A part brings its own stylesheet wherever it is used normally. This site shows parts
 * before their code has come, and has a page for each of hundreds, so it hands the styles out itself: the frame every
 * page has is in the site's own sheet (site/frame.css), and a part's come with the part (app/moon, lazy-demo.tsx).
 * Only node's own modules here: tools/frame.mjs reads this file too.
 */

const PARTS = "registry/moonlit/";
const file = (at: string) => ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((e) => at + e).find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
const text = new Map<string, string[]>();
/** What a file imports from this project. */
function imports(f: string) {
  const had = text.get(f);
  if (had && process.env.NODE_ENV === "production") return had;
  const found = [...fs.readFileSync(f, "utf8").matchAll(/(?:from|import|import\(|require\()\s*["']([^"']+)["']/g)].flatMap(([, id]) => {
    const at = id.startsWith("@/") ? id.slice(2) : id.startsWith(".") ? path.join(path.dirname(f), id) : null;
    const hit = at && file(at);
    return hit ? [hit] : [];
  });
  text.set(f, found);
  return found;
}
function reach(roots: string[], stop: (f: string) => boolean = () => false) {
  const seen = new Set<string>(), queue = [...roots];
  while (queue.length) {
    const f = queue.pop()!;
    if (seen.has(f) || stop(f)) continue;
    seen.add(f);
    if (/\.tsx?$/.test(f)) queue.push(...imports(f));
  }
  return seen;
}

/** Every part's stylesheet, in the one order they are always in: site/sheets.css has it. */
export const order = () => [...fs.readFileSync("site/sheets.css", "utf8").matchAll(/@import "\.\.\/(registry\/moonlit\/[^"]+)";/g)].map((m) => m[1]);
const inOrder = (files: Set<string>) => order().filter((f) => files.has(f));

/** The example on the Theming page. */
const TRY = "site/try-theme.tsx";
/** An example is not the frame: it brings its own. */
const example = (f: string) => f === TRY || (f.startsWith("site/demos/") && !/\/(lazy-demo|index|types)\.tsx?$/.test(f));
const FRAME = ["app/layout.tsx", "app/not-found.tsx", "app/error.tsx", ...["", "[id]/"].map((d) => `app/components/${d}page.tsx`), ...["agents", "about", "sponsor", "installation", "theming", "preview/[id]", "preview/[id]/[state]"].map((d) => `app/${d}/page.tsx`)];

export const frame = () => inOrder(reach(FRAME, example));
const beside = (files: Set<string>) => {
  const has = new Set(frame());
  return inOrder(files).filter((f) => !has.has(f));
};
/** What these parts' examples need, over the frame. */
export const ofParts = (ids: string[]) => beside(reach(ids.map((id) => `site/demos/${id}.tsx`)));
/** What the example on the Theming page needs, over the frame. */
export const ofTheming = () => beside(reach([TRY]));
/** What a page of its own needs: what it uses itself, and the parts it shows. */
export const ofPage = (page: string, ids: string[] = []) => beside(new Set([...reach([page], example), ...reach(ids.map((id) => `site/demos/${id}.tsx`))]));

/** Changes when any of the styles do, so that a sheet can be kept for ever. */
export const version = () => {
  const h = crypto.createHash("sha1").update(fs.readFileSync("site/sheets.css"));
  for (const f of fs.readdirSync(PARTS).filter((n) => n.endsWith(".css")).sort()) h.update(f).update(fs.readFileSync(PARTS + f));
  return h.digest("hex").slice(0, 10);
};
