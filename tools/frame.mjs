// Writes site/frame.css: the styles of the parts that the site itself is built from, for its one stylesheet.
// node tools/frame.mjs, or --check to see that it is up to date.
import fs from "node:fs";
import { frame } from "../site/sheets.ts";
const out = `/* Made by tools/frame.mjs: the parts the site itself is built from, in the order of site/sheets.css. Don't change it by hand. */\n${frame().map((f) => `@import "../${f}";`).join("\n")}\n@import "./demos/demos.css";\n`;
const at = "site/frame.css", was = fs.existsSync(at) ? fs.readFileSync(at, "utf8") : "";
if (process.argv.includes("--check")) { if (was !== out) { console.error("site/frame.css is out of date: node tools/frame.mjs"); process.exit(1); } }
else { fs.writeFileSync(at, out); console.log(frame().length, "stylesheets in the frame"); }
