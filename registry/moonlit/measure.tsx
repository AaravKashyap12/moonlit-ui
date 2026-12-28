"use client";

import { NumberField } from "@base-ui/react/number-field";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./measure.css";

/*
 * Measure: typeset a paragraph by the corner.
 *
 * The page is ruled by hand, the way a scribe ruled one: two upright lines for
 * the width of the text, one line for every row of it. Take the corner where
 * they meet. Sideways sets the measure, up and down sets the leading, and the
 * words reflow on the ruling as it moves.
 *
 * The block always holds the same number of lines, and hangs from its first
 * baseline. So the corner is exactly (measure, leading), and it stays under
 * the hand whatever the words do. What doesn't fit goes over the page; its
 * first word waits at the foot, as catchwords did in old books.
 *
 * A pencilled loop rings the settings that suit this typeface at this size,
 * worked out from the type itself. Outside it the ruling is drawn with less
 * and less pressure. Let go and the crop marks are inked at the corners.
 *
 * The ruling is one canvas and one loop, which stops as soon as nothing moves.
 * The words are ordinary text throughout.
 */

export type MeasureValue = {
  /** Characters to the line, spaces included. */
  measure: number;
  /** Baseline to baseline, as a multiple of the type size: CSS line-height. */
  leading: number;
};

export type MeasureDetails = {
  /** The type size the text is shown at, px. */
  size: number;
  /** The width of the line, px, at that size. */
  width: number;
  /** Ready to put on the text: `{ maxWidth: "29.4em", lineHeight: 1.5 }`. */
  style: { maxWidth: string; lineHeight: number };
};

export type MeasurePlace = {
  measure: "short" | "easy" | "long";
  leading: "tight" | "easy" | "loose";
};

export type MeasureComfort = {
  /** Shortest and longest easy line, in characters. */
  measure: [number, number];
  /** Leading for the shortest and for the longest of them. */
  leading: [number, number];
};

export type MeasureProps = {
  /** The running text, as paragraphs. Give it enough to fill the block at its widest. */
  children: React.ReactNode;
  /** What is being set, for assistive tech: “Foreword”. */
  label: string;
  value?: MeasureValue;
  /** Where it starts. Left out, it starts at the easy setting for the typeface and the room there is. */
  defaultValue?: MeasureValue;
  onValueChange?: (value: MeasureValue, details: MeasureDetails) => void;
  /** Called when the corner comes to rest, or a number is entered. The one to save on. */
  onValueCommit?: (value: MeasureValue, details: MeasureDetails) => void;
  /** Characters. The longest is also limited by the room there is. */
  measureRange?: [number, number];
  leadingRange?: [number, number];
  /** How many lines the block holds. */
  lines?: number;
  /** The easy range. Worked out from the typeface and size unless given; false leaves it out. */
  comfort?: MeasureComfort | false;
  /** The small page: its heading and number, and whether the wren may sit on it. False for no page. */
  page?: { title?: React.ReactNode; folio?: React.ReactNode; wren?: boolean } | false;
  /** What a setting reads like, under the small page. */
  note?: (place: MeasurePlace, value: MeasureValue) => React.ReactNode;
  /** The number fields and the button under the block. */
  fields?: boolean;
  /** Typeface and size of the text. */
  textClassName?: string;
  className?: string;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Most of the change at once, then a long settle. */
const quiet = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3.4;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const prefersStill = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* what is easy to read                                                */
/* ------------------------------------------------------------------ */

type Type = {
  /** px */
  size: number;
  /** Average width of a character of this text, px. */
  ch: number;
  /** Heights as shares of the size. */
  xHeight: number;
  cap: number;
  ascent: number;
  descent: number;
};

type Range = { mid: number; half: number; lead: (measure: number) => number; slack: number };

/**
 * Longer lines need more leading, so the eye can find its way back; so do a
 * big x-height and small type. 45 to 75 characters is the usual advice for a
 * page. On a screen that can't hold that, the range slides down with it.
 */
function easyRange(type: Type, most: number, given?: MeasureComfort): Range {
  if (given) {
    const [a, b] = given.measure;
    const [c, d] = given.leading;
    const half = Math.max(1, (b - a) / 2);
    return { mid: (a + b) / 2, half, lead: (m) => c + ((m - a) / (b - a || 1)) * (d - c), slack: 0.13 };
  }
  const hi = Math.min(76, most * 0.985);
  const lo = Math.min(45, hi * 0.7);
  const base = 1.46 + (type.xHeight - 0.5) * 0.7 + clamp((16 - type.size) * 0.009, -0.16, 0.06);
  return { mid: (lo + hi) / 2, half: (hi - lo) / 2, lead: (m) => base + (m - 60) * 0.0068, slack: 0.15 };
}

/** How far a setting is from the middle of the range: 1 is on the loop. */
function distance(range: Range, v: MeasureValue) {
  const a = Math.abs(v.measure - range.mid) / range.half;
  const b = Math.abs(v.leading - range.lead(v.measure)) / range.slack;
  return (a ** 2.3 + b ** 2.3) ** (1 / 2.3);
}

function placeOf(range: Range, v: MeasureValue): MeasurePlace {
  const l = (v.leading - range.lead(clamp(v.measure, range.mid - range.half * 1.4, range.mid + range.half * 1.4))) / range.slack;
  return {
    measure: v.measure < range.mid - range.half ? "short" : v.measure > range.mid + range.half ? "long" : "easy",
    leading: l < -1 ? "tight" : l > 1 ? "loose" : "easy",
  };
}

const READS_LIKE: Record<MeasurePlace["measure"], Record<MeasurePlace["leading"], string>> = {
  short: { tight: "a newspaper", easy: "a guidebook", loose: "a poem" },
  easy: { tight: "a dictionary", easy: "a novel", loose: "a picture book" },
  long: { tight: "small print", easy: "a report", loose: "a first draft" },
};
const readsLike = (p: MeasurePlace) => `Reads like ${READS_LIKE[p.measure][p.leading]}`;

/* ------------------------------------------------------------------ */
/* the ruling                                                          */
/* ------------------------------------------------------------------ */

/** Room round the block for marks and for lines that run past their corners. */
const BLEED = 30;
/** How far ruled lines run past the corner. */
const PAST = 21;
const PAST_NARROW = 14;
/** Crop marks: how far from the corner they start, and how long they are. */
const GAP = 7;
/** The bracket stands this far off the corner, clear of descenders. */
const OFF = 8;

/** The tooth of the paper, as what it keeps back from a pencil: one tile, shared. */
let toothTile: HTMLCanvasElement | null = null;
function tooth() {
  if (toothTile) return toothTile;
  const n = 192;
  const rand = seeded(11);
  const field = (r: number, passes: number) => {
    let a = Float32Array.from({ length: n * n }, rand);
    for (let pass = 0; pass < passes; pass++) {
      const b = new Float32Array(n * n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let s = 0;
          for (let d = -r; d <= r; d++) s += pass % 2 ? a[((y + d + n) % n) * n + x] : a[y * n + ((x + d + n) % n)];
          b[y * n + x] = s;
        }
      a = b;
    }
    const mean = a.reduce((s, v) => s + v, 0) / a.length;
    const dev = Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length);
    return a.map((v) => (v - mean) / dev);
  };
  const grit = field(0, 0);
  const fine = field(1, 2);
  const broad = field(5, 4);
  const tile = document.createElement("canvas");
  tile.width = tile.height = n;
  const c = tile.getContext("2d")!;
  const image = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) image.data[i * 4 + 3] = 255 * smooth(-1.2, 2.2, fine[i] * 0.66 + grit[i] * 0.55 + broad[i] * 0.3);
  c.putImageData(image, 0, 0);
  toothTile = tile;
  return tile;
}

type Block = {
  /** Width of the line and depth from the first cap line to the last baseline, px. */
  w: number;
  h: number;
  /** Baselines, px from the top of the block. */
  first: number;
  step: number;
  lines: number;
  /** The type size against 16 px: the bracket is drawn to suit it. */
  scale: number;
};

type Ruling = ReturnType<typeof createRuling>;

/** Draws the ruling, the loop, the crop marks and the bracket. It knows nothing about words. */
function createRuling(canvas: HTMLCanvasElement, onFrame: (dt: number, now: number) => boolean) {
  const ctx = canvas.getContext("2d")!;
  const lead = document.createElement("canvas").getContext("2d")!;

  let width = 0;
  let height = 0;
  let past = PAST;
  let dpr = 1;
  let still = false;
  let visible = true;
  let colour = { ink: "#000", pencil: "#888" };

  let block: Block = { w: 0, h: 0, first: 0, step: 0, lines: 0, scale: 1 };
  let loop: Float32Array | null = null; // x, y pairs
  let word = 0; // width of the catchword, which the loop leaves room for
  /** How far the hand has pulled past a limit, px, already softened. */
  let pull = { x: 0, y: 0 };
  let bow = { x: 0, y: 0, vx: 0, vy: 0 };

  let press = 1; // pencil pressure, from how easy the setting is
  let pressTo = 1;
  let grip = 0; // 1 while the corner is held
  let near = 0; // 1 while the hand is over it
  let nearTo = 0;
  let held = false;
  let ringed = false;
  /** When each crop mark began to be inked: top left, top right, bottom left. */
  let inkedAt = [-Infinity, -Infinity, -Infinity];
  let lifted = 0; // 1 when the marks are only pencil

  let raf = 0;
  let last = 0;
  let ticking = false;
  let again = false;

  const X = new Float32Array(160);
  const Y = new Float32Array(160);
  const H = new Float32Array(160);
  let m = 0;

  function fill(c: CanvasRenderingContext2D, more = 0) {
    if (m < 2) return;
    c.beginPath();
    for (let side = 0; side < 2; side++)
      for (let s = 0; s < m; s++) {
        const i = side ? m - 1 - s : s;
        const a = Math.max(0, i - 1);
        const b = Math.min(m - 1, i + 1);
        const dx = X[b] - X[a];
        const dy = Y[b] - Y[a];
        const l = Math.hypot(dx, dy) || 1;
        const h = (H[i] + more) * (side ? -1 : 1);
        c.lineTo(X[i] - (dy / l) * h, Y[i] + (dx / l) * h);
      }
    c.closePath();
    c.fill();
  }

  /**
   * One line along a ruler: straight, a hair off true, pressed at the start and
   * running light, the pencil lifting as it leaves. `bend` bows it sideways.
   */
  function rule(x0: number, y0: number, x1: number, y1: number, weight: number, seed: number, bend = 0) {
    const rand = seeded(seed);
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    const tilt = (rand() - 0.5) * 0.7;
    const a = rand() * 6.28;
    const steps = 22;
    m = 0;
    for (let s = 0; s <= steps; s++) {
      const q = s / steps;
      const off = tilt * (q - 0.5) + bend * Math.sin(Math.PI * q);
      X[m] = x0 + (x1 - x0) * q + nx * off;
      Y[m] = y0 + (y1 - y0) * q + ny * off;
      const lift = smooth(0, 0.02, q) * (1 - 0.75 * smooth(0.94, 1, q));
      H[m] = (weight * (0.4 + 0.6 * lift) * (1.12 - 0.2 * smooth(0, 0.3, q) + 0.1 * Math.sin(a + q * 9))) / 2;
      m++;
    }
  }

  const fresh = (c: CanvasRenderingContext2D) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr);
  };

  function paint(now: number) {
    fresh(lead);
    const { w, first, step, lines, scale } = block;
    // rows sit where the browser puts the words: on whole pixels
    const row = (i: number) => Math.round(first + i * step);
    const h = row(lines - 1);
    if (!w) return false;
    let busy = false;
    const bx = bow.x;
    const by = bow.y;
    lead.fillStyle = colour.pencil;

    // the loop round the easy settings: on the paper, so the words are printed over it
    if (loop) {
      m = 0;
      const n = loop.length / 2;
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1);
        X[m] = loop[i * 2];
        Y[m] = loop[i * 2 + 1];
        H[m] = (0.5 + 0.75 * Math.sin(Math.PI * (0.12 + q * 0.8)) ** 2) * (0.35 + 0.65 * smooth(0, 0.06, q) * (1 - smooth(0.93, 1, q))) * 0.62;
        m++;
      }
      const tone = 0.62 + 0.38 * Math.max(grip, near * 0.6);
      lead.globalAlpha = 0.26 * tone;
      fill(lead, 0.5);
      lead.globalAlpha = 0.95 * tone;
      fill(lead);
      lead.globalCompositeOperation = "destination-out";
      lead.globalAlpha = 0.8;
      lead.fillRect(-BLEED, -BLEED, w + BLEED + 3, h + BLEED + 5);
      if (word) {
        lead.globalAlpha = 0.55;
        const from = h + 8 * scale;
        for (const d of [0, 1.5, 3, 4.5]) lead.fillRect(w - 34 - word + d, from + d, word + 20 - d * 2, 29 * scale - d * 2);
      }
      lead.globalCompositeOperation = "source-over";
    }

    // a row for every line of text
    const firm = 0.3 + 0.7 * press;
    const rows = 0.42 + 0.34 * grip;
    for (let i = 0; i < lines; i++) {
      const y = row(i);
      const foot = i === lines - 1;
      const rand = seeded(90 + i * 13);
      const a = -past + 1 + rand() * 2.4;
      const b = w + 9 + rand() * 9;
      rule(
        a,
        y + 0.5 + (foot ? by : 0),
        foot ? w + past + bx : b + bx * (i / lines),
        y + 0.5 + (foot ? by : 0),
        foot ? 1.05 * firm : 0.8 * firm,
        40 + i * 7,
        0,
      );
      lead.globalAlpha = (foot ? 0.5 + 0.4 * grip : rows) * (0.42 + 0.58 * press);
      fill(lead);
    }
    // the line it all hangs from, and the two that bound it
    lead.globalAlpha = (0.42 + 0.3 * grip) * (0.42 + 0.58 * press);
    rule(-past, 0, w + past - 3, 0, 0.85 * firm, 5);
    fill(lead);
    lead.globalAlpha = 0.6 + 0.2 * grip;
    rule(0, -past - 3, 0, h + past, 0.95, 8);
    fill(lead);
    lead.globalAlpha = (0.62 + 0.38 * grip) * (0.42 + 0.58 * press);
    rule(w, -past, w + bx, h + past + 4 + by, 1.1 * firm, 21, bx * -0.24);
    fill(lead);

    // the paper keeps some of it back: more when the pencil is barely touching
    lead.setTransform(1, 0, 0, 1, 0, 0);
    lead.globalCompositeOperation = "destination-out";
    lead.globalAlpha = 0.86;
    lead.fillStyle = lead.createPattern(tooth(), "repeat")!;
    lead.fillRect(0, 0, lead.canvas.width, lead.canvas.height);

    fresh(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lead.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr);
    ctx.fillStyle = colour.ink;

    // crop marks at the other three corners, inked when the hand has gone
    const corners = [
      [0, 0, -1, -1],
      [w, 0, 1, -1],
      [0, h, -1, 1],
    ];
    corners.forEach(([cx, cy, sx, sy], k) => {
      const t = (now - inkedAt[k]) / 780;
      const drawn = held ? 0 : t >= 1 ? 1 : quiet(t);
      if (drawn < 1 && !held) busy = true;
      const tone = held ? 1 - lifted : Math.max(drawn, 1 - lifted);
      if (tone <= 0.004) return;
      ctx.globalAlpha = tone * 0.92;
      for (const side of [0, 1]) {
        const len = (past - GAP + 1) * (0.55 + 0.45 * tone);
        m = 0;
        for (let s = 0; s <= 5; s++) {
          const d = GAP + (len * s) / 5;
          X[m] = cx + (side ? sx * d : 0);
          Y[m] = cy + (side ? 0 : sy * d);
          H[m] = (0.62 + 0.42 * Math.sin(Math.PI * (0.2 + 0.6 * (s / 5)))) * 0.56;
          m++;
        }
        fill(ctx);
      }
    });

    // where the ruler was set: a prick in the margin for every row, as scribes made with an awl
    ctx.fillStyle = colour.pencil;
    for (let i = 0; i < lines; i++) {
      const rand = seeded(700 + i * 31);
      ctx.globalAlpha = 0.75 + rand() * 0.25;
      ctx.beginPath();
      ctx.arc(-past - 1 + (rand() - 0.5) * 0.9, row(i) + 0.4 + (rand() - 0.5) * 0.7, 0.85 + rand() * 0.3, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = colour.ink;

    // the bracket: a pen stroke that swells into the corner
    const arm = 26 * scale + 9 * near * (1 - 0.7 * grip);
    const off = (OFF - 2.4 * grip) * scale;
    const cx = w + bx + off;
    const cy = h + by + off;
    const r = 2.2;
    m = 0;
    const put = (x: number, y: number, h2: number) => {
      X[m] = x;
      Y[m] = y;
      H[m] = h2 / 2;
      m++;
    };
    const full = 2.6 * Math.sqrt(scale) + 0.6 * grip;
    for (let s = 0; s <= 12; s++) {
      const q = s / 12;
      put(cx - 0.9 * (1 - q) ** 2, cy - arm + (arm - r) * q, 0.55 + (full - 0.55) * smooth(0.02, 0.94, q));
    }
    for (let s = 1; s < 5; s++) {
      const a = (s / 5) * (Math.PI / 2);
      put(cx - r + r * Math.cos(a), cy - r + r * Math.sin(a), full);
    }
    for (let s = 0; s <= 12; s++) {
      const q = s / 12;
      put(cx - r - (arm * 1.08 - r) * q, cy - 1.1 * q ** 2, full * 0.86 - (full * 0.86 - 0.5) * smooth(0.04, 0.98, q));
    }
    ctx.globalAlpha = 1;
    fill(ctx);
    if (ringed) {
      ctx.strokeStyle = colour.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 11, cy - 11, 27, 27, 7);
      ctx.stroke();
    }
    return busy;
  }

  function tick(now: number) {
    raf = 0;
    ticking = true;
    again = false;
    const dt = clamp((now - last) / 1000, 0.001, 0.04);
    last = now;
    let busy = onFrame(dt, now);
    const ease = (from: number, to: number, rate: number) => {
      const next = still ? to : from + (to - from) * (1 - Math.exp(-dt * rate));
      if (Math.abs(to - next) < 0.004) return to;
      busy = true;
      return next;
    };
    press = ease(press, pressTo, 9);
    grip = ease(grip, held ? 1 : 0, held ? 26 : 5);
    lifted = ease(lifted, held ? 1 : 0, held ? 20 : 3);
    near = ease(near, nearTo, nearTo ? 11 : 6);
    if (pull.x || pull.y || bow.x || bow.y || bow.vx || bow.vy) {
      if (held || still) bow = { x: pull.x, y: pull.y, vx: 0, vy: 0 };
      else {
        const n = Math.max(1, Math.ceil(dt / 0.006));
        for (let i = 0; i < n; i++) {
          const h = dt / n;
          bow.vx += ((pull.x - bow.x) * 260 - bow.vx * 17) * h;
          bow.vy += ((pull.y - bow.y) * 260 - bow.vy * 17) * h;
          bow.x += bow.vx * h;
          bow.y += bow.vy * h;
        }
        if (!pull.x && !pull.y && Math.hypot(bow.x, bow.y) < 0.05 && Math.hypot(bow.vx, bow.vy) < 1) bow = { x: 0, y: 0, vx: 0, vy: 0 };
        else busy = true;
      }
    }
    if (paint(now)) busy = true;
    ticking = false;
    if ((busy || again) && visible) raf = requestAnimationFrame(tick);
  }

  function wake() {
    if (ticking) again = true;
    if (raf || ticking || !visible || !width) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(tick);
  }
  /** Draws straight away, for a change that must not be a frame behind the words. */
  function flush() {
    if (ticking || !width || !visible) return;
    cancelAnimationFrame(raf);
    raf = 0;
    const t = performance.now();
    if (t - last > 60) last = t - 16;
    tick(t);
  }
  function readColours() {
    const s = getComputedStyle(canvas);
    colour = { ink: s.color, pencil: s.borderTopColor };
  }

  return {
    wake,
    flush,
    bow: () => bow,
    /** `right` is the room beside the block, so the drawing never widens the page. */
    resize(w: number, h: number, ratio: number, right: number) {
      const full = w + BLEED + clamp(Math.floor(right), 0, BLEED);
      if (w === width && h === height && ratio === dpr && canvas.width === Math.round(full * ratio)) return;
      width = w;
      height = h;
      past = w < 420 ? PAST_NARROW : PAST;
      dpr = ratio;
      canvas.style.width = `${full}px`;
      canvas.style.height = `${h + BLEED * 2}px`;
      for (const c of [canvas, lead.canvas]) {
        c.width = Math.round(full * dpr);
        c.height = Math.round((h + BLEED * 2) * dpr);
      }
      readColours();
    },
    recolour() {
      readColours();
      flush();
    },
    setBlock(next: Block) {
      block = next;
    },
    /** The loop is an oval in settings: longer lines sit lower, so on paper it leans. */
    setLoop(next: ((t: number) => [number, number]) | null) {
      if (!next) return void (loop = null);
      const n = 120;
      loop = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const [x, y] = next(i / (n - 1));
        loop[i * 2] = x;
        loop[i * 2 + 1] = y;
      }
    },
    setWord(next: number) {
      word = next;
    },
    setPress(next: number, now = false) {
      pressTo = next;
      if (now) press = next;
    },
    setPull(x: number, y: number) {
      pull = { x, y };
    },
    setHeld(next: boolean) {
      if (held === next) return;
      held = next;
      if (!next) {
        const t = performance.now();
        inkedAt = still ? [-Infinity, -Infinity, -Infinity] : [t + 60, t + 170, t + 280];
      }
      wake();
    },
    setNear(next: boolean) {
      nearTo = next ? 1 : 0;
      wake();
    },
    setRing(next: boolean) {
      ringed = next;
      wake();
    },
    setStill(next: boolean) {
      still = next;
      wake();
    },
    setVisible(next: boolean) {
      visible = next;
      if (next) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    destroy() {
      visible = false;
      cancelAnimationFrame(raf);
    },
  };
}

/* ------------------------------------------------------------------ */
/* the words                                                           */
/* ------------------------------------------------------------------ */

type Word = { node: Text; from: number; to: number };

/** Every word of the text, in order, so the one at a given place can be found quickly. */
function wordsOf(el: HTMLElement) {
  const out: Word[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null)
    for (const w of n.data.matchAll(/\S+/g)) out.push({ node: n, from: w.index, to: w.index + w[0].length });
  return out;
}

/** The typeface as it is actually rendered: average character, x-height, cap height. */
function readType(el: HTMLElement): Type {
  const s = getComputedStyle(el);
  const size = parseFloat(s.fontSize) || 16;
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;text-indent:0";
  probe.textContent = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 900) || "The quick brown fox jumps over the lazy dog";
  el.append(probe);
  const ch = probe.offsetWidth / probe.textContent.length;
  probe.remove();
  const c = document.createElement("canvas").getContext("2d")!;
  c.font = `${s.fontStyle} ${s.fontWeight} 200px ${s.fontFamily}`;
  const box = c.measureText("x");
  return {
    size,
    ch: ch || size * 0.48,
    xHeight: box.actualBoundingBoxAscent / 200,
    cap: Math.round((c.measureText("H").actualBoundingBoxAscent / 200) * size) / size,
    // browsers round these to whole px before they centre a line in its leading
    ascent: Math.round((box.fontBoundingBoxAscent / 200) * size) / size,
    descent: Math.round((box.fontBoundingBoxDescent / 200) * size) / size,
  };
}

/** A wren, for the top edge of the small page. */
function Wren() {
  return (
    <svg viewBox="0 0 26 23" aria-hidden className="moon-measure-wren-ink">
      <path
        fill="currentColor"
        d="M.9 8.1C2.4 7.2 3.2 7 4 6.5 4.8 4.5 6.9 3.8 8.8 4.5c2.2.8 3.8 2.1 6.2 3 2 .8 3.4.5 4.3-1.1L21.6 1c.4-.6 2.4-.1 2.3.8l-1.8 7.4C21.3 13 18 16.9 13.2 17 8.4 17.1 5.1 14.2 4.5 10.4 4.2 9.6 3.4 8.9.9 8.1Z"
      />
      <path className="moon-measure-wren-wing" fill="currentColor" d="M10.6 9.4C11.4 4.6 14.4.6 18.6-1.4c.4 4.6-1 8.8-3.6 11.6Z" />
      <path fill="none" stroke="var(--measure-paper)" strokeWidth="0.9" strokeLinecap="round" d="M10.6 10.2c1.4 3 4.4 4.2 8 2.6M13 9.7c1.4 1.5 3.4 2 5.4 1.2" />
      <circle cx="6.8" cy="7.1" r="0.75" fill="var(--measure-paper)" />
      <path fill="none" stroke="currentColor" strokeWidth="0.95" strokeLinecap="round" d="M11.6 16.6 11.1 21.6M14.6 16.4l.2 5.2M9.4 21.8h2.6M13.1 21.8h2.6" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* the component                                                       */
/* ------------------------------------------------------------------ */

type Gesture = {
  id: number;
  axis: "both" | "x" | "y";
  /** From the corner to the point that was taken. */
  dx: number;
  dy: number;
  x0: number;
  y0: number;
  from: MeasureValue;
  trail: { x: number; y: number; t: number }[];
  moved: boolean;
};

/** What the corner is doing when no hand is on it. */
type Travel = { x: number; y: number; vx: number; vy: number; rate: number; thrown: boolean };

/** The text's type unless `textClassName` says otherwise. */
const TYPE = "text-base tracking-[-0.006em]";
const DEFAULT: MeasureValue = { measure: 60, leading: 1.5 };
/** The small page: its true width and height in text px (at least), and its margins. */
const PAGE = { w: 760, h: 1070, top: 92, foot: 108 };

const same = (a: MeasureValue, b: MeasureValue) => a.measure === b.measure && Math.abs(a.leading - b.leading) < 0.0005;
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Sets the measure and leading of a real paragraph by its corner, with exact
 * fields underneath and the whole page beside it. Returns both numbers and the
 * CSS that sets them.
 */
export function Measure({
  children,
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  measureRange = [22, 84],
  leadingRange = [1.1, 1.9],
  lines = 10,
  comfort,
  page,
  note = readsLike,
  fields = true,
  textClassName,
  className,
}: MeasureProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue ?? DEFAULT);
  const now = value ?? inner;
  const [least, most] = measureRange;
  const [tightest, loosest] = leadingRange;

  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLDivElement>(null);
  const smallText = useRef<HTMLDivElement>(null);
  const wren = useRef<HTMLSpanElement>(null);
  const catchword = useRef<HTMLSpanElement>(null);
  const footWidth = useRef(0);
  const easyLabel = useRef<HTMLSpanElement>(null);
  const measureInput = useRef<HTMLInputElement>(null);
  const leadingInput = useRef<HTMLInputElement>(null);

  const ruling = useRef<Ruling | null>(null);
  const type = useRef<Type>({ size: 16, ch: 7.7, xHeight: 0.54, cap: 0.72, ascent: 0.97, descent: 0.24 });
  const words = useRef<Word[]>([]);
  const range = useRef<Range>(easyRange(type.current, most));
  /** Where the corner is, px from the top left of the block. */
  const at = useRef({ x: 0, y: 0 });
  const travel = useRef<Travel | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const sent = useRef(now);
  const count = useRef(lines);
  const room = useRef(Infinity);
  const longest = useRef(0);
  /** The true width of the small page, in text px: a bigger sheet where there's room for longer lines. */
  const pageWidth = useRef(PAGE.w);
  /** A hand has set it, so it no longer follows the room. */
  const settled = useRef(false);
  /** Where the loop's name is written. */
  const shoulder = useRef({ x: 0, y: 0 });
  /** The wren, along the top edge of the small page (0–1). `t` runs 0–1 through a hop. */
  const bird = useRef({ x: -1, to: -1, from: 0, next: 0, t: 1, wait: 0, faces: -1, look: 0 });

  /** A close guess for the server and the first paint. After that the drawing sets these itself. */
  const [before] = useState(
    () =>
      ({
        "--w": `min(100%, ${now.measure * 0.46}em)`,
        "--h": `${16 * (0.73 + (lines - 1) * now.leading)}px`,
        "--step": `${now.leading}em`,
        "--lines": lines,
        "--deepest": `${16 * (0.73 + (lines - 1) * loosest)}px`,
      }) as React.CSSProperties,
  );
  const [held, setHeld] = useState(false);
  const [place, setPlace] = useState<MeasurePlace>({ measure: "easy", leading: "easy" });
  const [told, setTold] = useState("");
  /** The longest line there is room for, in characters. */
  const [fits, setFits] = useState(most);
  const [stuck, setStuck] = useState<string | null>(null);

  const latest = useRef({ onValueChange, onValueCommit, now, value, least, most, tightest, loosest, comfort, lines });
  latest.current = { onValueChange, onValueCommit, now, value, least, most, tightest, loosest, comfort, lines };

  /* ---- between settings and px ---- */

  const widthOf = (v: MeasureValue) => clamp(v.measure * type.current.ch, 40, room.current);
  const depthOf = (v: MeasureValue) => type.current.size * (type.current.cap + (count.current - 1) * v.leading);
  const leadingAt = (y: number) => (y / type.current.size - type.current.cap) / (count.current - 1);
  const detailsOf = (v: MeasureValue): MeasureDetails => {
    const { size, ch } = type.current;
    return { size, width: Math.round(v.measure * ch * 10) / 10, style: { maxWidth: `${round2((v.measure * ch) / size)}em`, lineHeight: v.leading } };
  };

  /** The middle of the easy range, a little to the long side. */
  const best = (): MeasureValue => {
    const m = clamp(Math.round(range.current.mid + range.current.half * 0.1), least, most);
    return { measure: m, leading: clamp(Math.round(range.current.lead(m) * 20) / 20, tightest, loosest) };
  };

  /** Puts the words, the ruling and the small page where the corner is. */
  const lay = useCallback(() => {
    const el = text.current;
    const box = field.current;
    const r = ruling.current;
    if (!el || !box || !r) return;
    const t = type.current;
    const { x, y } = at.current;
    const leading = leadingAt(y);
    const step = leading * t.size;
    box.style.setProperty("--w", `${x}px`);
    box.style.setProperty("--h", `${y}px`);
    box.style.setProperty("--step", `${step}px`);
    // the first line hangs from its caps, so its baseline never moves (browsers floor the half-leading above it)
    const up = t.size * t.ascent + Math.floor((step - t.size * (t.ascent + t.descent)) / 2);
    box.style.setProperty("--rise", `${Math.round(t.size * t.cap - up)}px`);
    box.style.setProperty("--lines", String(count.current));
    r.setBlock({ w: x, h: y, first: t.size * t.cap, step, lines: count.current, scale: clamp(t.size / 16, 0.62, 1.3) });
    const v = { measure: x / t.ch, leading };
    const l = latest.current;
    r.setPress(l.comfort === false ? 1 : 1 - smooth(0.96, 1.7, distance(range.current, v)));
    // a line set for a bigger screen than this one is judged by that screen
    const beyond = !gesture.current && !travel.current && l.now.measure * t.ch > room.current + 1;
    setPlace((p) => {
      const n = beyond ? placeOf(easyRange(t, 999, l.comfort || undefined), l.now) : placeOf(range.current, v);
      return p.measure === n.measure && p.leading === n.leading ? p : n;
    });

    easyLabel.current?.toggleAttribute("data-covered", x + 14 > shoulder.current.x && y > shoulder.current.y - 26);

    // the first word that went over the page
    const scale = box.getBoundingClientRect().width / (box.offsetWidth || 1) || 1;
    const top = el.getBoundingClientRect().top;
    const edge = top + step * count.current * scale;
    const list = words.current;
    const span = document.createRange();
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      span.setStart(list[mid].node, list[mid].from);
      span.setEnd(list[mid].node, list[mid].from + 1);
      const b = span.getBoundingClientRect();
      if (b.top + b.height / 2 > edge) hi = mid;
      else lo = mid + 1;
    }
    const over = list[lo];
    const foot = catchword.current!;
    const next = over ? over.node.data.slice(over.from, over.to) : "";
    if (foot.textContent !== next) {
      foot.textContent = next;
      footWidth.current = foot.offsetWidth;
    }
    r.setWord(footWidth.current);
    setStuck(longest.current > x + 0.5 && over ? longWord(list, x, span, scale) : null);

    // the same setting on the whole page
    const pg = small.current;
    const inner = smallText.current;
    if (pg && inner) {
      // where the block has run out of room, the page still has it
      const across = beyond ? Math.min(l.now.measure * t.ch, pageWidth.current - 60) : x;
      const inside = (pageWidth.current - across) * 0.46;
      pg.style.setProperty("--w", `${across}px`);
      pg.style.setProperty("--step", `${step}px`);
      pg.style.setProperty("--in", `${inside}px`);
      const head = inner.offsetTop;
      const rows = Math.floor(((pageWidth.current * PAGE.h) / PAGE.w - PAGE.foot - head) / step);
      pg.style.setProperty("--depth", `${rows * step}px`);
      // the wren sits on the top edge, over the end of the lines
      bird.current.to = clamp((inside + across) / pageWidth.current, 0.1, 0.9);
    }
  }, []);

  const emit = useCallback((v: MeasureValue) => {
    settled.current = true;
    if (same(v, sent.current)) return;
    sent.current = v;
    setInner(v);
    latest.current.onValueChange?.(v, detailsOf(v));
  }, []);

  /** The setting nearest to where the corner is. */
  const read = (): MeasureValue => {
    const l = latest.current;
    const top = Math.min(l.most, Math.floor(room.current / type.current.ch + 0.001));
    return {
      measure: clamp(Math.round(at.current.x / type.current.ch), l.least, top),
      leading: clamp(round2(leadingAt(at.current.y)), l.tightest, l.loosest),
    };
  };

  const commit = useCallback((v: MeasureValue) => {
    latest.current.onValueCommit?.(v, detailsOf(v));
  }, []);

  /** Sends the corner to a setting: at once, or at its own pace. */
  const go = useCallback(
    (v: MeasureValue, how: "now" | "travel") => {
      const x = widthOf(v);
      const y = depthOf(v);
      if (how === "now" || prefersStill() || !ruling.current) {
        travel.current = null;
        at.current = { x, y };
        lay();
        ruling.current?.flush();
        return;
      }
      const t = travel.current;
      travel.current = { x, y, vx: t?.vx ?? 0, vy: t?.vy ?? 0, rate: 7.4, thrown: false };
      ruling.current.wake();
    },
    [lay],
  );

  /** One step of everything that moves by itself. Returns whether to keep going. */
  function frame(dt: number) {
    let busy = false;
    const t = travel.current;
    if (t) {
      // critically damped: it keeps the speed it was given and never overruns
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        t.vx += (t.rate * t.rate * (t.x - at.current.x) - 2 * t.rate * t.vx) * h;
        t.vy += (t.rate * t.rate * (t.y - at.current.y) - 2 * t.rate * t.vy) * h;
        at.current.x += t.vx * h;
        at.current.y += t.vy * h;
      }
      if (Math.hypot(t.x - at.current.x, t.y - at.current.y) < 0.08 && Math.hypot(t.vx, t.vy) < 2) {
        at.current = { x: t.x, y: t.y };
        travel.current = null;
        lay();
        if (t.thrown) {
          const v = read();
          emit(v);
          commit(v);
          // someone else holds the value, and kept it
          const held = latest.current.value;
          if (held) requestAnimationFrame(() => latest.current.value && !same(latest.current.value, v) && go(latest.current.value, "travel"));
        }
      } else {
        busy = true;
        lay();
        if (t.thrown) emit(read());
      }
    }

    // the wren follows in hops, and settles last
    const b = bird.current;
    const el = wren.current;
    if (el && b.to >= 0) {
      const HOP = 0.115; // of the page's width: about its own length
      if (b.x < 0 || prefersStill()) Object.assign(b, { x: b.to, t: 1, wait: 0, look: 0, faces: -1 });
      else if (b.t < 1) {
        b.t = Math.min(1, b.t + dt / 0.19);
        b.x = b.from + (b.next - b.from) * (1 - (1 - b.t) ** 1.5);
        if (b.t === 1) {
          b.wait = 0.07 + 0.09 * Math.abs(Math.sin(b.x * 37));
          b.look = 0.5;
        }
        busy = true;
      } else if (Math.abs(b.to - b.x) > (travel.current || gesture.current ? 0.05 : 0.012)) {
        b.wait -= dt;
        if (b.wait <= 0) {
          const d = b.to - b.x;
          b.from = b.x;
          b.next = b.x + (Math.abs(d) > HOP * 1.4 ? Math.sign(d) * HOP : d);
          b.t = 0;
          b.faces = Math.sign(d);
        }
        busy = true;
      } else if (b.look > 0) {
        // there: a moment, and it turns back to the page
        b.look -= dt;
        if (b.look <= 0) b.faces = -1;
        busy = true;
      }
      const up = Math.sin(Math.PI * b.t);
      el.style.setProperty("--x", `${b.x * 100}%`);
      el.style.setProperty("--up", `${-7.5 * up}px`);
      el.style.setProperty("--faces", String(-b.faces));
      el.toggleAttribute("data-hop", b.t < 1);
    }
    return busy;
  }
  const frameRef = useRef(frame);
  frameRef.current = frame;

  /* ---- measuring ---- */

  const fit = useCallback(() => {
    const box = field.current;
    const el = text.current;
    const r = ruling.current;
    if (!box || !el || !r || !box.offsetWidth) return;
    const t = (type.current = readType(el));
    const l = latest.current;
    const free = box.offsetWidth - parseFloat(getComputedStyle(box).getPropertyValue("--measure-spare") || "16");
    room.current = Math.min(free, l.most * t.ch);
    const top = Math.floor(room.current / t.ch + 0.001);
    setFits(top);
    pageWidth.current = Math.max(PAGE.w, room.current + 130);
    small.current?.style.setProperty("--true", String(pageWidth.current));
    words.current = wordsOf(el);
    // a short text fills fewer lines: never show an empty one
    box.style.setProperty("--w", `${room.current}px`);
    box.style.setProperty("--step", `${t.size * 1.5}px`);
    count.current = clamp(
      Math.floor(el.firstElementChild!.getBoundingClientRect().height / ((box.getBoundingClientRect().width / box.offsetWidth) * t.size * 1.5) + 0.05),
      2,
      l.lines,
    );
    const span = document.createRange();
    longest.current = words.current.reduce((n, w) => {
      if (w.to - w.from < 8) return n;
      span.setStart(w.node, w.from);
      span.setEnd(w.node, w.to);
      return Math.max(n, span.getBoundingClientRect().width / (box.getBoundingClientRect().width / box.offsetWidth));
    }, 0);
    range.current = easyRange(t, top, l.comfort || undefined);
    const deepest = t.size * (t.cap + (count.current - 1) * l.loosest);
    box.style.setProperty("--deepest", `${deepest}px`);
    r.resize(
      box.offsetWidth,
      deepest + 40,
      Math.min(window.devicePixelRatio || 1, 2.5),
      document.documentElement.clientWidth - box.getBoundingClientRect().right,
    );
    const g = range.current;
    r.setLoop(
      l.comfort === false
        ? null
        : (q) => {
            // an oval drawn in one go, starting at the top and running a little past its start
            const a = -1.9 + q * (Math.PI * 2 + 0.42);
            const drift = 0.975 + 0.05 * q + 0.012 * Math.sin(a * 3 + 1);
            const c = Math.cos(a);
            const s = Math.sin(a);
            const mm = g.mid + g.half * drift * Math.sign(c) * Math.abs(c) ** (2 / 2.3);
            const ll = g.lead(mm) + g.slack * drift * Math.sign(s) * Math.abs(s) ** (2 / 2.3);
            return [mm * t.ch, t.size * (t.cap + (count.current - 1) * ll)];
          },
    );
    if (easyLabel.current) {
      // over the loop's right shoulder, or as near to it as the room allows
      const m = Math.min(g.mid + g.half * 0.36, (box.offsetWidth - easyLabel.current.offsetWidth) / t.ch);
      const up = (count.current - 1) * t.size;
      shoulder.current = { x: m * t.ch, y: t.size * t.cap + up * (g.lead(m) - g.slack * 0.95) };
      easyLabel.current.style.transform = `translate(${shoulder.current.x}px, ${shoulder.current.y - 20}px) rotate(${Math.atan((g.lead(1) - g.lead(0)) * (up / t.ch))}rad)`;
    }
    travel.current = null;
    if (!settled.current && !l.value && !defaultValue) {
      sent.current = l.now = best();
      setInner(l.now);
    }
    const v = l.now;
    if (!gesture.current) at.current = { x: widthOf(v), y: depthOf(v) };
    bird.current.x = -1;
    catchword.current!.textContent = "";
    lay();
    r.setPress(l.comfort === false ? 1 : 1 - smooth(0.96, 1.7, distance(g, v)), true);
    r.flush();
  }, [lay]);

  useIsoLayoutEffect(() => {
    const el = canvas.current!;
    const box = field.current!;
    const r = createRuling(el, (dt) => frameRef.current(dt));
    ruling.current = r;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => r.setStill(motion.matches);
    still();
    motion.addEventListener("change", still);
    fit();
    let wide = box.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (box.offsetWidth === wide) return;
      wide = box.offsetWidth;
      fit();
    });
    ro.observe(box);
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    const io = new IntersectionObserver(([e]) => r.setVisible(e.isIntersecting));
    io.observe(box);
    // ink and pencil are read from CSS, so they're read again when a theme class above changes
    const mo = new MutationObserver(() => r.recolour());
    for (let up: HTMLElement | null = el; up; up = up.parentElement) mo.observe(up, { attributes: true, attributeFilter: ["class", "data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => r.recolour();
    scheme.addEventListener("change", recolour);
    return () => {
      live = false;
      motion.removeEventListener("change", still);
      scheme.removeEventListener("change", recolour);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      r.destroy();
      ruling.current = null;
    };
  }, [fit]);

  // another text, typeface or range: measure again. Paragraphs written inline are new every render, so go by what they say
  const setup = useRef("");
  useIsoLayoutEffect(() => {
    const easy = comfort === false ? "none" : comfort ? [...comfort.measure, ...comfort.leading] : "";
    const key = [least, most, tightest, loosest, lines, easy, textClassName, text.current?.textContent].join("|");
    if (key === setup.current) return;
    const first = !setup.current;
    setup.current = key;
    if (!first) fit();
  });

  // a value from outside: the corner goes there by itself
  useEffect(() => {
    if (same(now, sent.current) || gesture.current) return;
    sent.current = now;
    go(now, "travel");
  }, [now, go]);

  /* ---- the hand ---- */

  const point = (e: { clientX: number; clientY: number }) => {
    const b = field.current!.getBoundingClientRect();
    const s = b.width / (field.current!.offsetWidth || 1) || 1;
    return { x: (e.clientX - b.left) / s, y: (e.clientY - b.top) / s };
  };

  const approach = (near: boolean) => {
    ruling.current?.setNear(near);
    root.current?.toggleAttribute("data-near", near);
  };

  const take = (axis: Gesture["axis"]) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || gesture.current) return;
    const p = point(e);
    travel.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      id: e.pointerId,
      axis,
      dx: p.x - at.current.x,
      dy: p.y - at.current.y,
      x0: p.x,
      y0: p.y,
      from: read(),
      trail: [{ ...at.current, t: e.timeStamp }],
      moved: false,
    };
    setHeld(true);
    ruling.current?.setHeld(true);
    if (axis === "both") measureInput.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    e.preventDefault();
  };

  /** Past a limit the block stays put, and the ruling gives a little. */
  const give = (over: number) => (over ? Math.sign(over) * 15 * (1 - Math.exp(-Math.abs(over) / 46)) : 0);

  const drag = (e: React.PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e);
    if (!g.moved && Math.hypot(p.x - g.x0, p.y - g.y0) < 1) return;
    g.moved = true;
    const l = latest.current;
    let axis = g.axis;
    if (axis === "both" && e.shiftKey) axis = Math.abs(p.x - g.x0) > Math.abs(p.y - g.y0) ? "x" : "y";
    const x = axis === "y" ? widthOf(g.from) : p.x - g.dx;
    const y = axis === "x" ? depthOf(g.from) : p.y - g.dy;
    const loX = l.least * type.current.ch;
    const loY = depthOf({ measure: 0, leading: l.tightest });
    const hiY = depthOf({ measure: 0, leading: l.loosest });
    at.current = { x: clamp(x, loX, room.current), y: clamp(y, loY, hiY) };
    ruling.current?.setPull(give(x - at.current.x), give(y - at.current.y));
    lay();
    emit(read());
    g.trail.push({ ...at.current, t: e.timeStamp });
    if (g.trail.length > 8) g.trail.shift();
    ruling.current?.flush();
  };

  const release = (e: React.PointerEvent<HTMLElement>, back = false) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    setHeld(false);
    const r = ruling.current;
    r?.setPull(0, 0);
    r?.setHeld(false);
    if (back) {
      emit(g.from);
      go(g.from, "travel");
      return;
    }
    if (!g.moved) return;
    // it keeps some of the speed it was let go with, then lands on a whole setting
    const recent = g.trail.filter((s) => e.timeStamp - s.t < 90);
    const a = recent[0];
    const z = recent.at(-1);
    let vx = 0;
    let vy = 0;
    if (a && z && z.t - a.t > 8 && !prefersStill()) {
      vx = ((z.x - a.x) / (z.t - a.t)) * 1000;
      vy = ((z.y - a.y) / (z.t - a.t)) * 1000;
    }
    if (Math.hypot(vx, vy) < 340) vx = vy = 0;
    const rate = 11;
    const l = latest.current;
    const landing = {
      measure: clamp(Math.round((at.current.x + vx / rate) / type.current.ch), l.least, Math.floor(room.current / type.current.ch + 0.001)),
      leading: clamp(round2(leadingAt(at.current.y + vy / rate)), l.tightest, l.loosest),
    };
    travel.current = { x: widthOf(landing), y: depthOf(landing), vx, vy, rate, thrown: true };
    r?.wake();
    setTold(tell(landing));
  };

  const cancel = () => {
    const g = gesture.current;
    if (!g) return false;
    gesture.current = null;
    setHeld(false);
    ruling.current?.setPull(0, 0);
    ruling.current?.setHeld(false);
    emit(g.from);
    go(g.from, "travel");
    return true;
  };

  /* ---- keys and fields ---- */

  const easy = (v: MeasureValue) => comfort === false || distance(range.current, v) <= 1;
  const tell = (v: MeasureValue) => {
    const p = placeOf(range.current, v);
    const words = `${v.measure} characters to the line, leading ${v.leading.toFixed(2)}`;
    if (comfort === false) return words;
    if (easy(v)) return `${words}, easy to read`;
    const why = [
      p.measure === "long" ? "long lines" : p.measure === "short" ? "short lines" : "",
      p.leading === "tight" ? "tight for this length" : p.leading === "loose" ? "open for this length" : "",
    ].filter(Boolean);
    return `${words}, ${why.join(", ") || "near the edge of the easy range"}`;
  };

  const top = Math.min(most, fits);
  /** A setting chosen without the hand: at once for keys, at its own pace for buttons and fields. */
  const choose = (v: MeasureValue, how: "now" | "travel", done = true) => {
    const next = { measure: clamp(Math.round(v.measure), least, most), leading: clamp(round2(v.leading), tightest, loosest) };
    emit(next);
    go(next, how);
    if (done) commit(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && cancel()) return void e.preventDefault();
    const far = e.shiftKey ? 5 : 1;
    const v = { measure: Math.min(sent.current.measure, top), leading: sent.current.leading };
    const moves: Record<string, () => void> = {
      ArrowLeft: () => (v.measure -= far),
      ArrowRight: () => (v.measure += far),
      ArrowUp: () => (v.leading -= 0.05 * far),
      ArrowDown: () => (v.leading += 0.05 * far),
      Home: () => (v.measure = least),
      End: () => (v.measure = top),
      PageUp: () => (v.leading = tightest),
      PageDown: () => (v.leading = loosest),
    };
    const move = moves[e.key];
    if (!move || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    const across = e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End";
    (across ? measureInput : leadingInput).current?.focus({ preventScroll: true });
    move();
    v.measure = Math.min(v.measure, top);
    choose(v, "now");
  };

  const spoken = tell(now);
  const paragraphs = useMemo(() => <div className="moon-measure-run">{children}</div>, [children]);
  const showPage = page !== false;

  return (
    <div
      ref={root}
      data-slot="moon-measure"
      data-held={held ? "" : undefined}
      role="group"
      aria-label={`${label}, line length and leading`}
      className={cn("moon-measure", className)}
    >
      <div className="moon-measure-bench">
        <div ref={field} data-slot="moon-measure-field" className="moon-measure-field" style={before}>
          <canvas ref={canvas} aria-hidden data-slot="moon-measure-ruling" className="moon-measure-ruling" />
          <div ref={text} data-slot="moon-measure-text" className={cn("moon-measure-text", TYPE, textClassName)}>
            {paragraphs}
          </div>
          <span aria-hidden data-slot="moon-measure-catchword" className={cn("moon-measure-catchword", TYPE, textClassName)}>
            <span ref={catchword} />
          </span>
          {comfort !== false && (
            <span ref={easyLabel} aria-hidden className="moon-measure-easy">
              easy reading
            </span>
          )}
          <div
            aria-hidden
            className="moon-measure-edge"
            data-edge="right"
            onPointerDown={take("x")}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={(e) => release(e, true)}
            onPointerEnter={() => approach(true)}
            onPointerLeave={() => approach(false)}
          />
          <div
            aria-hidden
            className="moon-measure-edge"
            data-edge="foot"
            onPointerDown={take("y")}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={(e) => release(e, true)}
            onPointerEnter={() => approach(true)}
            onPointerLeave={() => approach(false)}
          />
          <div
            data-slot="moon-measure-corner"
            className="moon-measure-corner"
            onPointerDown={take("both")}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={(e) => release(e, true)}
            onPointerEnter={() => approach(true)}
            onPointerLeave={() => approach(false)}
            onDoubleClick={() => choose(defaultValue ?? best(), "travel")}
            onKeyDown={onKeyDown}
            onFocus={(e) => {
              const ring = (e.target as HTMLElement).matches(":focus-visible");
              ruling.current?.setRing(ring);
              if (ring) approach(true);
            }}
            onBlur={() => {
              ruling.current?.setRing(false);
              approach(false);
            }}
          >
            {/* one corner, two settings: each has its own slider for assistive tech, and any arrow key reaches both */}
            <input
              ref={measureInput}
              type="range"
              aria-label="Line length"
              aria-roledescription="two-way slider"
              aria-valuetext={spoken}
              min={least}
              max={top}
              step={1}
              value={Math.min(now.measure, top)}
              onChange={(e) => choose({ ...now, measure: Number(e.target.value) }, "now")}
            />
            <input
              ref={leadingInput}
              type="range"
              tabIndex={-1}
              aria-label="Leading"
              aria-orientation="vertical"
              aria-roledescription="two-way slider"
              aria-valuetext={spoken}
              min={tightest}
              max={loosest}
              step={0.01}
              value={now.leading}
              onChange={(e) => choose({ ...now, leading: Number(e.target.value) }, "now")}
            />
          </div>
        </div>

        {showPage && (
          <div className="moon-measure-aside">
            <div aria-hidden inert data-slot="moon-measure-page" className="moon-measure-page">
              <div className="moon-measure-page-sheet">
                <div ref={small} className={cn("moon-measure-page-inner", TYPE, textClassName)} style={{ paddingTop: PAGE.top }}>
                  {page?.title && <p className="moon-measure-page-title">{page.title}</p>}
                  <div ref={smallText} className="moon-measure-page-text">
                    {paragraphs}
                  </div>
                  <span className="moon-measure-page-folio">{page?.folio ?? 7}</span>
                </div>
              </div>
              {page?.wren !== false && (
                <span ref={wren} className="moon-measure-wren">
                  <Wren />
                </span>
              )}
            </div>
            <p data-slot="moon-measure-note" className="moon-measure-note" key={`${place.measure}-${place.leading}`}>
              {note(place, now)}
            </p>
          </div>
        )}

        {fields && (
          <div className="moon-measure-foot">
            <div className="moon-measure-figures">
              <Figure
                id={`${id}-m`}
                label="Characters"
                value={now.measure}
                min={least}
                max={most}
                step={1}
                large={5}
                onChoose={(n) => choose({ ...now, measure: n }, "travel")}
              />
              <span aria-hidden className="moon-measure-by">
                ×
              </span>
              <Figure
                id={`${id}-l`}
                label="Leading"
                value={now.leading}
                min={tightest}
                max={loosest}
                step={0.01}
                large={0.1}
                decimals={2}
                onChoose={(n) => choose({ ...now, leading: n }, "travel")}
              />
            </div>
            {/* always there, so it's announced when it changes and nothing moves to make room */}
            <p role="status" data-slot="moon-measure-message" className="moon-measure-message">
              {stuck ? `“${stuck}” is longer than the line.` : now.measure > top ? `${now.measure} characters won’t fit here. The small page shows them.` : ""}
            </p>
            {comfort !== false && (
              <Button
                variant="ghost"
                size="sm"
                className="moon-measure-suggest"
                onClick={() => {
                  const v = best();
                  choose(v, "travel");
                  setTold(tell(v));
                }}
              >
                Set it for me
              </Button>
            )}
          </div>
        )}
      </div>
      <span role="status" className="sr-only">
        {told}
      </span>
    </div>
  );
}

/** The first word that sticks out of the line, without its punctuation. */
function longWord(list: Word[], width: number, span: globalThis.Range, scale: number) {
  for (const w of list) {
    if (w.to - w.from < 8) continue;
    span.setStart(w.node, w.from);
    span.setEnd(w.node, w.to);
    if (span.getBoundingClientRect().width / scale > width + 0.5 && span.getClientRects().length === 1)
      return w.node.data.slice(w.from, w.to).replace(/^[“"(]+|[.,;:!?”")]+$/g, "");
  }
  return null;
}

/** A number written on a line: click to type, arrow keys to step. */
function Figure({
  id,
  label,
  value,
  min,
  max,
  step,
  large,
  decimals = 0,
  onChoose,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  large: number;
  decimals?: number;
  onChoose: (n: number) => void;
}) {
  const typed = useRef<number | null>(null);
  return (
    <NumberField.Root
      id={id}
      value={value}
      min={min}
      max={max}
      step={step}
      largeStep={large}
      format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
      onValueChange={(n, d) => {
        // half-typed numbers wait for Enter, or for the field to be left
        typed.current = d.reason === "input-change" ? n : null;
        if (n != null && d.reason !== "input-change") onChoose(n);
      }}
      onValueCommitted={(n) => {
        if (typed.current != null && n != null) onChoose(n);
        typed.current = null;
      }}
      className="moon-measure-figure"
    >
      <NumberField.Input
        className="moon-measure-figure-input"
        onKeyDown={(e) => {
          if (e.key !== "Enter" || typed.current == null) return;
          onChoose(clamp(typed.current, min, max));
          typed.current = null;
        }}
      />
      <label htmlFor={id}>{label}</label>
    </NumberField.Root>
  );
}
