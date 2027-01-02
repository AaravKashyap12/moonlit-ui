// Checks that the parts stand on their own: node tools/check-parts.mjs
// Every class, slot, keyframe and token a part uses must be defined in its own folder, and nothing in that
// folder may carry a name that could belong to someone else's project.
import fs from "node:fs";

const DIR = "registry/moonlit/";
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, "url()");
const files = Object.fromEntries(fs.readdirSync(DIR).map((f) => [f, fs.readFileSync(DIR + f, "utf8")]));
const css = Object.entries(files).filter(([f]) => f.endsWith(".css")).map(([f, t]) => [f, bare(t)]);
const code = Object.entries(files).filter(([f]) => !f.endsWith(".css")).map(([f, t]) => [f, t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")]);
const problems = [];
for (const [f, t] of Object.entries(files)) if (/Adapted from/.test(t) && !/Permission is hereby granted/.test(t)) problems.push(`${f}: adapted from someone else's work, but their licence is not in it`);
const all = (list, re) => new Map(list.flatMap(([f, t]) => [...t.matchAll(re)].map((m) => [m[1], f])));

const classes = all(css, /\.([a-zA-Z][\w-]*)/g);
const frames = all(css, /@keyframes\s+([\w-]+)/g);
const used = all(Object.entries(files).filter(([f]) => !f.endsWith(".css")), /(moon-[a-z0-9-]+)/g);
const usedInCss = new Set(css.flatMap(([, t]) => [...t.matchAll(/animation(?:-name)?:([^;}]*)/g)].flatMap((m) => m[1].match(/moon-[\w-]+/g) ?? [])));

for (const [name, f] of [...classes, ...frames]) {
  if (["dark", "light", "block"].includes(name)) continue;
  if (!name.startsWith("moon-")) problems.push(`${f}: "${name}" has no moon- prefix`);
  else if (!used.has(name) && ![...used.keys()].some((u) => u.endsWith("-") && name.startsWith(u)) && !usedInCss.has(name)) problems.push(`${f}: nothing uses "${name}"`);
}
for (const [f, t] of css) for (const m of t.matchAll(/\[data-slot[~|^$*]?="?(?!moon-)([\w-]+)/g)) problems.push(`${f}: slot "${m[1]}" has no moon- prefix`);
for (const [f, t] of code) {
  for (const m of t.matchAll(/data-slot["'\]]*\s*[=:]\s*["'`]?(?!moon-)(?!["'`])([a-z][\w-]*)/g)) problems.push(`${f}: slot "${m[1]}" has no moon- prefix`);
  for (const m of t.matchAll(/(?:querySelector(?:All)?|closest|matches)(?:<[^>]*>)?\(\s*["'`]([^"'`]*)/g))
    for (const c of m[1].matchAll(/\.([a-z][\w-]*)/g)) if (!classes.has(c[1])) problems.push(`${f}: looks for ".${c[1]}", which no stylesheet has`);
  for (const m of t.matchAll(/["'`\s]((?:moon-)[\w-]+)(?=["'`\s])/g))
    if (!classes.has(m[1]) && !new RegExp(`data-slot[^\\n]*${m[1]}\\b|slot = "${m[1]}|group/${m[1]}`).test(t) && !/^moon-reink|^moon-theme/.test(m[1])) problems.push(`${f}: class "${m[1]}" is not in any stylesheet`);
}
// builders turn :dir(rtl) into a list of languages, so a page that only says dir="rtl" would get nothing
for (const [f, t] of css) if (/:dir\(/.test(t)) problems.push(`${f}: write :is([dir="rtl"], [dir="rtl"] *) for :dir(rtl)`);
const loaded = fs.readFileSync("site/sheets.css", "utf8");
for (const [f] of css) if (!loaded.includes(`/${f}"`)) problems.push(`${f}: not in site/sheets.css, so the site would show it bare`);
// tokens: defined here, given by every shadcn theme, or set by the part itself or by Base UI
const THEME = new Set("background foreground card card-foreground popover popover-foreground primary primary-foreground secondary secondary-foreground muted muted-foreground accent accent-foreground destructive border input ring".split(" ").map((n) => `--${n}`));
const BASE = /^--(accordion-panel-height|active-tab-\w+|anchor-(width|height)|available-(width|height)|positioner-\w+|popup-\w+|transform-origin|toast-[\w-]+|drawer-[\w-]+|tw-[\w-]+)$/;
const text = [...css, ...code].map(([, t]) => t).join("\n");
const defined = new Set([...text.matchAll(/(--[\w-]+)["']?(?: as \w+)?\]?\s*:/g), ...text.matchAll(/setProperty\(\s*["'`](--[\w-]+)/g), ...text.matchAll(/@property\s+(--[\w-]+)/g)].map((m) => m[1]));
for (const [f, t] of [...css, ...code])
  for (const m of t.matchAll(/(?:var\(|\()(--[a-z][\w-]*)(\s*,)?/g)) {
    const n = m[1];
    if (THEME.has(n) || BASE.test(n) || defined.has(n) || m[2]) continue;
    problems.push(`${f}: ${n} is not defined`);
  }
// and the other way round: what is set is read, by a part or by whoever its page or its own comments tell about it
const told = [...fs.readdirSync("site/parts").map((f) => fs.readFileSync(`site/parts/${f}`, "utf8")), ...Object.values(files).flatMap((t) => t.match(/\/\*\*[\s\S]*?\*\//g) ?? [])].join("\n");
const tally = (re) => { const n = new Map(); for (const [, a, b, c] of text.matchAll(re)) n.set(a ?? b ?? c, (n.get(a ?? b ?? c) ?? 0) + 1); return n; };
const said = tally(/(--[\w-]+)/g), set = tally(/(--[\w-]+)["']?(?: as \w+)?\]?\s*:|setProperty\(\s*["'`](--[\w-]+)|@property\s+(--[\w-]+)/g);
const readAs = [...text.matchAll(/`(--[\w-]+-)\$\{/g)].map((m) => m[1]);
// moonlit.css comes with every part, and a new one may take the place of an old one: what the Stamp from before read stays in it
const KEPT = new Set(["--moon-font-stamp", "--moon-ink-blend"]);
for (const [n, times] of set)
  if (said.get(n) === times && !KEPT.has(n) && !BASE.test(n) && !n.startsWith("--number-flow-") && !told.includes(n) && !readAs.some((r) => n.startsWith(r))) problems.push(`${[...css, ...code].find(([, t]) => t.includes(n))[0]}: sets ${n}, and nothing reads it`);
// whatever is live wears one colour, and it is the reader's. Ours is written in moonlit.css, after var(--moon-live, for those who
// have an older one, and in pictures: people's clothes, a parcel, a train, bank notes, a face, somebody's own colour
const PICTURE = new Set("crowd.tsx packing.tsx trip-view.tsx money-field.css reaction-bar.tsx split-field.tsx chat-app.tsx inbox.tsx onboarding.tsx team-members.tsx".split(" "));
for (const [f, t] of [...css, ...code]) {
  if (f === "moonlit.css") continue;
  if (/\(--moon-live(-foreground|-deep)?\)/.test(t)) problems.push(`${f}: --moon-live needs something to fall back on, for an older moonlit.css doesn't know it: var(--moon-live, var(--moon-brand))`);
  if (!PICTURE.has(f) && /#2f5bff|#7f9bff|\b47 91 255\b|\b127 155 255\b/i.test(t.replace(/var\(--moon-live(-deep)?, #\w+\)/g, ""))) problems.push(`${f}: our blue is written in, so it stays blue in everybody's theme. What is in use is var(--moon-live, var(--moon-brand))`);
}
// what people are told about a part has to hold where they install it: a variable something reads, and no class that only this site has
const globals = fs.readFileSync("app/globals.css", "utf8");
const ours = [...globals.matchAll(/@utility ([\w-]+)|^  \.([a-z][\w-]*) \{/gm)].map((m) => m[1] ?? m[2]);
const themed = [...globals.matchAll(/^  --(color|font|text)-([a-z-]+?)(?:--[\w-]+)?:/gm)].filter(([, kind, n]) => !(kind === "color" ? THEME.has(`--${n}`) : /^(sans|mono|xs|sm|base|lg)$/.test(n))).map((m) => m[2]);
const onlyHere = new RegExp(`(?:^|[\\s:])(?:${ours.join("|")}|(?:bg|text|border|font|fill|stroke)-(?:${themed.join("|")}))(?=$|[\\s/])`);
for (const f of fs.readdirSync("site/parts")) {
  const t = fs.readFileSync(`site/parts/${f}`, "utf8");
  for (const [n] of t.matchAll(/--[a-z][\w-]+/g)) if (!THEME.has(n) && !BASE.test(n) && n !== "--radius" && !text.includes(n)) problems.push(`site/parts/${f}: tells people of ${n}, which no part reads`);
  for (const [, c] of t.slice(t.indexOf("usage: {")).matchAll(/className=\{?["'`]([^"'`]*)/g)) if (onlyHere.test(c)) problems.push(`site/parts/${f}: its example has "${onlyHere.exec(c)[0].trim()}", which only this site has`);
}
// a page in the browser may know every part's name, but only its own part's documentation (site/light.ts)
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
for (const f of [...walk("site"), ...walk("app")]) {
  if (!/\.tsx?$/.test(f)) continue;
  const t = fs.readFileSync(f, "utf8");
  if (/^\s*["']use client["']/.test(t) && /^import (?!type)[^;]*from "@\/site\/parts";/m.test(t)) problems.push(`${f}: brings the documentation of every part into the browser. Use site/light`);
}
// a group and a part share the addresses under /components, so none may be called the same (site/seo.tsx has each group's words)
const index = fs.readFileSync("site/parts/index.ts", "utf8"), seo = fs.readFileSync("site/seo.tsx", "utf8");
for (const [, g] of index.matchAll(/\{ id: "([\w-]+)", title: "/g)) {
  if (fs.existsSync(`site/parts/${g}.ts`)) problems.push(`"${g}" is a group and a part: one of them needs another name`);
  if (!new RegExp(`^  "?${g}"?: \\{ title: "`, "m").test(seo)) problems.push(`site/seo.tsx: the group "${g}" has no title and sentence`);
}
const called = fs.readFileSync("site/called.ts", "utf8");
for (const [, f] of index.matchAll(/^import \{ part as p_\w+ \} from "\.\/([\w-]+)";/gm)) if (!new RegExp(`^  "?${f}"?: \\{ called: `, "m").test(called)) problems.push(`site/called.ts: what do people call "${f}"?`);
const goes = Object.fromEntries([...fs.readFileSync("site/goes.ts", "utf8").matchAll(/^  "?([\w-]+)"?: \["([\w-]+)", "([\w-]+)", "([\w-]+)"\],$/gm)].map(([, f, ...g]) => [f, g]));
const every = [...index.matchAll(/^import \{ part as p_\w+ \} from "\.\/([\w-]+)";/gm)].map((m) => m[1]);
for (const f of every) if (!goes[f] || new Set([f, ...goes[f]]).size < 4 || goes[f].some((g) => !every.includes(g))) problems.push(`site/goes.ts: name three other parts that go well with "${f}"`);
// Firefox loses the lines of a repeating gradient, or floods it, as soon as one of its colours is oklch(), color-mix() or the
// like, and a theme's may be. What is in rgb() is safe, whatever it is made from; so is one that is told to mix in srgb
const loses = (t) => [...t.matchAll(/repeating-(?:linear|radial|conic)-gradient\(((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*)\)/g)].filter(([, said]) => !/^[\s_]*in[\s_]srgb(?=[\s_,])/.test(said) && /var\(|color(?:-mix)?\(|l(?:ab|ch)\(/.test(said.replace(/\b(?:rgba?|hsla?|calc)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, ""))).length;
// the marks of an interface nobody looked at twice: none in a part, its example, its page's words or the site
for (const f of [...walk("registry"), ...walk("site"), ...walk("app")]) {
  if (!/\.(tsx?|css)$/.test(f)) continue;
  const t = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const say = (what) => problems.push(`${f}: ${what}`);
  for (const [, names] of t.matchAll(/import \{([^}]*)\} from "lucide-react"/g)) for (const n of names.match(/\b(Sparkles?|Wand\w*|Brain\w*|Bot\w*|Zap|Rocket)\b/g) ?? []) say(`the icon ${n} says "AI", not what the button does`);
  if (/[^[\]\u2010-\u2015]\u2014[^\u2010-\u2015\]]/.test(t)) say("an em dash: use a comma, a colon or two sentences");
  if (/[\u2728\u{1F680}\u{1F916}\u{1FA84}]/u.test(t) && !/emoji/.test(f)) say("an emoji where an icon or a word should be");
  if (/\btransition-all\b|transition:\s*all\b/.test(t)) say("names no property to its transition");
  if (loses(t)) say("a repeating gradient that Firefox draws without its lines: begin it with in srgb, as in repeating-linear-gradient(in srgb -45deg, …)");
  for (const [w] of t.matchAll(/\b(?:seamless(?:ly)?|effortless(?:ly)?|supercharged?|cutting-edge|next-gen|Oops)\b/gi)) if (!/search-words|password|emoji/.test(f)) say(`"${w}" says nothing`);
}
// two parts may not call two things the same: whoever installs both would get the one that comes last
const brings = (tsx, seen = new Set()) => {
  if (!files[tsx] || seen.has(tsx)) return seen;
  seen.add(tsx);
  for (const m of files[tsx].matchAll(/(?:from|import)\s*["']\.\/([\w-]+(?:\.css)?)["']/g)) for (const f of m[1].endsWith(".css") ? [m[1]] : [`${m[1]}.tsx`, `${m[1]}.ts`]) if (files[f]) f.endsWith(".css") ? seen.add(f) : brings(f, seen);
  return seen;
};
const together = Object.keys(files).filter((f) => f.endsWith(".tsx")).map((f) => brings(f));
const where = new Map();
for (const [f, t] of css) for (const m of t.matchAll(/(?:^|[{};,\n])\s*\.(moon-[\w-]+)(?=\s*(?:[,{:[]|$))/gm)) where.set(m[1], (where.get(m[1]) ?? new Set()).add(f));
for (const [name, at] of where) {
  const [a, ...rest] = at;
  for (const b of rest) if (!together.some((t) => t.has(a) && t.has(b))) problems.push(`"${name}" is defined in ${a} and in ${b}, which have nothing to do with each other`);
}
const list = [...new Set(problems)].sort();
console.log(list.length ? list.join("\n") : `${Object.keys(files).length} files stand on their own`);
process.exitCode = list.length ? 1 : 0;
