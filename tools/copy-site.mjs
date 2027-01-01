// Makes a plain copy of the whole site, files only, for any host that serves files: if the usual host stops, this goes up.
// Build the site and start it on 4342 first. node tools/copy-site.mjs [folder], then: npx wrangler deploy
import fs from "node:fs";
import path from "node:path";
const OUT = process.argv[2] ?? ".copy", HERE = "http://localhost:4342", THERE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://moonlit-ui.me";
fs.rmSync(OUT, { recursive: true, force: true });
const put = (at, data) => { const f = path.join(OUT, at); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const text = async (at, status = 200) => { const r = await fetch(HERE + at); if (r.status !== status) throw new Error(`${at} answers ${r.status}`); return (await r.text()).replaceAll(HERE, THERE); };

const map = await text("/sitemap.xml"), pages = [...map.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
const list = JSON.parse(await text("/r/registry.json")).items.map((i) => i.name);
const moon = fs.readdirSync(".next/server/app/moon").flatMap((v) => fs.readdirSync(`.next/server/app/moon/${v}`).filter((f) => f.endsWith(".css.body")).map((f) => `/moon/${v}/${f.slice(0, -5)}`));
const seen = fs.readdirSync(".next/server/app/preview", { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => `/preview/${f.slice(0, -5)}`);
const jobs = [
  ...[...pages, ...seen].map((p) => [p, `${p === "/" ? "/index" : p}.html`]),
  ...list.flatMap((id) => [[`/components/${id}.md`], [`/r/${id}.json`], [`/prompt/${id}`]]),
  ...["/r/registry.json", "/agents.md", "/llms.txt", "/llms-full.txt", "/robots.txt", "/sitemap.xml", ...moon].map((p) => [p]),
];
const all = jobs.length;
await Promise.all(Array.from({ length: 12 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) put(j[1] ?? j[0], await text(j[0])); }));
put("/404.html", await text("/nothing-is-here", 404));
// pictures and icons, as they are
for (const f of ["favicon.ico", "apple-icon.png", "icon1.png", "icon2.svg", "opengraph-image.jpg"]) put(`/${f}`, fs.readFileSync(`.next/server/app/${f}.body`));
fs.cpSync("public", OUT, { recursive: true });
fs.cpSync(".next/static", `${OUT}/_next/static`, { recursive: true });
// the home page before this one, as in next.config.ts
put("/_redirects", "/winter / 308\n");
put("/_headers", `/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/moon/*
  Cache-Control: public, max-age=31536000, immutable
/r/*
  X-Robots-Tag: noindex
/preview/*
  X-Robots-Tag: noindex
/prompt/*
  Content-Type: application/json
  X-Robots-Tag: noindex
/components/*.md
  Content-Type: text/markdown; charset=utf-8
https://:name.:account.workers.dev/*
  X-Robots-Tag: noindex
`);
console.log(all, "pages and texts,", fs.readdirSync(OUT, { recursive: true }).length, "files in", OUT);
