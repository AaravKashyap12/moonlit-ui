import fs from "node:fs";
import { transform } from "lightningcss";
import { lightGroups, lightParts } from "@/site/light";
import { HOME_PARTS } from "@/site/moon";
import { ofPage, ofParts, order, version } from "@/site/sheets";

/* The parts' styles, a sheet for each page that shows some. Written once, when the site is built (site/sheets.ts). */
export const dynamic = "force-static";
export const dynamicParams = false;

const files: Record<string, () => string[]> = {
  all: order,
  home: () => ofPage("app/page.tsx", HOME_PARTS),
  // the three first screens to choose from: the home page with the parts each of them adds
  "hero-a": () => ofPage("app/hero/a/page.tsx", [...HOME_PARTS, "clock", "trip", "dial", "switch", "stepper"]),
  "hero-b": () => ofPage("app/hero/b/page.tsx", [...HOME_PARTS, "trip"]),
  "hero-c": () => ofPage("app/hero/c/page.tsx", HOME_PARTS),
  ...Object.fromEntries(lightGroups.map((g) => [`group-${g.id}`, () => ofParts(g.parts.map((p) => p.id))])),
  ...Object.fromEntries(lightParts.map((p) => [p.id, () => ofParts([p.id])])),
};

export const generateStaticParams = () => Object.keys(files).map((name) => ({ version: version(), sheet: `${name}.css` }));

/** The browsers the rest of the site's styles are written for. */
const at = (major: number, minor = 0) => (major << 16) | (minor << 8);
const targets = { chrome: at(111), edge: at(111), firefox: at(111), safari: at(16, 4), ios_saf: at(16, 4) };

export async function GET(_: Request, { params }: { params: Promise<{ sheet: string }> }) {
  const name = (await params).sheet.replace(/\.css$/, "");
  const css = files[name]().map((f) => new TextDecoder().decode(transform({ filename: f, code: fs.readFileSync(f), minify: true, targets }).code)).join("\n");
  return new Response(css, { headers: { "content-type": "text/css; charset=utf-8" } });
}
