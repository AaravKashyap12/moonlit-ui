// Draws the picture that is shown when a part's page is shared: public/link/<id>.jpg, 1200 by 630. The part is its own
// preview, live from the site, three times as sharp. Build and start the site on 4342 first.
// node tools/link-pictures.mjs [id ...]
import fs from "node:fs";
import { chromium } from "@playwright/test";
const want = process.argv.slice(2), OUT = "public/link", mark = fs.readFileSync("app/icon2.svg", "utf8");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=metal"] });
const list = await b.newPage(); await list.goto("http://localhost:4342/components");
const all = await list.evaluate(() => [...document.querySelectorAll("[data-part-link]")].map((e) => ({ id: e.dataset.partLink, name: e.lastElementChild.children[0].textContent.trim(), purpose: e.lastElementChild.children[1].textContent.trim() })));
await list.close();
const jobs = all.filter((p) => !want.length || want.includes(p.id)); let done = 0, bytes = 0;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
await Promise.all([0, 1, 2].map(async (k) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 3, reducedMotion: "no-preference" }), p = await c.newPage();
  await p.goto("http://localhost:4342/components"); await p.waitForTimeout(1200);
  // the part by itself, without the card and the dots it stands on in the catalogue
  await p.addStyleTag({ content: ".dot-ground{visibility:hidden!important} .sticky,.site-nav{visibility:hidden!important} :is(li,div,a,article):has([data-tile]),[data-tile] ~ *,:has([data-tile]) ~ *{border-color:transparent!important;box-shadow:none!important} :is(li,div,a,article):has([data-tile]){background:none!important;outline:0!important} :is(li,div,a,article):has([data-tile])::before,:is(li,div,a,article):has([data-tile])::after{display:none!important} html,body,main,section{background:none!important}" });
  const d = await (await b.newContext({ viewport: { width: 1200, height: 630 } })).newPage(); await d.goto("http://localhost:4342/agents");
  for (let i = k; i < jobs.length; i += 3) {
    const { id, name, purpose } = jobs[i], card = p.locator(`[data-part-link="${id}"]`).first();
    await card.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await p.waitForTimeout(900);
    const shot = await card.locator("[data-tile]").evaluate((e) => (e.parentElement.dataset.shoot = "", 0)).then(() => card.locator("[data-shoot]").screenshot({ type: "png", omitBackground: true }));
    await d.evaluate(async ({ html }) => { document.body.innerHTML = html; await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, { html: `
      <div style="position:fixed;inset:0;display:grid;grid-template-columns:432px 1fr;background:#fff;color:#0c0d10;font-family:var(--font-inter)">
        <div style="display:flex;flex-direction:column;padding:56px 0 52px 60px">
          <div style="display:flex;align-items:center;gap:13px;font:600 24px/1 var(--font-host);letter-spacing:-.035em"><span style="width:44px;height:44px">${mark.replace("<svg", '<svg style="width:44px;height:44px;display:block"')}</span>Moonlit UI</div>
          <div style="margin-top:auto;font:600 ${name.length > 22 ? 50 : 60}px/1.02 var(--font-host);letter-spacing:-.045em;text-wrap:balance">${esc(name)}</div>
          <div style="margin-top:18px;font-size:24px;line-height:33px;letter-spacing:-.012em;color:#5c606b;text-wrap:pretty">${esc(purpose)}</div>
          <div style="margin-top:auto;font-size:20px;color:#5c606b;letter-spacing:-.01em">Free and open source</div>
        </div>
        <div style="margin-left:28px;display:grid;place-items:center;overflow:hidden"><img src="data:image/png;base64,${shot.toString("base64")}" style="width:100%;height:auto"></div>
      </div>` });
    const jpg = await d.screenshot({ type: "jpeg", quality: 82 }); fs.writeFileSync(`${OUT}/${id}.jpg`, jpg); done++; bytes += jpg.length;
  }
}));
await b.close(); console.log(done, "pictures,", Math.round(bytes / 1024 / done), "KB each");
