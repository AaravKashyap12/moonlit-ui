"use client";

import { useReducedMotion } from "motion/react";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./folder.css";

/*
 * A card folder that holds a project's papers.
 *
 * One object, seen from above under one light, hinged along its foot. The
 * cover, and every sheet behind it, turns on that hinge in real perspective.
 * Shut, the heads of the papers already show over the lip. As a hand comes near
 * the cover leans open and the sheets rise a little, one behind another. Open,
 * the papers stand as a cascade of headings: point at one and everything in
 * front of it tips forward, the way you go through a file. Take one out to read
 * it, slip it back, or carry a loose paper (or a file) over the mouth and let it
 * fall in.
 *
 * Nothing here is a timeline. The cover, the sheets and a paper in the hand are
 * weights on springs in one small simulation (`Spring`, `step`), so anything can
 * be caught, reversed or thrown at any moment. Sheets can't pass through one
 * another or through the cover, so a closing cover pushes the papers up in front
 * of it. The loop stops as soon as everything is at rest, and never runs off
 * screen. All lengths are in `u`, 1/400 of the folder's width.
 */

/* ---------- the drawing ---------- */

const SHEET = { w: 376, h: 282 };
const BACK = 296;
const COVER = 232;
/** Height of the tab: taller, in proportion, on a small folder, so it can still be read. */
const TAB = { lg: 30, sm: 46 };
/** Shut, the folder sits this far up its box; open, it settles down to make room for its papers. */
const LIFT = 42;
const boxOf = (size: FolderSize) => BACK + TAB[size] + LIFT * 2;
/** Camera distance, and the height of the eye above the hinge. */
const CAMERA = 2000;
const EYE = 300;
/** A sheet is drawn in strips from the foot up, so it can bend. */
const STRIPS = { lg: [122, 86, 74], sm: [282] };

const rad = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const n2 = (n: number) => Math.round(n * 100) / 100;

/** How high on screen (u above the hinge) a point `r` up a plane leaning `deg` towards the eye appears. */
const project = (r: number, deg: number) => EYE + ((r * Math.cos(deg * rad) - EYE) * CAMERA) / (CAMERA - r * Math.sin(deg * rad));

/** Cover angles, in degrees. */
const OPEN = 56;
const WIDE = 64;
/** Where the k-th paper you have gone past leans: just behind the cover, each a little less than the last. */
const passed = (k: number, wide = false) => (wide ? 58 : 50) - (wide ? 16 : 20) * (1 - 0.8 ** k);
/** At rest the heads of the first few papers step up behind one another; past that they are only edges. */
const restRise = (i: number) => 10 * (1 - 0.68 ** i) - 2;
/** Open, this many headings can be read at once; behind them the papers are edges until you get there. */
const SHOWN = 7;
/** How high the heading of the k-th paper in the cascade stands, when `total` papers share it. */
const stand = (k: number, total: number) => {
  const gaps = Math.min(total, SHOWN) - 1;
  const gap = gaps > 0 ? Math.min(26, 104 / gaps) : 0;
  return 30 + gap * clamp(k, 0, gaps) + 1.4 * clamp(k - gaps, 0, 4);
};
/** A little human misalignment, the same every time. */
const nudge = (i: number) => ({ x: [0, 2.6, -2.2, 1.4, -3, 2, -1][i % 7], r: [0.12, -0.34, 0.3, -0.16, 0.42, -0.26, 0.2][i % 7] });

function backPath(size: FolderSize, tab: FolderTab) {
  const t = TAB[size];
  const w = size === "lg" ? 146 : 196;
  const run = size === "lg" ? 20 : 26;
  const x0 = tab === "left" ? 0 : tab === "middle" ? (400 - w) / 2 : 400 - w;
  const x1 = x0 + w;
  const b = BACK + t;
  const left = tab === "left" ? `M0 ${b - 4}V8Q0 0 8 0` : `M0 ${b - 4}V${t + 7}Q0 ${t} 7 ${t}H${x0 - run}C${x0 - run * 0.42} ${t} ${x0 - run * 0.5} 0 ${x0 + 4} 0`;
  const right = tab === "right" ? `H392Q400 0 400 8V${b - 4}` : `H${x1 - 4}C${x1 + run * 0.5} 0 ${x1 + run * 0.42} ${t} ${x1 + run} ${t}H393Q400 ${t} 400 ${t + 7}V${b - 4}`;
  return `${left}${right}Q400 ${b} 396 ${b}H4Q0 ${b} 0 ${b - 4}Z`;
}
/** The lip: straight, with a shallow thumb cut in the middle. */
const LIP = "M0 7Q0 0 7 0H138C152 0 152 17 172 17H228C248 17 248 0 262 0H393Q400 0 400 7";
const COVER_PATH = `${LIP}V228Q400 232 396 232H4Q0 232 0 228Z`;
/** The thickness of the board, which shows along the lip and never at the fold. */
const CORE_PATH = `${LIP}V214H0Z`;

/** Short fibres, as in recycled board. Seeded, so the server and the browser draw the same card. */
const FIBRES = (() => {
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out = ["", "", ""];
  for (let i = 0; i < 210; i++) {
    const a = rnd() * 6.28;
    const l = 1.2 + rnd() ** 3 * 8;
    const dx = Math.cos(a) * l;
    const dy = Math.sin(a) * l;
    const b = (rnd() - 0.5) * 3;
    out[i % 3] += `M${n2(rnd() * 400)} ${n2(rnd() * 342)}q${n2(dx / 2 - dy * 0.1 * b)} ${n2(dy / 2 + dx * 0.1 * b)} ${n2(dx)} ${n2(dy)}`;
  }
  return out;
})();
const TOOTH =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' seed='5' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .48 0 0 0 0 .45 0 0 0 .9 -.3'/></filter><rect width='200' height='200' filter='url(#n)'/></svg>",
  );

/** The board itself: one flat colour, its tooth, a few fibres, and the light falling off across it. */
function Board({ d, h, inside }: { d: string; h: number; inside?: boolean }) {
  const id = useId();
  return (
    <svg aria-hidden focusable="false" viewBox={`0 0 400 ${h}`} className="moon-folder-board" data-inside={inside ? "" : undefined}>
      <defs>
        <pattern id={`${id}t`} width="200" height="200" patternUnits="userSpaceOnUse">
          <image href={TOOTH} width="200" height="200" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d={d} />
        </clipPath>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="var(--folder-glow)" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#1c1917" stopOpacity="0" />
          <stop offset="1" stopColor="#1c1917" stopOpacity="var(--folder-fall)" />
        </linearGradient>
      </defs>
      <path d={d} className="moon-folder-stock" />
      {inside && <path d={`M0 ${h - 12}H400V${h - 4}Q400 ${h} 396 ${h}H4Q0 ${h} 0 ${h - 4}Z`} className="moon-folder-fold" />}
      <path d={d} fill={`url(#${id}t)`} className="moon-folder-tooth" />
      <g clipPath={`url(#${id}c)`}>
        <path d={FIBRES[0]} className="moon-folder-fibre" />
        <path d={FIBRES[1]} className="moon-folder-fibre" data-fine="" />
        <path d={FIBRES[2]} className="moon-folder-fibre" data-pale="" />
      </g>
      <path d={d} fill={`url(#${id}l)`} />
      {!inside && (
        // the scores the board is creased along, so it can open out as it fills
        <g className="moon-folder-score">
          {[7, 13, 19].map((y) => (
            <g key={y}>
              <path d={`M1 ${h - y}H399`} />
              <path d={`M1 ${h - y + 1}H399`} data-lit="" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

/* ---------- types ---------- */

export type FolderSize = "lg" | "sm";
export type FolderStock = "stone" | "chalk" | "ink";
export type FolderTab = "left" | "middle" | "right";

export type FolderPaper = {
  id: string;
  /** Printed at the head of the sheet, and its name to a screen reader. */
  name: string;
  /** A date, a number or a size, at the right of the head. */
  detail?: string;
  /**
   * What is on the sheet, under its head. The sheet is 4:3 and sets its own font size, so sized in `em` a face
   * keeps its layout in the folder, in the hand and on a small folder. Left out, the paper is ruled.
   */
  face?: React.ReactNode;
};

export type FolderProps = {
  /** What the folder holds. Printed on the cover. */
  name: string;
  /** Small print on the cover: a client, a date, a job number. */
  note?: React.ReactNode;
  /** Printed on the tab, beside the count. */
  tab?: string;
  /** Where the tab is cut. Stagger it along a shelf. Default "left". */
  tabAt?: FolderTab;
  /** The papers, front to back. New ones that appear here fall in from above. */
  papers?: FolderPaper[];
  defaultPapers?: FolderPaper[];
  onPapersChange?: (papers: FolderPaper[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Called when a paper is chosen. By default it also comes out and lies on top to be read; call
   * `event.preventDefault()` to leave it in the folder and handle it yourself.
   */
  onChoose?: (paper: FolderPaper, event: { preventDefault: () => void }) => void;
  /** Take files from the desktop too: MIME types (`image/png`, `image/*`) and extensions (`.pdf`). */
  accept?: string[];
  /** How to say `accept` in a sentence: "a PDF or an image". */
  acceptLabel?: string;
  /** Turns a dropped file into a paper. By default its name and size. */
  toPaper?: (file: File) => FolderPaper;
  size?: FolderSize;
  stock?: FolderStock;
  /** A line under the folder. A small one shows its count there when this is left out; `null` leaves the line out. */
  caption?: React.ReactNode;
  /** The word on the paper you are at. Change it when `onChoose` does something else. Default "Take out". */
  chooseLabel?: string;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
};

/* ---------- weights and springs ---------- */

class Spring {
  v = 0;
  x: number;
  t: number;
  k: number;
  c: number;
  constructor(x: number, k: number, c: number) {
    this.x = this.t = x;
    this.k = k;
    this.c = c;
  }
  step(h: number) {
    this.v += (-this.k * (this.x - this.t) - this.c * this.v) * h;
    this.x += this.v * h;
  }
  set(x: number) {
    this.x = this.t = x;
    this.v = 0;
  }
  rest(e: number) {
    if (Math.abs(this.x - this.t) > e || Math.abs(this.v) > e * 14) return false;
    this.x = this.t;
    this.v = 0;
    return true;
  }
}

/** Where a sheet is, against its place in the folder: `x`, `y` in u from its slot's centre (y up), scale and turn. */
type Pose = { x: number; y: number; s: number; r: number; vx?: number; vy?: number; vr?: number };

type Body = {
  lean: Spring;
  bend: Spring;
  y: Spring;
  x: Spring;
  r: Spring;
  /** How high it comes to rest when it is dropped in. */
  seat: number;
  /** hover: held over the mouth until it is open. fall: dropping. leave: being drawn out. pull: in the hand, still in the pocket. */
  mode: "in" | "hover" | "fall" | "leave" | "pull";
};

type Parts = { root: HTMLElement; strips: HTMLElement[]; shades: HTMLElement[]; under: HTMLElement };

/** What a loose paper needs to know of a folder it might go into. */
type FolderApi = {
  name: string;
  el: HTMLElement;
  /** Centre of the front slot in client px, and one u in px. */
  slot: () => { x: number; y: number; u: number };
  distance: (x: number, y: number) => number;
  aim: (on: boolean) => void;
  /** How high a paper must be held for its foot to clear the lip: now, and once the folder is wide open. */
  clear: () => { now: number; open: number };
  insert: (paper: FolderPaper, pose: Pose) => void;
  focus: () => void;
};
const folders = new Set<FolderApi>();

const plural = (n: number) => `${n} ${n === 1 ? "paper" : "papers"}`;

function fileSize(n: number) {
  if (n < 1000) return `${n} B`;
  const i = n < 1e6 ? 0 : n < 1e9 ? 1 : 2;
  const v = n / [1e3, 1e6, 1e9][i];
  return `${v >= 10 ? Math.round(v) : v.toFixed(1)} ${["KB", "MB", "GB"][i]}`;
}
const suits = (accept: string[], type: string, name: string) =>
  !accept.length || accept.some((a) => (a.startsWith(".") ? name.toLowerCase().endsWith(a.toLowerCase()) : a.endsWith("/*") ? type.startsWith(a.slice(0, -1)) : type === a));

let fileNo = 0;
const paperOf = (f: File): FolderPaper => ({ id: `file-${++fileNo}-${f.name}`, name: f.name, detail: fileSize(f.size) });

/* ---------- one sheet ---------- */

function Face({ paper, hint }: { paper: FolderPaper; hint?: string }) {
  return (
    <>
      <span className="moon-folder-head">
        <span className="moon-folder-head-name">{paper.name}</span>
        {(paper.detail || hint) && (
          <span className="moon-folder-head-detail">
            <span>{paper.detail}</span>
            {hint && <span className="moon-folder-head-hint">{hint}</span>}
          </span>
        )}
      </span>
      <span className="moon-folder-face-body">{paper.face ?? <span className="moon-folder-ruled" />}</span>
    </>
  );
}

type SheetProps = {
  paper: FolderPaper;
  index: number;
  count: number;
  size: FolderSize;
  current: boolean;
  tabbable: boolean;
  label: string;
  register: (id: string, parts: Parts | null) => void;
};

const Sheet = memo(function Sheet({ paper, index, count, size, current, tabbable, label, register }: SheetProps) {
  const root = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    register(paper.id, {
      root: el,
      strips: [...el.querySelectorAll<HTMLElement>(".moon-folder-strip")],
      shades: [...el.querySelectorAll<HTMLElement>(".moon-folder-shade")],
      under: el.querySelector<HTMLElement>(".moon-folder-under")!,
    });
    return () => register(paper.id, null);
  }, [paper.id, register]);

  const strips = STRIPS[size];
  // the strips meet on whole pixels, or a hairline shows where they join
  const whole = (u: number) => `round(100cqw / 400 * ${u}, 1px)`;
  const strip = (k: number): React.ReactNode => {
    const last = k === strips.length - 1;
    const below = strips.slice(0, k).map(whole).join(" + ") || "0px";
    return (
      <span className="moon-folder-strip" style={{ height: last ? `calc(${whole(SHEET.h)} - (${below}))` : whole(strips[k]), bottom: k ? "100%" : 0 }}>
        {last && <span className="moon-folder-under" />}
        <span aria-hidden className="moon-folder-slice" data-foot={k === 0 ? "" : undefined}>
          <span className="moon-folder-face" style={{ bottom: `calc(${k ? "2px" : "0px"} - 2 * (${below}))`, height: `calc(2 * ${whole(SHEET.h)})` }}>
            <Face paper={paper} hint={size === "lg" ? label : undefined} />
          </span>
        </span>
        <span aria-hidden className="moon-folder-shade" data-foot={k === 0 ? "" : undefined} />
        {last ? (
          <button type="button" className="moon-folder-pick" data-index={index} tabIndex={tabbable ? 0 : -1}>
            <span className="sr-only">
              {paper.name}
              {paper.detail ? `, ${paper.detail}` : ""}. {index + 1} of {count}. {label}
            </span>
          </button>
        ) : (
          strip(k + 1)
        )}
      </span>
    );
  };
  return (
    <li ref={root} className="moon-folder-sheet" data-current={current ? "" : undefined}>
      {strip(0)}
    </li>
  );
});

/* ---------- the folder ---------- */

type Out = { paper: FolderPaper; index: number };

/**
 * A card folder of papers. Closed it is a button; open, its papers are a list you can go through with a pointer, a
 * thumb or the arrow keys, and take one out of to read. It takes in `LoosePaper`s, papers from other folders and, with
 * `accept`, files from the desktop.
 */
export function Folder({
  name,
  note,
  tab,
  tabAt = "left",
  papers: papersProp,
  defaultPapers,
  onPapersChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onChoose,
  accept,
  acceptLabel,
  toPaper = paperOf,
  size = "lg",
  stock = "stone",
  caption,
  chooseLabel = "Take out",
  className,
  ref,
}: FolderProps) {
  const reduced = !!useReducedMotion();
  const listId = useId();
  const [startedOpen] = useState(openProp ?? defaultOpen);
  const [ownPapers, setOwnPapers] = useState(defaultPapers ?? []);
  const papers = papersProp ?? ownPapers;
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  /** The paper you have gone to. */
  const [at, setAt] = useState(0);
  /** The first heading in the cascade; it moves on when a long folder is gone through. */
  const [from, setFrom] = useState(0);
  const [out, setOut] = useState<Out | null>(null);
  const [reading, setReading] = useState<{ x: number; y: number; s: number; u: number } | null>(null);
  /** The number on the tab turns over only when the cover has come down on it. */
  const [count, setCount] = useState({ now: papers.length, was: null as number | null });
  /** Why a file was turned away, for a few seconds. */
  const [refusal, setRefusal] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const coverShade = useRef<SVGSVGElement>(null);
  const cast = useRef<HTMLSpanElement>(null);
  const outEl = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const pocket = useMemo(() => (out ? papers.filter((p) => p.id !== out.paper.id) : papers), [papers, out]);
  const n = pocket.length;
  // a very long folder only draws the papers near where you are
  const first = Math.max(0, from - 5);
  const drawn = pocket.slice(first, from + SHOWN + 5);

  /** Everything the simulation reads. Refreshed on every render; the loop never waits for React. */
  const live = useRef({ papers, pocket, open, at, from, out, reduced, size, count });
  Object.assign(live.current, { papers, pocket, open, at, from, out, reduced, size, count });

  const sim = useRef({
    cover: new Spring(0, 92, 15.6),
    twist: new Spring(0, 90, 15),
    lift: new Spring(startedOpen ? 0 : 1, 88, 18.5),
    bodies: new Map<string, Body>(),
    parts: new Map<string, Parts>(),
    /** 0 far, 1 at the lip. */
    near: 0,
    aimed: false,
    /** Index a returning paper is going to, while the papers part for it. */
    gap: null as number | null,
    /** Where a finger riffling sideways has got to, between papers. */
    scrub: null as number | null,
    held: false,
    outMode: "read" as "held" | "read" | "back" | "away",
    o: { x: new Spring(0, 150, 22), y: new Spring(0, 150, 22), s: new Spring(1, 130, 21), r: new Spring(0, 150, 15) },
    /** The point on a held paper that is under the finger, from its centre in unscaled u, and the slack still to be taken up. */
    grab: { gx: 0, gy: 0, px: 0, py: 0, slackX: 0, slackY: 0, moved: 0 },
    away: null as FolderApi | null,
    home: null as FolderApi["slot"] | null,
    raf: 0,
    last: 0,
    seen: true,
    landed: true,
    /** Seconds a paper has been held over the mouth. It never waits for long. */
    wait: 0,
    mounted: false,
  }).current;

  const pending = useRef(new Map<string, Pose>());
  const unitRef = useRef(1);
  const unit = () => (unitRef.current = (box.current?.clientWidth || 400) / 400);

  const say = (text: string) => setSaid((p) => (p === text ? `${text}\u00a0` : text));

  const commit = (next: FolderPaper[]) => {
    if (papersProp === undefined) setOwnPapers(next);
    onPapersChange?.(next);
  };
  const setOpen = (next: boolean) => {
    if (next === live.current.open) return;
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
    if (next && live.current.at >= live.current.pocket.length) setAt(0);
  };

  /* ---- where everything wants to be ---- */

  const floorOf = (count: number) => 1.4 + 0.44 * Math.min(count, 14);

  const target = () => {
    const { pocket: list, open: isOpen, at: cur, from: start, out: taken } = live.current;
    const total = list.length;
    const floor = floorOf(total);
    const into = list.findIndex((p) => ["hover", "fall"].includes(sim.bodies.get(p.id)?.mode ?? ""));
    // whatever is on its way in goes to the front, unless it is going back to its own place
    const parting = sim.gap ?? (into < 0 && sim.aimed ? 0 : into);
    const leaving = [...sim.bodies.values()].some((b) => b.mode === "leave" || b.mode === "pull");
    const taking = sim.aimed || parting >= 0;
    const reach = sim.near;

    let coverT = floor + reach * 21;
    if (taking) coverT = WIDE - 4;
    else if (taken) coverT = floor + (sim.outMode === "held" ? 24 : 9);
    else if (leaving) coverT = WIDE;
    else if (isOpen) coverT = OPEN - reach * 3;
    if (!sim.held) sim.cover.t = coverT;
    sim.lift.t = isOpen || taken ? 0 : 1 - reach * 0.12 - (taking ? 0.3 : 0);

    // an open folder keeps its papers up while one is on its way in, and parts them where it will go
    const fanned = isOpen && (!taken || sim.gap !== null);
    const c = sim.scrub ?? (parting >= 0 ? parting : cur);
    const standing = total - start + (sim.gap === null ? 0 : 1);

    list.forEach((p, i) => {
      const b = sim.bodies.get(p.id);
      if (!b) return;
      const rest = nudge(i);
      const restLean = floor * (1 - (i + 1) / (total + 1));
      b.x.t = rest.x;
      b.r.t = rest.r;
      if (b.mode === "leave") b.y.t = clearance(i, true) + 14;
      const k = i - start + (sim.gap !== null && i >= sim.gap ? 1 : 0);
      const head = stand(k, standing);
      b.seat = fanned ? head : restRise(i);
      if (b.mode === "hover" || b.mode === "fall") {
        b.lean.t = restLean * 0.4;
        return;
      }
      if (b.mode === "pull" || b.mode === "leave") {
        b.lean.t = 0;
        return;
      }
      if (fanned) {
        const f = smooth(clamp(c - i, 0, 1));
        // past either end the papers only strain
        const strain = c < 0 && i === 0 ? c * -7 : c > total - 1 && i === total - 1 ? (c - total + 1) * 9 : 0;
        b.lean.t = lerp(0.12 * (total - i), fan(i, leaving || taking), f) + strain;
        b.y.t = lerp(head, restRise(i), f);
      } else if (i < parting) {
        b.lean.t = fan(i, true);
        b.y.t = restRise(i);
      } else {
        // leaning open, the papers share out the angle between the cover and the back
        const spread = taking ? 0 : (sim.cover.t - floor) * 0.86;
        b.lean.t = restLean + spread * (1 - (i + 1) / (total + 0.4)) ** 1.15;
        b.y.t = restRise(i) + (taking ? 0 : reach * (11 - 1.1 * Math.min(i, 8)));
      }
    });
  };

  /** The angle a paper you have gone past leans at, counted from the first one drawn. */
  const fan = (i: number, wide = false) => passed(Math.max(0, i - Math.max(0, live.current.from - 5)), wide);

  /** How far up a paper at `index` must come for its foot to clear everything in front of it. */
  const clearance = (index: number, settled: boolean) => {
    const list = live.current.pocket;
    let h = project(COVER, settled ? WIDE - 4 : sim.cover.x);
    for (let i = 0; i < index; i++) {
      const b = sim.bodies.get(list[i]?.id);
      if (b) h = Math.max(h, project(SHEET.h + (settled ? restRise(i) : b.y.x), settled ? fan(i, true) : b.lean.x));
    }
    return h + 3;
  };

  /* ---- one step of the simulation ---- */

  const step = (h: number) => {
    const list = live.current.pocket;
    const floor = floorOf(list.length);
    const cv = sim.cover;
    if (!sim.held) cv.step(h);
    if (cv.x < floor && !sim.held) {
      // the cover comes down on the papers: one small bounce, and the air it pushes out stirs their heads
      const hit = -cv.v;
      cv.x = floor;
      cv.v = hit > 14 ? hit * 0.2 : 0;
      if (hit > 14) {
        list.forEach((p, i) => {
          const b = sim.bodies.get(p.id);
          if (b?.mode === "in") b.bend.v -= Math.min(hit, 160) * (0.9 - i * 0.12);
        });
      }
    }
    sim.twist.step(h);
    sim.lift.step(h);

    let front = cv.x;
    list.forEach((p, i) => {
      const b = sim.bodies.get(p.id);
      if (!b) return;
      b.lean.step(h);
      b.x.step(h);
      b.r.step(h);
      const most = front - 0.1;
      if (b.lean.x > most) {
        b.lean.x = most;
        if (b.lean.v > cv.v) b.lean.v = Math.min(b.lean.v, cv.v);
      }
      // nor through the ones behind it: it lies down on them, with next to no bounce
      const least = 0.1 * (list.length - i);
      if (b.lean.x < least) {
        b.lean.x = least;
        b.lean.v = Math.max(b.lean.v, -b.lean.v * 0.12);
      }
      front = Math.min(front, b.lean.x);
      // the free edge trails behind the turn, then catches up
      b.bend.t = clamp(-b.lean.v * 0.035, -15, 15) + (b.lean.x > 24 ? 4 : b.lean.x * 0.1);
      b.bend.step(h);
      if (b.bend.x * 1.2 < -b.lean.x) {
        b.bend.x = -b.lean.x / 1.2;
        b.bend.v = Math.max(0, b.bend.v);
      }

      if (b.mode === "fall") {
        b.y.v -= 3300 * h;
        b.y.x += b.y.v * h;
        if (b.y.x <= b.seat) {
          const hit = -b.y.v;
          b.y.x = b.seat;
          b.y.v = hit * 0.1;
          b.mode = "in";
          // the foot meets the fold: the board gives, and the papers behind it shift
          cv.v += Math.min(hit, 900) * 0.085;
          list.forEach((q, j) => {
            const o = sim.bodies.get(q.id);
            if (o && j !== i && o.mode === "in") o.y.v += (Math.min(hit, 900) * 0.09) / (1 + Math.abs(j - i) * 0.5);
          });
          if (live.current.open) turnCount();
        }
      } else if (b.mode !== "pull") b.y.step(h);
    });
  };

  /** Print the new number, once. */
  const turnCount = () => {
    const now = live.current.papers.length;
    if (live.current.count.now !== now) setCount((c) => (c.now === now ? c : { now, was: c.now }));
  };

  /* ---- drawing a frame ---- */

  const paint = () => {
    const { pocket: list, size: sz } = live.current;
    const cv = sim.cover.x;
    if (stage.current) stage.current.style.transform = sim.lift.x < 0.002 ? "none" : `translateY(calc(var(--u) * ${n2(-LIFT * sim.lift.x)}))`;
    if (cover.current) cover.current.style.transform = `translateZ(calc(var(--u) * ${n2(list.length * 0.5 + 1.5)})) rotateX(${n2(-cv)}deg) rotateY(${n2(sim.twist.x)}deg)`;
    if (coverShade.current) coverShade.current.style.opacity = `${n2(shadeOf(cv) * 0.85)}`;
    if (cast.current) {
      const o = Math.sin(cv * rad);
      cast.current.style.opacity = `${n2(0.42 + 0.58 * o)}`;
      cast.current.style.transform = `translate(calc(var(--u) * ${n2(4 + 12 * o)}), calc(var(--u) * ${n2(5 + 16 * o)}))`;
    }
    const strips = STRIPS[sz];
    const wide = clamp(cv / OPEN, 0, 1);
    list.forEach((p, i) => {
      const b = sim.bodies.get(p.id);
      const e = sim.parts.get(p.id);
      if (!b || !e) return;
      const lean = b.lean.x;
      e.root.style.transform = `translate3d(calc(var(--u) * ${n2(b.x.x)}),0,calc(var(--u) * ${n2((list.length - i) * 0.5)})) rotateX(${n2(-lean)}deg) translateY(calc(var(--u) * ${n2(-b.y.x)})) rotateZ(${n2(b.r.x)}deg)`;
      const bend = b.bend.x;
      let turn = lean;
      let foot = shadeOf(turn);
      strips.forEach((_, k) => {
        const own = k ? bend * (k === 1 ? 0.45 : 0.75) : 0;
        if (k && e.strips[k]) e.strips[k].style.transform = `rotateX(${n2(-own)}deg)`;
        turn += own;
        const next = turn + (k < strips.length - 1 ? bend * 0.3 : bend * 0.2);
        const head = shadeOf(next);
        // deep in the folder the light gives out
        const deep = (at: number) => wide * 0.2 * Math.max(0, 1 - at - b.y.x / SHEET.h) ** 2.4;
        const y0 = strips.slice(0, k).reduce((a, x) => a + x, 0) / SHEET.h;
        const y1 = y0 + strips[k] / SHEET.h;
        const sh = e.shades[k];
        if (sh) {
          sh.style.setProperty("--foot", `${n2(foot + deep(y0))}`);
          sh.style.setProperty("--head", `${n2(head + deep(y1))}`);
        }
        foot = head;
      });
      const ahead = i ? (sim.bodies.get(list[i - 1].id)?.lean.x ?? cv) : cv;
      e.under.style.opacity = `${n2(clamp(1.1 - Math.abs(ahead - lean) * 0.012, 0.45, 1) * (i - live.current.from > 5 ? 0.35 : i ? 0.65 : 1))}`;
    });
    if (outEl.current && live.current.out) {
      const { x, y, s, r } = sim.o;
      const at = readingRef.current;
      if (at) {
        const still = sim.outMode === "read" && x.x === at.x && y.x === at.y && s.x === at.s && r.x === 0;
        outEl.current.style.transform = still
          ? "none"
          : `translate(${n2((x.x - at.x) * at.u)}px, ${n2(-(y.x - at.y) * at.u)}px) scale(${(s.x / at.s).toFixed(4)}) rotate(${n2(r.x)}deg)`;
        outEl.current.toggleAttribute("data-moving", !still);
        outEl.current.toggleAttribute("data-back", sim.outMode === "back" || sim.outMode === "away");
      }
    }
  };

  /* ---- the loop ---- */

  const readingRef = useRef(reading);
  readingRef.current = reading;

  const frame = (now: number) => {
    const dt = clamp((now - sim.last) / 1000, 0.001, 0.034);
    sim.last = now;
    target();
    const steps = Math.ceil(dt * 240);
    for (let i = 0; i < steps; i++) step(dt / steps);

    const list = live.current.pocket;
    let moving = sim.held || sim.scrub !== null;

    // a paper waiting over the mouth goes as soon as it is open wide enough
    for (const [i, p] of list.entries()) {
      const b = sim.bodies.get(p.id);
      if (!b) continue;
      if (b.mode === "hover") {
        moving = true;
        sim.wait += dt;
        if (b.y.x >= clearance(i, false) || sim.wait > 1) {
          b.mode = "fall";
          sim.wait = 0;
        }
      }
      if (b.mode === "leave") {
        moving = true;
        if (b.y.x >= clearance(i, false)) {
          lift(p, i, { x: b.x.x, y: b.y.x, s: 1, r: b.r.x, vx: b.x.v, vy: b.y.v, vr: b.r.v });
          break;
        }
      }
      if (b.mode === "fall" || b.mode === "pull") moving = true;
    }
    if (live.current.out) moving = carry(dt) || moving;

    if (!sim.cover.rest(0.03)) moving = true;
    if (!sim.twist.rest(0.02)) moving = true;
    if (!sim.lift.rest(0.002)) moving = true;
    for (const p of list) {
      const b = sim.bodies.get(p.id);
      if (!b || b.mode !== "in") continue;
      if (![b.lean.rest(0.03), b.bend.rest(0.03), b.y.rest(0.05), b.x.rest(0.05), b.r.rest(0.02)].every(Boolean)) moving = true;
    }
    paint();

    // the cover has come down again: now the tab can say so
    if (!sim.landed && sim.cover.t < OPEN - 8 && sim.cover.x < sim.cover.t + 1.2) {
      sim.landed = true;
      turnCount();
    }

    if (moving && sim.seen) sim.raf = requestAnimationFrame(frame);
    else {
      sim.raf = 0;
      if (sim.gap === null && !live.current.out) turnCount();
      if (moving) settle();
    }
  };

  /** Go straight to rest: reduced motion, and anything off screen. */
  const settle = () => {
    sim.scrub = null;
    if (sim.gap !== null && !live.current.out) sim.gap = null;
    for (const b of sim.bodies.values()) if (b.mode !== "in") b.mode = "in";
    target();
    for (const s of [sim.cover, sim.twist, sim.lift]) s.set(s.t);
    for (const b of sim.bodies.values()) for (const s of [b.lean, b.y, b.x, b.r]) s.set(s.t);
    for (const b of sim.bodies.values()) b.bend.set(b.lean.x > 24 ? 4 : b.lean.x * 0.1);
    const at = readingRef.current;
    if (at && live.current.out) {
      sim.o.x.set(at.x);
      sim.o.y.set(at.y);
      sim.o.s.set(at.s);
      sim.o.r.set(0);
    }
    paint();
    turnCount();
  };

  const wake = () => {
    if (!sim.mounted) return;
    if (live.current.reduced || !sim.seen) {
      if (!sim.raf) settle();
      return;
    }
    if (sim.raf) return;
    sim.last = performance.now() - 16;
    sim.raf = requestAnimationFrame(frame);
  };

  const register = useCallback(
    (id: string, parts: Parts | null) => {
      if (parts) sim.parts.set(id, parts);
      else sim.parts.delete(id);
    },
    [sim],
  );

  // every paper has a body; one that has just appeared falls in
  useLayoutEffect(() => {
    const ids = new Set(pocket.map((p) => p.id));
    for (const id of sim.bodies.keys()) if (!ids.has(id)) sim.bodies.delete(id);
    pocket.forEach((p, i) => {
      if (sim.bodies.has(p.id)) return;
      const pose = pending.current.get(p.id);
      const rest = nudge(i);
      const slow = 1 + Math.min(i, 7) * 0.17;
      const b: Body = {
        lean: new Spring(0, 205 / slow, 21.5 / Math.sqrt(slow)),
        bend: new Spring(0, 420, 15),
        y: new Spring(restRise(i), 140 / slow, 19.4 / Math.sqrt(slow)),
        x: new Spring(rest.x, 130, 19),
        r: new Spring(rest.r, 130, 17),
        seat: restRise(i),
        mode: "in",
      };
      if (sim.mounted && !reduced) {
        const from = pose ?? { x: rest.x + 5, y: size === "sm" ? 330 : 250, s: 1, r: 2.4 };
        b.mode = "hover";
        b.x.x = from.x;
        b.y.x = b.y.t = from.y;
        b.y.v = Math.min(0, from.vy ?? 0);
        b.x.v = from.vx ?? 0;
        b.r.x = from.r;
        b.r.v = from.vr ?? 0;
        sim.landed = false;
      }
      pending.current.delete(p.id);
      sim.bodies.set(p.id, b);
    });
    if (!sim.mounted) {
      sim.mounted = true;
      settle();
    } else {
      paint();
      wake();
    }
  }, [pocket, reduced, size]);

  useLayoutEffect(wake, [open, at, from, out, reading, reduced]);

  // rest off screen, and pick up again where things should be
  useEffect(() => {
    const el = box.current!;
    const io = new IntersectionObserver(([e]) => {
      sim.seen = e.isIntersecting;
      if (sim.seen) wake();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      if (live.current.out) setReading(readingPose());
      paint();
    });
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(sim.raf);
      sim.raf = 0;
    };
  }, []);

  /* ---- a hand coming near ---- */

  const setNear = (v: number, twist = 0) => {
    if (Math.abs(v - sim.near) < 0.004 && Math.abs(twist - sim.twist.t) < 0.05) return;
    sim.near = v;
    sim.twist.t = twist;
    wake();
  };

  useEffect(() => {
    if (reduced || !matchMedia("(hover: hover)").matches) return;
    let queued = 0;
    let clientX = 0;
    let clientY = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !sim.seen) return;
      ({ clientX, clientY } = e);
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        const el = box.current;
        if (!el || el.closest("[inert]") || live.current.open || live.current.out) return;
        const r = el.getBoundingClientRect();
        const u = r.width / 400;
        const top = r.top + (LIFT + TAB[size] - 4) * u;
        const bottom = r.top + (boxOf(size) - LIFT) * u;
        const dx = Math.max(r.left - clientX, 0, clientX - r.right);
        const dy = Math.max(top - clientY, 0, clientY - bottom);
        const d = Math.hypot(dx, dy);
        const reach = size === "lg" ? 96 : 44;
        if (d > reach) return setNear(toggle.current?.matches(":focus-visible:not([data-quiet])") ? 0.8 : 0);
        const close = 1 - d / reach;
        // nearer the lip, a little wider; and the corner under the hand comes up first
        const lip = clamp(1 - Math.abs(clientY - (top + (BACK - COVER) * u)) / (180 * u), 0, 1);
        setNear(d ? close * close * 0.62 : 0.62 + 0.38 * lip, close * clamp((clientX - r.left) / r.width - 0.5, -0.5, 0.5) * -3.4);
      });
    };
    const onLeave = (e: PointerEvent) => !e.relatedTarget && !live.current.open && setNear(0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      cancelAnimationFrame(queued);
    };
  }, [reduced, size]);

  // opening settles the reach; shutting under the hand leaves it ajar until the hand goes
  useEffect(() => {
    if (open) setNear(0);
  }, [open]);

  /* ---- taking a paper out, and putting it back ---- */

  /** Where a paper lies to be read: over the folder, clear of the cover's title, inside whatever clips it. */
  const readingPose = () => {
    const el = box.current!;
    const u = unit();
    const r = el.getBoundingClientRect();
    let clip = { l: 0, t: 0, r: window.innerWidth };
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== "visible") {
        const c = p.getBoundingClientRect();
        clip = { l: Math.max(clip.l, c.left), t: c.top, r: Math.min(clip.r, c.right) };
      }
    }
    const room = clip.r - clip.l - 16;
    const w = Math.min(room, Math.max(r.width * 1.04, size === "sm" ? 300 : 0));
    const s = w / (SHEET.w * u);
    const h = (w * SHEET.h) / SHEET.w;
    const cx = clamp(r.left + r.width / 2, clip.l + 8 + w / 2, clip.r - 8 - w / 2);
    const hinge = r.top + boxOf(size) * u;
    const bottom = Math.max(hinge - (size === "lg" ? 103 : 84) * u, clip.t + 8 + h);
    return { x: (cx - r.left - r.width / 2) / u, y: (hinge - (bottom - h / 2)) / u - SHEET.h / 2, s, u };
  };

  /** The foot of the paper has cleared the folder: it is out, and drawn on top from here. */
  const lift = (paper: FolderPaper, index: number, pose: Pose) => {
    const to = readingPose();
    const { x, y, s, r } = sim.o;
    x.x = pose.x;
    x.v = pose.vx ?? 0;
    y.x = pose.y;
    y.v = pose.vy ?? 0;
    s.x = pose.s;
    s.v = 0;
    r.x = pose.r;
    r.v = pose.vr ?? 0;
    sim.outMode = "read";
    sim.gap = null;
    readingRef.current = to;
    flushSync(() => {
      setReading(to);
      setOut({ paper, index });
    });
    say(`${paper.name}, taken out.`);
  };

  /** Tell the owner a paper was chosen. False means it is to stay where it is. */
  const chosen = (p: FolderPaper) => {
    let out = true;
    onChoose?.(p, { preventDefault: () => (out = false) });
    return out;
  };

  /** The last thing used was the keyboard: only then does moved focus show its ring. */
  const byKeys = useRef(false);
  const focusOn = (el: HTMLElement | null | undefined) => {
    if (!el) return;
    el.toggleAttribute("data-quiet", !byKeys.current);
    el.focus({ preventScroll: true });
  };

  const take = (index: number) => {
    const p = live.current.pocket[index];
    if (!p || live.current.out || !chosen(p)) return;
    if (reduced || !sim.seen) {
      lift(p, index, { x: 0, y: 0, s: 1, r: 0 });
      return settle();
    }
    const b = sim.bodies.get(p.id);
    if (!b) return;
    if (index !== at) setAt(index);
    b.mode = "leave";
    wake();
  };

  const putBack = () => {
    const o = live.current.out;
    if (!o) return;
    const focused = outEl.current?.contains(document.activeElement);
    if (focused) backFocus.current = o.index;
    if (reduced || !sim.seen) {
      setOut(null);
      say(`${o.paper.name}, back in ${name}.`);
      return;
    }
    sim.outMode = "back";
    sim.wait = 0;
    sim.gap = o.index;
    sim.held = false;
    wake();
  };
  const backFocus = useRef<number | null>(null);

  /** Moves the paper that is out. Returns false once it is lying still. */
  const carry = (dt: number) => {
    const o = live.current.out!;
    const at = readingRef.current!;
    const { x, y, s, r } = sim.o;
    const h = dt / 4;
    if (sim.outMode === "held") {
      const g = sim.grab;
      const decay = Math.exp(-dt * 13);
      g.slackX *= decay;
      g.slackY *= decay;
      s.t = Math.max(1.05, at.s * 0.98);
      const vx = (g.px - g.moved) / dt;
      g.moved = g.px;
      r.t = clamp(vx * 0.011, -8, 8);
      for (let i = 0; i < 4; i++) {
        s.step(h);
        r.step(h);
      }
      // the point you took hold of stays exactly under the finger
      const a = r.x * rad;
      const nx = g.px + g.slackX - (g.gx * Math.cos(a) - g.gy * Math.sin(a)) * s.x;
      const ny = g.py + g.slackY + (g.gx * Math.sin(a) + g.gy * Math.cos(a)) * s.x;
      x.v = lerp(x.v, (nx - x.x) / dt, 0.4);
      y.v = lerp(y.v, (ny - y.x) / dt, 0.4);
      x.x = nx;
      y.x = ny;
      return true;
    }
    if (sim.outMode === "read") {
      x.t = at.x;
      y.t = at.y;
      s.t = at.s;
      r.t = 0;
    } else if (sim.outMode === "back") {
      x.t = 0;
      y.t = clearance(o.index, true) + 12;
      s.t = 1;
      r.t = 0;
    } else if (sim.away) {
      const mine = sim.home!();
      const there = sim.away.slot();
      x.t = (there.x - mine.x) / mine.u;
      y.t = (mine.y - there.y) / mine.u + (sim.away.clear().open + 12) * (there.u / mine.u);
      s.t = there.u / mine.u;
      r.t = 0;
    }
    for (let i = 0; i < 4; i++) for (const q of [x, y, s, r]) q.step(h);

    if (sim.outMode === "back") {
      sim.wait += dt;
      const ready = Math.abs(s.x - 1) < 0.02 && Math.abs(x.x) < 9 && y.x >= clearance(o.index, false) && y.x < y.t + 26;
      if (ready || sim.wait > 1.4) {
        sim.wait = 0;
        pending.current.set(o.paper.id, { x: x.x, y: y.x, s: 1, r: r.x, vx: x.v, vy: y.v, vr: r.v });
        sim.gap = null;
        flushSync(() => {
          setOut(null);
          if (live.current.open) setAt(o.index);
        });
        say(`${o.paper.name}, back in ${name}.`);
      }
      return true;
    }
    if (sim.outMode === "away" && sim.away) {
      const there = sim.away.slot();
      const mine = sim.home!();
      const pose = { x: (mine.x + x.x * mine.u - there.x) / there.u, y: (there.y - (mine.y - y.x * mine.u)) / there.u };
      sim.wait += dt;
      const ready = Math.abs(s.x / s.t - 1) < 0.02 && Math.abs(pose.x) < 9 && pose.y >= sim.away.clear().now && y.x < y.t + 26;
      if (ready || sim.wait > 1.4) {
        sim.wait = 0;
        const to = sim.away;
        sim.away = null;
        const k = mine.u / there.u;
        flushSync(() => {
          setOut(null);
          commit(live.current.papers.filter((p) => p.id !== o.paper.id));
          to.insert(o.paper, { ...pose, s: 1, r: r.x, vx: x.v * k, vy: y.v * k, vr: r.v });
        });
        to.aim(false);
        to.focus();
      }
      return true;
    }
    const done = [x.rest(0.05), y.rest(0.05), s.rest(0.0006), r.rest(0.02)].every(Boolean);
    return !done;
  };

  // focus follows the paper: onto it when it is out, back to its heading when it is in
  useEffect(() => {
    if (out) {
      focusOn(outEl.current);
      return;
    }
    if (backFocus.current === null) return;
    const i = backFocus.current;
    backFocus.current = null;
    focusPick(i);
  }, [out]);

  const focusPick = (i: number) => {
    const el = box.current?.querySelector<HTMLElement>(`.moon-folder-pick[data-index="${i}"]`);
    focusOn(el ?? toggle.current);
  };

  /* ---- a loose paper, another folder, or a file ---- */

  const receive = (paper: FolderPaper, pose: Pose) => {
    pending.current.set(paper.id, pose);
    commit([paper, ...live.current.papers.filter((p) => p.id !== paper.id)]);
    if (live.current.open) {
      setAt(0);
      setFrom(0);
    }
    const total = live.current.papers.length + 1;
    say(`${paper.name} filed in ${name}. ${plural(total)}.`);
  };

  const api = useRef<FolderApi>(null!);
  const slot = () => {
    const r = box.current!.getBoundingClientRect();
    const u = r.width / 400;
    return { x: r.left + r.width / 2, y: r.top + (boxOf(size) - SHEET.h / 2 - LIFT * sim.lift.x) * u, u };
  };
  sim.home = slot;
  const self: FolderApi = {
    name,
    el: null as unknown as HTMLElement,
    slot,
    distance: (px, py) => {
      const r = box.current!.getBoundingClientRect();
      const u = r.width / 400;
      return Math.hypot(Math.max(r.left - px, 0, px - r.right), Math.max(r.top + LIFT * 0.4 * u - py, 0, py - (r.top + (boxOf(size) - LIFT * 0.4) * u)));
    },
    aim: (on) => {
      if (sim.aimed === on) return;
      sim.aimed = on;
      if (on) setRefusal(null);
      wake();
    },
    clear: () => ({ now: clearance(0, false), open: clearance(0, true) }),
    insert: receive,
    focus: () => focusOn(toggle.current),
  };
  useLayoutEffect(() => {
    api.current = Object.assign(api.current ?? {}, self, { el: box.current! });
  });
  useEffect(() => {
    const me = api.current;
    folders.add(me);
    return () => void folders.delete(me);
  }, []);

  const addFiles = (files: File[], drop?: { x: number; y: number }) => {
    const ok = files.filter((f) => suits(accept ?? [], f.type, f.name));
    const bad = files.filter((f) => !ok.includes(f));
    const kinds = acceptLabel ?? "a file this folder takes";
    const why = bad.length ? `${bad[0].name} isn’t ${kinds}${bad.length > 1 ? `, nor ${bad.length === 2 ? "is 1 other" : `are ${bad.length - 1} others`}` : ""}.` : "";
    if (!ok.length) {
      setRefusal(why || null);
      if (why) say(why);
      return;
    }
    const s = slot();
    const made = ok.map((f) => toPaper(f));
    made.forEach((p, i) => {
      if (drop) pending.current.set(p.id, { x: (drop.x - s.x) / s.u, y: Math.max((s.y - drop.y) / s.u + 60, 190) + (made.length - 1 - i) * 26, s: 1, r: (i % 2 ? 3 : -3) });
    });
    commit([...made, ...live.current.papers]);
    if (live.current.open) {
      setAt(0);
      setFrom(0);
    }
    const what = made.length === 1 ? `${made[0].name} filed` : `${plural(made.length)} filed`;
    setRefusal(why || null);
    say(`${what} in ${name}. ${plural(live.current.papers.length + made.length)}. ${why}`);
  };

  const dragDepth = useRef(0);
  const carriesFile = (e: React.DragEvent) => !!accept && [...e.dataTransfer.types].includes("Files");

  // the reason gives way to the caption again
  useEffect(() => {
    if (!refusal) return;
    const t = window.setTimeout(() => setRefusal(null), 7000);
    return () => window.clearTimeout(t);
  }, [refusal]);

  /* ---- hands on it ---- */

  /** A pointer, in u: across from the centre, and up from the hinge. */
  const point = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    const u = r.width / 400;
    return { x: (e.clientX - r.left) / u - 200, h: (r.top + (boxOf(size) - LIFT * sim.lift.x) * u - e.clientY) / u, u };
  };

  /** What is under the pointer, worked out from where things are going, so a riffle never chases itself. */
  const zoneAt = (x: number, h: number): { on: "cover" | "paper" | "none"; index: number } => {
    const none = { on: "none" as const, index: -1 };
    if (h < -8 || Math.abs(x) > 214) return none;
    const { pocket: list, open: isOpen, at: cur, from: start } = live.current;
    if (!isOpen || live.current.out) return h < BACK + TAB[size] ? { on: "cover", index: -1 } : none;
    if (h < project(COVER, OPEN)) return { on: "cover", index: -1 };
    const total = list.length;
    for (let i = Math.max(0, start - 5); i < total; i++) {
      const top = i < cur ? project(SHEET.h + restRise(i), fan(i)) : SHEET.h + stand(i - start, total - start);
      if (h <= top) return { on: "paper", index: i };
    }
    return none;
  };

  const press = useRef<{
    id: number;
    touch: boolean;
    sx: number;
    sy: number;
    x: number;
    h: number;
    zone: ReturnType<typeof zoneAt>;
    kind: null | "cover" | "pull" | "riffle" | "held";
    /** cover: how far up it was taken hold of. riffle: where it began. pull: how far the paper was already up. */
    r: number;
    hold: number;
    print: boolean;
    t: number;
    v: number;
  } | null>(null);
  /** The last press became a drag, so its click means nothing. */
  const dragged = useRef(false);

  const goTo = (i: number, focus = false) => {
    const total = live.current.pocket.length;
    if (!total) return;
    const to = clamp(i, 0, total - 1);
    const start = live.current.from;
    setAt(to);
    setFrom(to < start + 1 ? Math.max(0, to - 1) : to > start + SHOWN - 2 ? to - SHOWN + 2 : start);
    if (focus) requestAnimationFrame(() => focusPick(to));
  };

  const begin = (kind: "cover" | "pull" | "riffle", e: { pointerId: number }) => {
    const p = press.current!;
    p.kind = kind;
    dragged.current = true;
    window.clearTimeout(p.hold);
    window.clearInterval(dwell.current);
    stage.current?.setPointerCapture(e.pointerId);
    if (kind === "cover") {
      // find the point of the board under the finger; low down it would be all leverage, so take it from higher
      let lo = 20;
      let hi = COVER;
      for (let i = 0; i < 18; i++) {
        const m = (lo + hi) / 2;
        if (project(m, sim.cover.x) < p.h) lo = m;
        else hi = m;
      }
      p.r = Math.max(120, lo);
      p.v = 0;
      sim.held = true;
      sim.near = 0;
    } else if (kind === "pull") {
      const b = sim.bodies.get(live.current.pocket[p.zone.index]?.id);
      if (!b) return;
      b.mode = "pull";
      p.r = b.y.x;
      if (p.zone.index !== live.current.at) setAt(p.zone.index);
    } else {
      p.r = live.current.at;
      sim.scrub = p.r;
    }
    stage.current?.setAttribute("data-hand", kind);
    wake();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary || press.current) return;
    dragged.current = false;
    const el = e.target as Element;
    if (el.closest("a, input, [data-slot=moon-folder-out]")) return;
    const q = point(e);
    const zone = zoneAt(q.x, q.h);
    if (zone.on === "none") return;
    const touch = e.pointerType === "touch";
    press.current = { id: e.pointerId, touch, sx: e.clientX, sy: e.clientY, x: q.x, h: q.h, zone, kind: null, r: 0, hold: 0, print: !touch && !!el.closest("[data-print]"), t: e.timeStamp, v: 0 };
    if (touch) {
      // the board gives under a thumb at once; a short hold takes hold of it, so a swipe still scrolls the page
      if (!live.current.open) setNear(0.45);
      const id = e.pointerId;
      press.current.hold = window.setTimeout(() => {
        const p = press.current;
        if (p && !p.kind && !live.current.out) begin(p.zone.on === "cover" ? "cover" : "pull", { pointerId: id });
      }, 240);
    }
  };

  // resting on the last headings of a long folder, or on the ones gone past, brings more up
  const dwell = useRef(0);
  const linger = (index: number) => {
    window.clearInterval(dwell.current);
    const { from: start, pocket: list } = live.current;
    const by = index >= start + SHOWN - 2 && start + SHOWN < list.length ? 1 : index >= 0 && index < start ? -1 : 0;
    if (!by) return;
    dwell.current = window.setInterval(() => {
      const next = clamp(live.current.from + by, 0, Math.max(0, live.current.pocket.length - SHOWN));
      if (next === live.current.from || !live.current.open || live.current.out) return window.clearInterval(dwell.current);
      setFrom(next);
      setAt((a) => clamp(a + by, 0, live.current.pocket.length - 1));
    }, 260);
  };
  useEffect(() => () => window.clearInterval(dwell.current), []);

  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p) {
      if (e.pointerType === "touch" || !live.current.open || live.current.out) return;
      const q = point(e);
      const z = zoneAt(q.x, q.h);
      stage.current?.setAttribute("data-over", z.on);
      setNear(z.on === "cover" ? 1 : 0);
      if (z.on === "paper" && z.index !== live.current.at) setAt(z.index);
      linger(z.on === "paper" ? z.index : -1);
      return;
    }
    if (p.id !== e.pointerId) return;
    if (p.kind === "held") return holdMove(e);
    const dx = e.clientX - p.sx;
    const dy = e.clientY - p.sy;
    if (!p.kind) {
      if (Math.hypot(dx, dy) < (p.touch ? 9 : 4) || live.current.out) return;
      const across = Math.abs(dx) > Math.abs(dy);
      if (p.touch) {
        window.clearTimeout(p.hold);
        if (across && live.current.open && p.zone.on === "paper") begin("riffle", e);
        else return void (press.current = null);
      } else if (p.print) return;
      else if (p.zone.on === "cover") begin("cover", e);
      else begin(across ? "riffle" : "pull", e);
    }
    const u = unitRef.current || 1;
    if (p.kind === "cover") {
      const q = point(e);
      let lo = -6;
      let hi = 84;
      for (let i = 0; i < 20; i++) {
        const m = (lo + hi) / 2;
        if (project(p.r, m) > q.h) lo = m;
        else hi = m;
      }
      const floor = floorOf(live.current.pocket.length);
      const a = lo > OPEN ? OPEN + (lo - OPEN) * 0.35 : lo < floor ? floor + (lo - floor) * 0.12 : lo;
      const dt = Math.max(1, e.timeStamp - p.t) / 1000;
      p.v = lerp(p.v, (a - sim.cover.x) / dt, 0.5);
      p.t = e.timeStamp;
      sim.cover.x = sim.cover.t = a;
      sim.cover.v = p.v;
      wake();
    } else if (p.kind === "riffle") {
      const total = live.current.pocket.length;
      const raw = p.r - dx / clamp(300 / total, 30, 64);
      const c = raw < 0 ? raw * 0.3 : raw > total - 1 ? total - 1 + (raw - total + 1) * 0.3 : raw;
      const dt = Math.max(1, e.timeStamp - p.t) / 1000;
      p.v = lerp(p.v, (c - (sim.scrub ?? c)) / dt, 0.5);
      p.t = e.timeStamp;
      sim.scrub = c;
      const near = clamp(Math.round(c), 0, total - 1);
      if (near !== live.current.at) goTo(near);
      wake();
    } else if (p.kind === "pull") {
      const i = p.zone.index;
      const paper = live.current.pocket[i];
      const b = paper && sim.bodies.get(paper.id);
      if (!b) return;
      const up = -dy / u;
      const y = p.r + (up < 0 ? Math.max(up * 0.18, -24) : up);
      const dt = Math.max(1, e.timeStamp - p.t) / 1000;
      b.y.v = lerp(b.y.v, (y - b.y.x) / dt, 0.5);
      p.t = e.timeStamp;
      b.y.x = b.y.t = y;
      // the pocket keeps it straight until it is out
      b.x.x = b.x.t = nudge(i).x + (dx / u) * 0.1;
      wake();
      if (y >= clearance(i, false)) {
        if (!chosen(paper)) {
          b.mode = "in";
          press.current = null;
          stage.current?.removeAttribute("data-hand");
          return;
        }
        const q = point(e);
        const pose = { x: b.x.x, y, s: 1, r: b.r.x };
        lift(paper, i, pose);
        grabAt(q, pose);
        p.kind = "held";
        stage.current?.setAttribute("data-hand", "held");
      }
    }
  };

  /** Take hold of the paper that is out, at the point under the finger. */
  const grabAt = (q: { x: number; h: number }, pose: Pose) => {
    const py = q.h - SHEET.h / 2;
    const a = -pose.r * rad;
    const dx = (q.x - pose.x) / pose.s;
    const dy = (pose.y - py) / pose.s;
    sim.grab = { gx: dx * Math.cos(a) - dy * Math.sin(a), gy: dx * Math.sin(a) + dy * Math.cos(a), px: q.x, py, slackX: 0, slackY: 0, moved: q.x };
    sim.outMode = "held";
    sim.gap = null;
    wake();
  };
  const holdMove = (e: { clientX: number; clientY: number }) => {
    const q = point(e);
    sim.grab.px = q.x;
    sim.grab.py = q.h - SHEET.h / 2;
    let best: FolderApi | null = null;
    for (const f of folders) if (f !== api.current && !f.el.closest("[inert]") && f.distance(e.clientX, e.clientY) < 4) best = f;
    if (best !== sim.away) {
      sim.away?.aim(false);
      best?.aim(true);
      sim.away = best;
    }
  };
  const holdEnd = () => {
    const v = sim.o.y.v;
    if (sim.away) {
      sim.outMode = "away";
      sim.wait = 0;
      wake();
    } else if (v < -700 || (sim.grab.py < 40 && v < 500)) putBack();
    else {
      sim.outMode = "read";
      wake();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.hold);
    stage.current?.removeAttribute("data-hand");
    const cancelled = e.type === "pointercancel";
    if (p.touch && !live.current.open) setNear(0);
    if (p.kind === "cover") {
      sim.held = false;
      const v = e.timeStamp - p.t > 90 ? 0 : clamp(p.v, -700, 700);
      sim.cover.v = v;
      const next = cancelled ? live.current.open : sim.cover.x + v * 0.12 > 27;
      if (next !== live.current.open) setOpen(next);
      wake();
    } else if (p.kind === "riffle") {
      const c = sim.scrub ?? 0;
      sim.scrub = null;
      goTo(Math.round(c + (e.timeStamp - p.t > 90 || cancelled ? 0 : clamp(p.v * 0.12, -3, 3))));
      wake();
    } else if (p.kind === "pull") {
      const b = sim.bodies.get(live.current.pocket[p.zone.index]?.id);
      if (b) {
        // thrown upwards it comes all the way out; otherwise it drops back in
        const flung = !cancelled && b.y.v > 620 && e.timeStamp - p.t < 90 && chosen(live.current.pocket[p.zone.index]);
        b.mode = flung ? "leave" : "in";
      }
      wake();
    } else if (p.kind === "held") holdEnd();
  };

  // once a finger has hold of something, the page must not scroll under it
  useEffect(() => {
    const el = box.current!;
    const stop = (e: TouchEvent) => {
      const k = press.current?.kind;
      if (k && k !== "riffle" && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", stop, { passive: false });
    return () => el.removeEventListener("touchmove", stop);
  }, []);

  const onClick = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (dragged.current) return void (dragged.current = false);
    if (el.closest("[data-slot=moon-folder-out], a, input")) return;
    if (live.current.out) return putBack();
    if (e.detail === 0) {
      // from the keyboard, or a screen reader
      const pick = el.closest<HTMLElement>(".moon-folder-pick");
      if (pick) take(Number(pick.dataset.index));
      else if (el.closest(".moon-folder-toggle")) setOpen(!live.current.open);
      return;
    }
    if (el.closest("[data-print]") && !window.getSelection()?.isCollapsed) return;
    const q = point(e);
    const z = zoneAt(q.x, q.h);
    if (z.on === "cover") setOpen(!live.current.open);
    else if (z.on === "paper") {
      const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
      if (touch && z.index !== live.current.at) goTo(z.index);
      else take(z.index);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "Escape") {
      if (live.current.out) putBack();
      else if ([...sim.bodies.values()].some((b) => b.mode === "leave")) {
        for (const b of sim.bodies.values()) if (b.mode === "leave") b.mode = "in";
        wake();
      } else if (live.current.open) {
        setOpen(false);
        focusOn(toggle.current);
      } else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (live.current.out) return;
    const el = e.target as HTMLElement;
    const onPick = !!el.closest(".moon-folder-pick");
    const onToggle = !!el.closest(".moon-folder-toggle");
    if (!onPick && !onToggle) return;
    const now = live.current.at;
    if (onToggle) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowRight") return;
      setOpen(true);
      goTo(0, true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowRight") goTo(now + 1, true);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") goTo(now - 1, true);
    else if (e.key === "Home") goTo(0, true);
    else if (e.key === "End") goTo(Infinity, true);
    else return;
    e.preventDefault();
  };

  /* ---- what is printed ---- */

  const h = boxOf(size);
  const currentName = pocket[at]?.name;
  const line: React.ReactNode =
    refusal ?? (size === "sm" && out ? `${out.paper.name}, out` : size === "sm" && open && currentName ? `${currentName}, ${at + 1} of ${n}` : caption !== undefined ? caption : size === "sm" ? (papers.length ? plural(papers.length) : "Empty") : null);

  return (
    <div
      ref={(el) => {
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-slot="moon-folder"
      data-size={size}
      data-stock={stock}
      data-open={open ? "" : undefined}
      data-out={out ? "" : undefined}
      role="group"
      aria-label={name}
      className={cn("moon-folder", className)}
      onKeyDownCapture={(e) => {
        byKeys.current = true;
        (e.target as Element).removeAttribute("data-quiet");
      }}
      onPointerDownCapture={() => (byKeys.current = false)}
      onKeyDown={onKeyDown}
      onDragEnter={(e) => {
        if (!carriesFile(e)) return;
        e.preventDefault();
        dragDepth.current++;
        api.current.aim(true);
      }}
      onDragOver={(e) => {
        if (!carriesFile(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(e) => {
        if (!carriesFile(e)) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) api.current.aim(false);
      }}
      onDrop={(e) => {
        if (!carriesFile(e)) return;
        e.preventDefault();
        dragDepth.current = 0;
        addFiles([...e.dataTransfer.files], { x: e.clientX, y: e.clientY });
        api.current.aim(false);
      }}
    >
      <div ref={box} className="moon-folder-box" style={{ aspectRatio: `400 / ${h}` }}>
        <div
          ref={stage}
          data-slot="moon-folder-stage"
          className="moon-folder-stage"
          style={{ transform: startedOpen ? "none" : `translateY(calc(var(--u) * ${-LIFT}))` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => {
            window.clearInterval(dwell.current);
            if (!press.current && live.current.open) setNear(0);
          }}
          onClick={onClick}
        >
          <span ref={cast} aria-hidden className="moon-folder-cast" style={{ height: `calc(var(--u) * ${BACK - 6})` }} />
          <div className="moon-folder-scene" style={{ perspective: `calc(var(--u) * ${CAMERA})`, perspectiveOrigin: `50% calc(100% - var(--u) * ${EYE})` }}>
            <div className="moon-folder-back" style={{ height: `calc(var(--u) * ${BACK + TAB[size]})` }}>
              <Board d={backPath(size, tabAt)} h={BACK + TAB[size]} inside />
              <span className="moon-folder-tab" data-at={tabAt} data-print="" style={{ height: `calc(var(--u) * ${TAB[size]})` }}>
                {tab && <span className="moon-folder-tab-label">{tab}</span>}
                <span className="moon-folder-count">
                  <span className="moon-folder-digits" aria-hidden>
                    {count.was !== null && (
                      <span key={`was-${count.was}-${count.now}`} className="moon-folder-digit" data-was="" data-up={count.now > count.was ? "" : undefined}>
                        {count.was}
                      </span>
                    )}
                    <span key={`now-${count.now}`} className="moon-folder-digit" data-now={count.was !== null ? "" : undefined} data-up={count.was !== null && count.now > count.was ? "" : undefined}>
                      {count.now}
                    </span>
                  </span>
                  <span className="sr-only">{papers.length}</span>
                  {size === "lg" && <span className="moon-folder-word"> {papers.length === 1 ? "paper" : "papers"}</span>}
                </span>
              </span>
            </div>
            <ul id={listId} aria-label={`Papers in ${name}`} className="moon-folder-papers" inert={!open || !!out}>
              {drawn.map((p, k) => {
                const i = first + k;
                return <Sheet key={p.id} paper={p} index={i} count={n} size={size} current={open && !out && i === at} tabbable={i === at} label={chooseLabel} register={register} />;
              })}
            </ul>
            <div ref={cover} className="moon-folder-cover" style={{ height: `calc(var(--u) * ${COVER})` }}>
              {[3, 2, 1].map((z) => (
                <svg key={z} aria-hidden focusable="false" viewBox={`0 0 400 ${COVER}`} className="moon-folder-core" data-inner={z === 3 ? "" : undefined} style={{ transform: `translateZ(calc(var(--u) * ${-z}))` }}>
                  <path d={CORE_PATH} />
                </svg>
              ))}
              <div className="moon-folder-front">
                <Board d={COVER_PATH} h={COVER} />
                <svg aria-hidden focusable="false" viewBox={`0 0 400 ${COVER}`} className="moon-folder-lip">
                  <path d={LIP} transform="translate(0 .5)" />
                </svg>
                <button ref={toggle} type="button" className="moon-folder-toggle" aria-expanded={open} aria-controls={listId} onFocus={(e) => e.currentTarget.matches(":focus-visible:not([data-quiet])") && !open && setNear(0.8)} onBlur={() => !open && setNear(0)}>
                  <span className="sr-only">
                    {name}, {plural(papers.length)}
                  </span>
                </button>
                <span className="moon-folder-print">
                  <span data-print="" className="moon-folder-title">
                    {name}
                  </span>
                  {note && (
                    <span data-print="" className="moon-folder-note">
                      {note}
                    </span>
                  )}
                </span>
              </div>
              <svg ref={coverShade} aria-hidden focusable="false" viewBox={`0 0 400 ${COVER}`} className="moon-folder-cover-shade">
                <path d={COVER_PATH} />
              </svg>
            </div>
          </div>

          {out && reading && (
            <div
              ref={outEl}
              data-slot="moon-folder-out"
              role="dialog"
              aria-label={out.paper.name}
              tabIndex={-1}
              className="moon-folder-out"
              style={
                {
                  "--u": `${(reading.u * reading.s).toFixed(4)}px`,
                  left: (200 + reading.x) * reading.u - (SHEET.w * reading.s * reading.u) / 2,
                  bottom: (reading.y + SHEET.h / 2 - (SHEET.h * reading.s) / 2) * reading.u,
                } as React.CSSProperties
              }
              onPointerDown={(e) => {
                // by its head it can be moved, thrown back in or carried to another folder; its text is for reading
                const head = (e.target as Element).closest(".moon-folder-out-head");
                if (e.button !== 0 || !e.isPrimary || !head || (e.target as Element).closest("button") || reduced) return;
                const { x, y, s, r } = sim.o;
                press.current = { id: e.pointerId, touch: e.pointerType === "touch", sx: e.clientX, sy: e.clientY, x: 0, h: 0, zone: { on: "paper", index: out.index }, kind: "held", r: 0, hold: 0, print: false, t: e.timeStamp, v: 0 };
                stage.current?.setPointerCapture(e.pointerId);
                stage.current?.setAttribute("data-hand", "held");
                dragged.current = true;
                grabAt(point(e), { x: x.x, y: y.x, s: s.x, r: r.x });
              }}
            >
              <header className="moon-folder-out-head">
                <h3 className="moon-folder-head-name">{out.paper.name}</h3>
                {out.paper.detail && <span className="moon-folder-out-detail">{out.paper.detail}</span>}
                <button type="button" className="moon-folder-return moon-target" onClick={putBack}>
                  Put back
                </button>
              </header>
              <div className="moon-folder-face-body">{out.paper.face ?? <span className="moon-folder-ruled" />}</div>
            </div>
          )}
        </div>
      </div>

      {(line !== null || accept) && (
        <p className="moon-folder-line" data-refused={refusal ? "" : undefined}>
          <span key={typeof line === "string" ? line : "caption"} className="moon-folder-line-text">
            {line}
          </span>
          {accept && (
            <button type="button" className="moon-folder-add moon-target" aria-label={`Add a file to ${name}`} onClick={() => input.current?.click()}>
              Add a file
            </button>
          )}
        </p>
      )}
      {accept && (
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={accept.join(",")}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) addFiles(files);
          }}
        />
      )}
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

/** How much light a sheet leaning `deg` towards you has lost. */
function shadeOf(deg: number) {
  const a = deg * rad;
  return clamp(0.24 * (1 - (0.76 * Math.cos(a) - 0.5 * Math.sin(a)) / 0.76), 0, 0.42);
}

/* ---------- a paper that isn't in a folder yet ---------- */

export type LoosePaperProps = {
  paper: FolderPaper;
  /** Called when it has gone into a folder: take it off the desk. */
  onFiled?: (paper: FolderPaper, folder: string) => void;
  /** The folder it goes to when it is pressed rather than carried. Default: the nearest one. */
  to?: string;
  /** Set its width here; it is 4:3. */
  className?: string;
};

/**
 * A paper lying on the page. Carry it over any `Folder` and that folder opens for it; let go and it falls in. Press it
 * (or Enter) and it files itself; the arrow keys pick which folder.
 */
export function LoosePaper({ paper, onFiled, to, className }: LoosePaperProps) {
  const reduced = !!useReducedMotion();
  const hint = useId();
  const home = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLButtonElement>(null);
  const [said, setSaid] = useState("");
  const turn = useMemo(() => ([...paper.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % 9) * 0.32 - 1.28, [paper.id]);
  const props = useRef({ paper, onFiled, to, reduced });
  props.current = { paper, onFiled, to, reduced };

  const sim = useRef({
    x: new Spring(0, 190, 23),
    y: new Spring(0, 190, 23),
    s: new Spring(1, 240, 27),
    r: new Spring(turn, 170, 13),
    mode: "home" as "home" | "held" | "filing",
    over: null as FolderApi | null,
    px: 0,
    py: 0,
    gx: 0,
    gy: 0,
    moved: 0,
    /** Seconds spent on the way in. A folder off screen never opens, so it doesn't wait for long. */
    wait: 0,
    raf: 0,
    last: 0,
  }).current;
  const press = useRef<{ id: number; sx: number; sy: number; hold: number; touch: boolean } | null>(null);
  const dragged = useRef(false);

  const all = () => [...folders].filter((f) => f.el.isConnected && !f.el.closest("[inert]"));
  const middle = () => {
    const r = home.current!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  };
  const nearest = (x: number, y: number) => all().sort((a, b) => a.distance(x, y) - b.distance(x, y))[0] ?? null;

  const aimAt = (f: FolderApi | null) => {
    if (f === sim.over) return;
    sim.over?.aim(false);
    f?.aim(true);
    sim.over = f;
  };

  const file = (f: FolderApi, pose: Pose) => {
    const { paper: p, onFiled: done } = props.current;
    const had = el.current === document.activeElement;
    const next = had ? [...document.querySelectorAll<HTMLElement>("[data-slot=moon-loose-paper]")].find((n) => n !== el.current) : null;
    flushSync(() => {
      f.insert(p, pose);
      done?.(p, f.name);
    });
    f.aim(false);
    sim.over = null;
    sim.mode = "home";
    for (const q of [sim.x, sim.y]) q.set(0);
    sim.s.set(1);
    sim.r.set(turn);
    if (had) (next ?? { focus: f.focus }).focus({ preventScroll: true });
  };

  const paint = () => {
    const b = el.current;
    if (!b) return;
    b.style.transform = `translate(${n2(sim.x.x)}px, ${n2(sim.y.x)}px) rotate(${n2(sim.r.x)}deg) scale(${sim.s.x.toFixed(4)})`;
    b.toggleAttribute("data-up", sim.mode !== "home");
  };

  const frame = (now: number) => {
    const dt = clamp((now - sim.last) / 1000, 0.001, 0.034);
    sim.last = now;
    const at = middle();
    const { x, y, s, r } = sim;
    const h = dt / 4;
    if (sim.mode === "held") {
      // close to a folder it comes up to the size of that folder's papers
      const f = sim.over ?? nearest(sim.px, sim.py);
      const d = f ? f.distance(sim.px, sim.py) : Infinity;
      const full = f ? (f.slot().u * SHEET.w) / at.w : 1;
      s.t = lerp(1.04, full, smooth(clamp(1 - d / 170, 0, 1)));
      const vx = (sim.px - sim.moved) / dt;
      sim.moved = sim.px;
      r.t = sim.over ? 0 : clamp(vx * 0.009, -9, 9);
      for (let i = 0; i < 4; i++) {
        s.step(h);
        r.step(h);
      }
      const a = r.x * rad;
      const nx = sim.px - at.x - (sim.gx * Math.cos(a) - sim.gy * Math.sin(a)) * s.x;
      const ny = sim.py - at.y - (sim.gx * Math.sin(a) + sim.gy * Math.cos(a)) * s.x;
      x.v = lerp(x.v, (nx - x.x) / dt, 0.4);
      y.v = lerp(y.v, (ny - y.x) / dt, 0.4);
      x.x = nx;
      y.x = ny;
    } else if (sim.mode === "filing" && sim.over) {
      const f = sim.over;
      const c = f.slot();
      const lip = f.clear();
      s.t = (c.u * SHEET.w) / at.w;
      x.t = c.x - at.x;
      y.t = c.y - (lip.open + 14) * c.u - at.y;
      r.t = 0;
      for (let i = 0; i < 4; i++) for (const q of [x, y, s, r]) q.step(h);
      const px = (at.x + x.x - c.x) / c.u;
      const py = (c.y - at.y - y.x) / c.u;
      sim.wait += dt;
      const ready = Math.abs(s.x / s.t - 1) < 0.025 && Math.abs(px) < 10 && py >= lip.now && py < lip.open + 40;
      if (ready || sim.wait > 1.4) {
        sim.raf = 0;
        file(f, { x: px, y: py, s: 1, r: r.x, vx: x.v / c.u, vy: -y.v / c.u, vr: r.v });
        return;
      }
    } else {
      x.t = y.t = 0;
      s.t = 1;
      r.t = turn;
      for (let i = 0; i < 4; i++) for (const q of [x, y, s, r]) q.step(h);
      if ([x.rest(0.1), y.rest(0.1), s.rest(0.001), r.rest(0.03)].every(Boolean)) {
        paint();
        sim.raf = 0;
        return;
      }
    }
    paint();
    sim.raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (sim.raf) return;
    sim.last = performance.now() - 16;
    sim.raf = requestAnimationFrame(frame);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(sim.raf);
      sim.raf = 0;
      sim.over?.aim(false);
    },
    [sim],
  );

  /** Into the folder by itself: pressed, not carried. */
  const send = () => {
    if (sim.mode === "filing") return;
    const at = middle();
    const f = sim.over ?? all().find((q) => q.name === props.current.to) ?? nearest(at.x, at.y);
    if (!f) return;
    if (reduced) return file(f, { x: 0, y: 0, s: 1, r: 0 });
    aimAt(f);
    sim.mode = "filing";
    sim.wait = 0;
    sim.x.k = sim.y.k = 95;
    sim.x.c = sim.y.c = 18;
    wake();
  };

  const pickUp = (x: number, y: number) => {
    const at = middle();
    const a = -sim.r.x * rad;
    const dx = (x - at.x - sim.x.x) / sim.s.x;
    const dy = (y - at.y - sim.y.x) / sim.s.x;
    sim.gx = dx * Math.cos(a) - dy * Math.sin(a);
    sim.gy = dx * Math.sin(a) + dy * Math.cos(a);
    sim.px = sim.moved = x;
    sim.py = y;
    sim.mode = "held";
    dragged.current = true;
    wake();
  };

  useEffect(() => {
    const b = el.current!;
    const stop = (e: TouchEvent) => sim.mode === "held" && e.cancelable && e.preventDefault();
    b.addEventListener("touchmove", stop, { passive: false });
    return () => b.removeEventListener("touchmove", stop);
  }, [sim]);

  const end = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.hold);
    el.current?.removeAttribute("data-press");
    if (sim.mode !== "held") return;
    if (sim.over && e.type === "pointerup") {
      if (reduced) return file(sim.over, { x: 0, y: 0, s: 1, r: 0 });
      sim.mode = "filing";
      sim.wait = 0;
      sim.x.k = sim.y.k = 210;
      sim.x.c = sim.y.c = 26;
    } else {
      aimAt(null);
      sim.mode = "home";
      sim.x.k = sim.y.k = 120;
      sim.x.c = sim.y.c = 19;
    }
    wake();
  };

  return (
    <div ref={home} className={cn("moon-loose", className)}>
      <button
        ref={el}
        type="button"
        data-slot="moon-loose-paper"
        className="moon-loose-paper"
        aria-describedby={hint}
        style={{ transform: `rotate(${n2(turn)}deg)` }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary || sim.mode === "filing") return;
          dragged.current = false;
          const { pointerId, clientX, clientY } = e;
          const touch = e.pointerType === "touch";
          press.current = { id: pointerId, sx: clientX, sy: clientY, touch, hold: 0 };
          el.current?.setAttribute("data-press", "");
          // still on its way home: caught where it is
          if (sim.raf && !touch) pickUp(clientX, clientY);
          if (touch)
            press.current.hold = window.setTimeout(() => {
              el.current?.setPointerCapture(pointerId);
              pickUp(clientX, clientY);
            }, 160);
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          if (sim.mode !== "held") {
            if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < (p.touch ? 9 : 4)) return;
            if (p.touch && Math.abs(e.clientY - p.sy) > Math.abs(e.clientX - p.sx)) return end(e);
            window.clearTimeout(p.hold);
            e.currentTarget.setPointerCapture(e.pointerId);
            pickUp(p.sx, p.sy);
          }
          sim.px = e.clientX;
          sim.py = e.clientY;
          aimAt(all().find((f) => f.distance(e.clientX, e.clientY) < 4) ?? null);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onClick={() => {
          if (dragged.current) return void (dragged.current = false);
          send();
        }}
        onBlur={() => sim.mode === "home" && aimAt(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && (sim.over || sim.mode !== "home")) {
            e.preventDefault();
            aimAt(null);
            sim.mode = "home";
            wake();
            return;
          }
          const by = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
          const list = all();
          if (!by || !list.length || sim.mode !== "home") return;
          e.preventDefault();
          const at = middle();
          const now = sim.over ? list.indexOf(sim.over) : list.indexOf(nearest(at.x, at.y)) - by;
          const f = list[(now + by + list.length) % list.length];
          aimAt(f);
          setSaid(`Over ${f.name}. Enter to file.`);
        }}
      >
        <span className="sr-only">
          {paper.name}
          {paper.detail ? `, ${paper.detail}` : ""}
        </span>
        <span aria-hidden className="moon-folder-face">
          <Face paper={paper} />
        </span>
      </button>
      <span id={hint} hidden>
        Loose paper. Enter files it{to ? ` in ${to}` : ""}; arrow keys pick a folder.
      </span>
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
