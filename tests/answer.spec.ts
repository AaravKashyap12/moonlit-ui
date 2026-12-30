import type { Page } from "@playwright/test";
import { readBlocks, wholeWords, type Block, type Run } from "../registry/moonlit/answer-text";
import { readCode, readCodeLines } from "../registry/moonlit/code-words";
import { expect, open, sound, test } from "./look";

const at = (page: Page, state: string) => open(page, `/preview/answer?state=${state}`);
const finished = (page: Page) => expect(page.locator(".moon-answer").first()).toHaveAttribute("data-state", "done", { timeout: 25000 });

/**
 * Follows every eighth letter from the frame it appears, and says how far any of them ever moved. WebKit begins each run
 * of text on a rounded place, so a letter there can shift by up to a pixel when a mark is put round it; not up or down.
 */
const follow = (page: Page, side: number) =>
  page.evaluate(async (side) => {
    const seen = new Map<string, { x: number; y: number; text: string }>();
    const moved: string[] = [];
    const range = document.createRange();
    const answer = document.querySelector(".moon-answer")!;
    const root = answer.querySelector(".moon-witness-prose")!;
    const until = performance.now() + 24000;
    let after = 0;
    while (performance.now() < until && after < 40) {
      const o = root.getBoundingClientRect();
      [...root.children].forEach((block, b) => {
        if (block.matches(".moon-answer-foot, .moon-answer-end, .moon-answer-idle, .moon-answer-sources")) return;
        const cells = block.querySelector("td, th, li") ? [...block.querySelectorAll("td, th, li")] : [block];
        cells.forEach((cell, c) => {
          const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          let n = 0;
          while (walk.nextNode()) {
            const node = walk.currentNode as Text;
            for (let i = 0; i < node.length; i++, n++) {
              if (n % 8 || !node.data[i]!.trim()) continue;
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const r = range.getBoundingClientRect();
              const key = `${b}:${c}:${n}`;
              const at = { x: r.left - o.left, y: r.top - o.top, text: node.data[i]! };
              const was = seen.get(key);
              if (!was) seen.set(key, at);
              else if (Math.abs(was.x - at.x) > side || Math.abs(was.y - at.y) > 0.5 || was.text !== at.text) {
                moved.push(`${key} "${was.text}"→"${at.text}" by ${(at.x - was.x).toFixed(1)}, ${(at.y - was.y).toFixed(1)}`);
                seen.set(key, at);
              }
            }
          }
        });
      });
      if (answer.getAttribute("data-state") !== "writing") after++;
      await new Promise((r) => setTimeout(r, 40));
    }
    return { letters: seen.size, moved: moved.slice(0, 12) };
  }, side);

test("no letter moves once it's on the page, from the first to well after the last", async ({ page, browserName }) => {
  await at(page, "writing");
  const { letters, moved } = await follow(page, browserName === "webkit" ? 1.05 : 0.3);
  expect(letters).toBeGreaterThan(45);
  expect(moved).toEqual([]);
});

test("and none does on a phone, where the lines are short", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await at(page, "inset");
  const { letters, moved } = await follow(page, browserName === "webkit" ? 1.05 : 0.3);
  expect(letters).toBeGreaterThan(45);
  expect(moved).toEqual([]);
});

test("the page isn't pulled along, and the foot stays in sight with the way down", async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 330 });
  await at(page, "writing");
  await expect(page.getByRole("button", { name: "Go to the end" })).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const foot = (await page.locator(".moon-answer-foot").boundingBox())!;
  expect(foot.y + foot.height).toBeLessThanOrEqual(331);
  await finished(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole("button", { name: "Go to the end" }).click();
  await expect(page.getByRole("button", { name: "Go to the end" })).toHaveCount(0, { timeout: 4000 });
});

test("it counts what it found, and a mark shows the proof or its absence", async ({ page }) => {
  await at(page, "writing");
  await finished(page);
  await expect(page.locator(".moon-answer-said")).toHaveText("4 of 5 found in the sources");
  await page.getByRole("button", { name: "Claim 1: its quotation is in the source" }).click();
  await expect(page.locator(".moon-witness-sentence")).toHaveText("£4,800.00 in all. Due 9 December 2026.");
  await expect(page.getByRole("button", { name: "Claim 1:" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Claim 5: not in the source" }).click();
  await expect(page.locator(".moon-witness-missing")).toHaveText(/Not in this source: .?Halden Press will pay the late fee of 8%/);
  await page.getByRole("button", { name: "Claim 5: not in the source" }).click();
  await expect(page.locator("[data-held]")).toHaveCount(0);
});

test("by keyboard, a claim opens in the text itself", async ({ page }) => {
  await at(page, "done");
  const claim = page.getByRole("button", { name: /Nothing has been paid against it/ });
  await claim.focus();
  await page.keyboard.press("Enter");
  await expect(claim).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Claim 2:" })).toHaveAttribute("aria-pressed", "true");
});

test("stopped, it keeps what it had and carries on from there; so does one that broke off", async ({ page }) => {
  await at(page, "failed");
  await page.waitForTimeout(2000);
  // by keyboard, because the button moves down the page as the words come
  await page.getByRole("button", { name: "Stop" }).press("Enter");
  await expect(page.locator(".moon-answer-said")).toHaveText(/Stopped/);
  const kept = (await page.locator(".moon-witness-prose p").first().textContent())!;
  expect(kept.length).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.locator(".moon-answer-said")).toHaveText(/It broke off here/, { timeout: 12000 });
  await expect(page.getByText("The connection dropped.", { exact: false })).toBeVisible();
  // a number that nothing had been written behind isn't left standing
  expect(await page.locator("li").evaluateAll((all) => all.filter((li) => !li.textContent!.trim()).length)).toBe(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await finished(page);
  expect((await page.locator(".moon-witness-prose p").first().textContent())!.startsWith(kept.trim().split(" ").slice(0, -1).join(" "))).toBe(true);
});

sound("answer", ["done", "code", "unsourced", "stopped", "long", "rtl"], async (page, state) => {
  if (state === "done") await page.getByRole("button", { name: "Claim 1:" }).click().then(() => page.waitForTimeout(1200));
});

test("beside a narrow answer the sources are one line that opens, and the foot has the ground it lies on", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 420 });
  await at(page, "inset");
  const list = page.getByRole("button", { name: "3 sources" });
  await finished(page);
  await expect(page.getByRole("button", { name: /INV-2039/ })).toBeHidden();
  await page.evaluate(() => {
    document.querySelector<HTMLElement>("main")!.style.background = "rgb(10, 120, 200)";
    document.documentElement.style.setProperty("--anything", "1");
  });
  await expect(page.locator(".moon-answer-foot[data-below]")).toHaveCSS("background-color", "rgb(10, 120, 200)");
  await list.click();
  await expect(page.getByRole("button", { name: /INV-2039/ })).toBeVisible();
  // at its own end there's nothing behind it to cover
  await page.locator(".moon-answer-end").scrollIntoViewIfNeeded();
  await expect(page.locator(".moon-answer-foot")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

const said = (src: string, blocks: Block[]) => {
  const of = (runs: Run[]) => runs.map((r) => (r.to === r.from ? " " : src.slice(r.from, r.to))).join("");
  return blocks.map((b) => (b.kind === "rule" ? "—" : b.kind === "code" ? src.slice(...b.body) : b.kind === "list" ? b.items.map((i) => of(i.runs)).join("\n") : b.kind === "table" ? [b.head, ...b.rows].map((r) => r.map(of).join("\t")).join("\n") : of(b.runs)));
};
const DOC = "# Title here\n\nA **bold *and* italic** word, `co_de*` and snake_case_name, 2 * 3 * 4, a [link **in** it](https://a.example/x_y) end.\nsecond line\n\n- one\n- two **b**\n  - in\n\n1. first\n2. second\n\n> quoted\n> more\n\n| a | b |\n| :-- | --: |\n| 1 | **2** |\n| x \\| y | 4 |\n\n```ts\nconst a = `b` * 2;\n```\n\nLast __one__.";

test("the marks are read, and none is ever seen", () => {
  expect(said(DOC, readBlocks(DOC, false))).toEqual(["Title here", "A bold and italic word, co_de* and snake_case_name, 2 * 3 * 4, a link in it end. second line", "one\ntwo b\nin", "first\nsecond", "quoted more", "a\tb\n1\t2\nx | y\t4".replace("x | y", "x \\| y").replace("\\|", "|"), "const a = `b` * 2;", "Last one."]);
});

test("at every length, what's on the page is the start of what will be", () => {
  let was: string[] = [];
  for (let n = 0; n <= DOC.length; n++) {
    const src = DOC.slice(0, wholeWords(DOC.slice(0, n)));
    const now = said(src, readBlocks(src, true));
    was.forEach((text, i) => {
      if (i < was.length - 1) expect(now[i], `at ${n}`).toBe(text);
      else expect(now[i]?.startsWith(text.trimEnd()), `at ${n}: "${text}" became "${now[i]}"`).toBe(true);
    });
    expect(now.join("\n").replace(/`b`|co_de\*|2 \* 3 \* 4|2 \*|\* 2/g, ""), `at ${n}`).not.toMatch(/\*\*|__|^#|\]\(|`/m);
    was = now;
  }
});

test("a link can't run a script", () => {
  const src = "[a](javascript:alert) [b](https://b.example)";
  const [p] = readBlocks(src, false);
  expect(p!.kind === "p" && p!.runs.map((r) => r.href)).toEqual([undefined, undefined, "https://b.example"]);
});

test("coloured code is the same code, whatever it's given and however much of it has come", () => {
  const samples: [string, string][] = [
    ["tsx", "export const A = ({ b }: P) => <Row key={`a-${b ? `x${1}` : 'y'}`}>{b < 2 && \"no\"}</Row>; // end"],
    ["python", "def f(x):\n    \"\"\"Two\n    lines\"\"\"\n    return f'{x}' # yes"],
    ["sql", "select 'it''s', $1 -- note\nfrom t;"],
    ["bash", "npm i --save x && echo \"$HOME\" # done"],
    ["css", ".a:hover { --x: 1px; color: #fff }"],
    ["html", "<a href=\"x\">y</a><!-- z"],
    ["json", "{ \"a\": [1, true, \"b\"] }"],
    ["nothing-known", "anything <at> all"],
  ];
  for (const [lang, code] of samples)
    for (let n = 0; n <= code.length; n++) {
      expect(readCode(code.slice(0, n), lang).map((t) => t.text).join(""), `${lang} at ${n}`).toBe(code.slice(0, n));
      expect(readCodeLines(code.slice(0, n), lang).map((l) => l.map((t) => t.text).join("")).join("\n")).toBe(code.slice(0, n));
    }
  const kinds = (code: string, lang: string) => readCode(code, lang).filter((t) => t.kind).map((t) => `${t.kind}:${t.text}`);
  expect(kinds("return <Row a={get(1)} />;", "tsx")).toEqual(["keyword:return", "tag:<Row", "name:get", "number:1", "tag:/>"]);
  expect(kinds("const x: Array<string> = a < b;", "ts")).toEqual(["keyword:const", "type:Array"]);
  expect(kinds("SELECT count(*) FROM t", "sql")).toEqual(["keyword:SELECT", "name:count", "keyword:FROM"]);
});
