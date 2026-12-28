"use client";

import { useEffect, useRef, useState } from "react";
import { Folder, LoosePaper, type FolderPaper } from "@/registry/moonlit/folder";
import type { Demo } from "./types";
import { part } from "@/site/parts/folder";

/*
 * Job 1187: Northfield Studio prints Ferrow's winter catalogue. Every paper is
 * drawn here, in one ink, and set in `em`, so a sheet keeps its layout in the
 * folder, in the hand and at a third of the size on a shelf.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
}

/* ---------- the cover drawing: one bare tree, low sun ---------- */

const TREE = (() => {
  const rnd = seeded(77);
  let limbs = "";
  let knots = "";
  const twigs: string[] = ["", "", ""];
  /** One tapering stroke, drawn as an outline so it thins the way a branch does. `a` is its angle from upright. */
  const limb = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
    // every shoot bends a little back towards the light as it grows
    const end = a * 0.84 + (rnd() - 0.5) * 0.34;
    const mx = x + Math.sin(a) * len * 0.52;
    const my = y - Math.cos(a) * len * 0.52;
    const ex = mx + Math.sin(end) * len * 0.5;
    const ey = my - Math.cos(end) * len * 0.5;
    const w1 = w * 0.7;
    if (w > 0.95) {
      const [px, py, qx, qy] = [Math.cos(a), Math.sin(a), Math.cos(end), Math.sin(end)];
      const wm = (w + w1) / 2;
      limbs += `M${r1(x - (px * w) / 2)} ${r1(y - (py * w) / 2)}Q${r1(mx - (px * wm) / 2)} ${r1(my - (py * wm) / 2)} ${r1(ex - (qx * w1) / 2)} ${r1(ey - (qy * w1) / 2)}L${r1(ex + (qx * w1) / 2)} ${r1(ey + (qy * w1) / 2)}Q${r1(mx + (px * wm) / 2)} ${r1(my + (py * wm) / 2)} ${r1(x + (px * w) / 2)} ${r1(y + (py * w) / 2)}Z`;
      knots += `M${r1(ex - w1 / 2)} ${r1(ey)}a${r1(w1 / 2)} ${r1(w1 / 2)} 0 1 0 ${r1(w1)} 0a${r1(w1 / 2)} ${r1(w1 / 2)} 0 1 0 ${r1(-w1)} 0Z`;
    } else twigs[w > 0.6 ? 0 : w > 0.36 ? 1 : 2] += `M${r1(x)} ${r1(y)}Q${r1(mx)} ${r1(my)} ${r1(ex)} ${r1(ey)}`;
    if (depth <= 0 || ey < 7) return;
    limb(ex, ey, end + (rnd() - 0.5) * 0.4, len * (0.78 + rnd() * 0.1), w1, depth - 1);
    const side = rnd() > 0.5 ? 1 : -1;
    limb(ex, ey, end + side * (0.46 + rnd() * 0.4), len * (0.6 + rnd() * 0.22), w1 * 0.74, depth - 1);
    if (depth > 1 && rnd() > 0.38) {
      const t = 0.4 + rnd() * 0.35;
      limb(x + (ex - x) * t, y + (ey - y) * t, end - side * (0.62 + rnd() * 0.5), len * (0.46 + rnd() * 0.2), w1 * 0.52, depth - 2);
    }
  };
  // the trunk swells into the ground, then parts into three
  knots += "M154.5 173a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0 -13.2 0Z";
  const trunk = "M148 223C154 219 157 206 157.4 190C157.6 182 156.6 176 155 169L167 166C167.6 176 167.4 186 168 196C168.8 210 172 219 179 223C168 221.4 158 221.4 148 223Z";
  limb(161, 172, -0.1, 34, 8, 7);
  limb(159, 176, -0.86, 40, 6, 6);
  limb(164, 175, 0.78, 42, 6.4, 6);
  // the field is ruled in broken lines, and the same lines thicken where the tree's shadow lies over them
  let field = "";
  let shadow = "";
  for (let i = 0; i < 17; i++) {
    const y = 214.5 + i * 1.6 + i * i * 0.075;
    const t = (y - 221) / 34;
    const from = 160 - t * 118;
    const to = 171 - t * 84;
    let x = 5 + rnd() * 34;
    while (x < 356) {
      const l = 14 + rnd() * 86;
      if (rnd() > 0.24) field += `M${r1(x)} ${r1(y + (rnd() - 0.5) * 0.7)}q${r1(l / 2)} ${r1((rnd() - 0.5) * 1.4)} ${r1(Math.min(l, 369 - x))} 0`;
      x += l + 6 + rnd() * 30;
    }
    if (t > 0) shadow += `M${r1(from + rnd() * 6)} ${r1(y)}L${r1(to - rnd() * 5)} ${r1(y + 0.2)}`;
    if (t > 0) shadow += `M${r1(from + 5 + rnd() * 9)} ${r1(y + 1 + i * 0.07)}L${r1(to - 4 - rnd() * 9)} ${r1(y + 1.2 + i * 0.07)}`;
  }
  return { limbs: trunk + limbs, knots, twigs, field, shadow };
})();

function CoverDrawing() {
  return (
    <svg viewBox="0 0 376 256" className="block size-full" role="img" aria-label="A bare tree in a snowed field, drawn in ink, with a low pale sun behind its branches">
      <circle cx="284" cy="150" r="27" fill="currentColor" opacity="0.13" />
      <path d={TREE.field} stroke="currentColor" strokeWidth="0.55" fill="none" opacity="0.42" strokeLinecap="round" />
      <path d={TREE.shadow} stroke="currentColor" strokeWidth="0.8" fill="none" opacity="0.75" strokeLinecap="round" />
      <path d={TREE.limbs} fill="currentColor" />
      <path d={TREE.knots} fill="currentColor" />
      <g stroke="currentColor" fill="none" strokeLinecap="round">
        <path d={TREE.twigs[0]} strokeWidth="0.85" />
        <path d={TREE.twigs[1]} strokeWidth="0.55" />
        <path d={TREE.twigs[2]} strokeWidth="0.38" opacity="0.9" />
      </g>
    </svg>
  );
}

/* ---------- the rest of the job ---------- */

/** 48 pages as 24 spreads. Each letter is a small layout. */
const SPREADS = "CTPGIPTGPIGTPPGITGPIPGTC";
function Spread({ kind, page }: { kind: string; page: number }) {
  const bar = (x: number, y: number, w: number, h = 0.9, o = 0.5) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill="currentColor" opacity={o} />;
  const lines = (x: number, y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => bar(x, y + i * 2.1, i === n - 1 ? w * 0.6 : w));
  const pic = (x: number, y: number, w: number, h: number, o = 0.2) => <rect x={x} y={y} width={w} height={h} fill="currentColor" opacity={o} />;
  return (
    <svg viewBox="-0.5 0 38 31" className="block w-full">
      <rect x="0.25" y="0.25" width="36.5" height="24.5" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.55" />
      <path d="M18.5 0.5V24.5" stroke="currentColor" strokeWidth="0.4" opacity="0.4" />
      {kind === "C" && pic(18.5, 0.5, 18, 24, 0.82)}
      {kind === "T" && [lines(3, 4, 12, 7), bar(21.5, 4, 9, 2.4, 0.8), lines(21.5, 9, 12, 5)]}
      {kind === "P" && [<g key="p">{pic(0.5, 0.5, 18, 24, 0.24)}</g>, lines(21.5, 15, 11, 3)]}
      {kind === "G" && [0, 1, 2, 3].map((i) => <g key={i}>{pic(3 + (i % 2) * 6.6, 3.5 + Math.floor(i / 2) * 9.4, 5.6, 8, 0.2 + i * 0.07)}</g>)}
      {kind === "G" && lines(21.5, 3.5, 12, 4)}
      {kind === "I" && <g>{pic(0.5, 0.5, 36, 24, 0.34)}</g>}
      <text x="0.2" y="30.4" fontSize="4" fill="currentColor" opacity="0.7">{page}</text>
      <text x="36.8" y="30.4" fontSize="4" textAnchor="end" fill="currentColor" opacity="0.7">{page + 1}</text>
    </svg>
  );
}
function PagePlan() {
  return (
    <span className="grid grid-cols-6 gap-x-[1.3em] gap-y-[0.7em] px-[1.1em] pt-[0.7em]">
      {[...SPREADS].map((k, i) => (
        <Spread key={i} kind={k} page={i * 2 + 1} />
      ))}
      <span className="col-span-6 text-[0.92em] leading-[1.45] opacity-70">Prices go on the wrapper, never beside a plate.</span>
    </span>
  );
}

function Brief() {
  return (
    <span className="grid h-full grid-cols-[1.25fr_1fr] gap-[2em] px-[1.1em] pt-[1.1em]">
      <span className="font-(family-name:--moon-font-editorial) [font-variation-settings:'opsz'_36] text-[2.5em] leading-[1.04] tracking-[-0.018em] text-balance italic">Things made slowly, for the months when it gets dark early.</span>
      <span className="flex flex-col gap-[0.85em] pt-[0.4em] text-[0.96em] leading-[1.5]">
        <span>Ferrow sells forty objects a year. The catalogue shows each one at rest, in daylight, on its own page.</span>
        <span>One ink. One weight of paper. No page should look as if it is selling.</span>
        <span>If a page can lose something and still make sense, it should.</span>
      </span>
    </span>
  );
}

const TINTS = [100, 70, 45, 25, 10];
function InkTest() {
  return (
    <span className="block px-[1.1em] pt-[1em]">
      <span className="grid grid-cols-5 gap-[0.7em]">
        {TINTS.map((t) => (
          <span key={t} className="block">
            <span className="block h-[10.6em] bg-current" style={{ opacity: t / 100 }} />
            <span className="mt-[0.5em] block text-[0.92em] tabular-nums">{t}%</span>
          </span>
        ))}
      </span>
      <span className="mt-[1.1em] flex justify-between gap-[2em] text-[0.96em] leading-[1.5]">
        <span>Stone grey on Munken Pure 120 gsm, after 24 hours.</span>
        <span className="text-right opacity-70">Hold 45% for the plates; 25% closes up.</span>
      </span>
    </span>
  );
}

const LINES = [
  ["Litho print, 400 copies", "3,200.00"],
  ["Plate 14, retouch and colour", "640.00"],
  ["Press proofs, run 12", "960.00"],
];
function Invoice() {
  return (
    <span className="flex h-full flex-col px-[1.1em] pt-[1em] pb-[1.4em]">
      <span className="flex justify-between text-[0.96em] leading-[1.5]">
        <span>
          Northfield Studio
          <br />
          <span className="opacity-70">to Ferrow Ltd.</span>
        </span>
        <span className="text-right">
          Issued 30 Nov 2026
          <br />
          <span className="opacity-70">Due 14 Dec 2026</span>
        </span>
      </span>
      <span className="mt-[1.6em] block border-t-[0.07em] border-current/22">
        {LINES.map(([item, amount]) => (
          <span key={item} className="flex justify-between border-b-[0.07em] border-current/12 py-[0.6em] leading-[1.35]">
            <span>{item}</span>
            <span className="tabular-nums">{amount}</span>
          </span>
        ))}
      </span>
      <span className="mt-auto flex items-baseline justify-between">
        <span className="opacity-70">Total due</span>
        <span className="[font-variation-settings:'opsz'_28] text-[2.1em] leading-none font-medium tracking-[-0.02em] tabular-nums">£4,800.00</span>
      </span>
    </span>
  );
}

function Delivery() {
  return (
    <span className="flex h-full flex-col justify-between px-[1.1em] pt-[1.1em] pb-[1.4em]">
      <span className="block [font-variation-settings:'opsz'_28] text-[2.1em] leading-[1.12] font-medium tracking-[-0.022em]">
        400 copies
        <br />8 cartons
      </span>
      <span className="grid grid-cols-3 gap-[1em] border-t-[0.07em] border-current/22 pt-[0.8em] text-[0.96em] leading-[1.5]">
        <span>
          <span className="opacity-70">To</span>
          <br />
          Ferrow Ltd.
        </span>
        <span>
          <span className="opacity-70">Leaves</span>
          <br />
          11 Dec 2026
        </span>
        <span>
          <span className="opacity-70">Received by</span>
          <svg viewBox="0 0 90 22" className="block w-[7.5em]" aria-hidden>
            <path d="M3 16C8 4 13 2 12 9S7 20 13 15 20 8 22 12s2 5 6 1 5-4 7 0 5 3 9-2 6-2 5 1 3 4 8 0 9-4 17-5" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
          </svg>
        </span>
      </span>
    </span>
  );
}

const WEEKS = [
  ["Proofs", 0, 22],
  ["Plates", 16, 20],
  ["Press", 38, 26],
  ["Fold, stitch", 60, 24],
  ["Deliver", 84, 10],
] as const;
function Schedule() {
  return (
    <span className="relative block h-full px-[1.1em] pt-[1.1em]">
      <span className="grid grid-cols-4 text-[0.92em] tabular-nums opacity-70">
        {["16 Nov", "23 Nov", "30 Nov", "7 Dec"].map((d) => (
          <span key={d} className="border-l-[0.07em] border-current/50 pl-[0.4em]">{d}</span>
        ))}
      </span>
      <span className="mt-[1.1em] flex flex-col gap-[0.95em]">
        {WEEKS.map(([label, from, w], i) => (
          <span key={label} className="relative block h-[2em]">
            <span className="absolute inset-y-0 bg-current" style={{ left: `${from}%`, width: `${w}%`, opacity: 0.16 + i * 0.16 }} />
            <span className="absolute top-[0.35em] leading-[1.3]" style={from > 50 ? { right: `${100 - from + 2}%` } : { left: `${from + w + 2}%` }}>{label}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

const PAPERS: Record<string, FolderPaper> = {
  drawing: { id: "drawing", name: "Cover drawing", detail: "Plate 1", face: <CoverDrawing /> },
  plan: { id: "plan", name: "Page plan", detail: "48 pages", face: <PagePlan /> },
  brief: { id: "brief", name: "Brief", detail: "3 Nov 2026", face: <Brief /> },
  ink: { id: "ink", name: "Ink test", detail: "Run 12", face: <InkTest /> },
  schedule: { id: "schedule", name: "Press schedule", detail: "Week 48", face: <Schedule /> },
  invoice: { id: "invoice", name: "INV-2041", detail: "£4,800.00", face: <Invoice /> },
  delivery: { id: "delivery", name: "Delivery note", detail: "11 Dec 2026", face: <Delivery /> },
};
const pick = (...ids: string[]) => ids.map((id) => PAPERS[id]);
/** The same drawings standing in for another job's papers. */
const copies = (job: string, ...ids: string[]) => pick(...ids).map((p) => ({ ...p, id: `${job}-${p.id}` }));

/** One job, open to be gone through, with two papers still to file. */
function Job() {
  const [loose, setLoose] = useState(() => pick("invoice", "delivery"));
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-7">
      <Folder name="Winter catalogue" note="Ferrow Ltd., Nov 2026 to Jan 2027" tab="Job 1187" defaultPapers={pick("drawing", "plan", "brief", "ink", "schedule")} />
      <div className="flex min-h-[126px] w-full max-w-[400px] items-start justify-center gap-5">
        {loose.map((p) => (
          <LoosePaper key={p.id} paper={p} to="Winter catalogue" className="w-[42%] max-w-[168px]" onFiled={() => setLoose((l) => l.filter((q) => q.id !== p.id))} />
        ))}
        {!loose.length && <p className="self-center text-[13px]/[18px] text-muted-foreground">All filed.</p>}
      </div>
    </div>
  );
}

/** A shelf: the same folder, small, three times. */
function Shelf() {
  const [loose, setLoose] = useState(() => pick("invoice", "delivery"));
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-10 pt-2">
      <div className="grid grid-cols-2 justify-items-center gap-x-5 gap-y-8 sm:grid-cols-4">
        <Folder size="sm" name="Winter catalogue" tab="1187" defaultPapers={pick("drawing", "plan", "brief", "ink")} />
        <Folder size="sm" name="Shop windows" tab="1192" tabAt="middle" stock="chalk" defaultPapers={copies("w", "schedule", "brief")} />
        <Folder size="sm" name="Seed packets" tab="1175" tabAt="right" stock="ink" defaultPapers={copies("s", "ink", "plan", "schedule", "brief", "drawing", "delivery")} />
        <Folder size="sm" name="Price list" tab="1201" />
      </div>
      <div className="flex min-h-[120px] items-start justify-center gap-6">
        {loose.map((p) => (
          <LoosePaper key={p.id} paper={p} className="w-[150px]" onFiled={() => setLoose((l) => l.filter((q) => q.id !== p.id))} />
        ))}
        {!loose.length && <p className="self-center text-[13px]/[18px] text-muted-foreground">All filed.</p>}
      </div>
    </div>
  );
}

/** Files from the desktop, or from the Add button. */
function Files() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center">
      <Folder
        name="Proofs in"
        note="For Northfield Studio to check"
        tab="Job 1187"
        stock="chalk"
        defaultPapers={pick("plan")}
        accept={["application/pdf", "image/*"]}
        acceptLabel="a PDF or an image"
        caption="Drop a PDF or an image on it, or"
      />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "shelf" ? <Shelf /> : state === "files" ? <Files /> : <Job />;
}

/** Tile: a paper falls in, the cover shuts on it and the tab counts it. */
function Tile({ run }: { run: number }) {
  const [papers, setPapers] = useState(() => pick("drawing", "plan", "brief", "ink"));
  const done = useRef(0);
  useEffect(() => {
    if (!run || run === done.current) return;
    done.current = run;
    const next = [PAPERS.invoice, PAPERS.delivery, PAPERS.schedule][(run - 1) % 3];
    setPapers((p) => [{ ...next, id: `${next.id}-${run}` }, ...p].slice(0, 9));
  }, [run]);
  return (
    <div className="w-[190px]">
      <Folder size="sm" className="max-w-none" name="Winter catalogue" tab="1187" papers={papers} caption={null} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
