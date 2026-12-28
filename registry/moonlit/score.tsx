"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./score.css";

/*
 * Score: a recording written out by hand, on one line.
 *
 * The waveform is a penmanship drill. One unbroken pen line goes up on a
 * hairline and down on a swelling stroke, all at one slant, each stroke as
 * tall as the sound is loud. What hasn't been heard is dry pencil, broken by
 * the tooth of the paper; what has been heard is written over it in ink. The
 * ink is laid at the speed of the sound, up and down every stroke. It goes on
 * wet, a little dark and full, and soaks in behind the pen for a second and a
 * half. A pen left resting on the paper makes a small blot.
 *
 * Passages are braced underneath and named. The one being played is braced in
 * ink and comes forward; the rest of the piece stays in view, quieter.
 *
 * The strokes are reeds rooted on the ruled line: they lean toward the hand
 * as it passes and swing back when let go (a spring per stroke; the tall ones
 * settle last). The playhead itself is exact: it stays under the finger, along
 * the slant of the writing, and at either end it bends rather than follow.
 *
 * Drawing is one canvas and one loop, which stops as soon as nothing moves
 * and whenever the piece is off screen. Sound is an <audio> element. Peaks
 * are worked out from the file when they aren't given. Under reduced motion
 * nothing leans, swings or soaks; the ink is simply where the sound is.
 */

export type ScorePassage = {
  /** A stable name for callbacks and links. Defaults to `name`. */
  id?: string;
  name: string;
  /** Seconds. */
  start: number;
  /** Seconds. Defaults to the start of the next passage, or the end. */
  end?: number;
};

export type ScoreProps = {
  /** The recording: a URL, or a function that fetches one (a signed link, say), called the first time it's needed. */
  src: string | (() => string | Promise<string>);
  /** What the recording is, for its accessible name: "Piano sketch 2". */
  label: string;
  /** Loudness from start to end, 0–1, any number of values. Worked out from the file when left out. */
  peaks?: readonly number[];
  /** Length in seconds. Give it with `peaks`, so nothing has to load before Play. */
  duration?: number;
  /** Named parts of the recording, in order. */
  passages?: readonly ScorePassage[];
  /** Where to start, in seconds. */
  defaultTime?: number;
  /** `md` is a sheet with named passages; `sm` is a single row for a message or a list. */
  size?: "md" | "sm";
  /** Speeds the speed button steps through. An empty list takes the button away. */
  speeds?: readonly number[];
  /** Hear the recording under the hand when it's scrubbed while playing. Default true. */
  audibleScrub?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Called about four times a second while playing, and on every seek. */
  onTimeChange?: (seconds: number) => void;
  onPassageChange?: (passage: ScorePassage | null) => void;
  className?: string;
};

/* ------------------------------------------------------------------ */
/* the drawing                                                         */
/* ------------------------------------------------------------------ */

type Size = "md" | "sm";

/** Measures of each size, in px. Heights are counted from the ruled line. */
const FORM = {
  md: { height: 192, line: 124, up: 98, down: 38, pitch: 4.7, nib: 2.7, hair: 0.62, brace: 174, bar: 30 },
  sm: { height: 56, line: 38, up: 32, down: 13, pitch: 4.2, nib: 2, hair: 0.55, brace: 0, bar: 15 },
} as const;
/** The slant of the hand: 12° off upright. Strokes, playhead and pause mark all share it. */
const SLANT = Math.tan((12 * Math.PI) / 180);
/** The line starts 2 px in, and stops short of the right edge to leave room for the closing bar. */
const START = 2;
const MARGIN = 20;
/** Room round the drawing for strokes that lean out of it: at the sides, and above and below. */
const BLEED = 28;
const ABOVE = 8;
/** How long ink takes to soak in, ms, and how long lifted ink takes to go. */
const SOAK = 1500;
const LIFT = 320;
/** Drawn before anyone was looking: no need to draw it again. */
const LONG_AGO = -1e6;
const DEFAULT_SPEEDS = [1, 1.25, 1.5, 2];
/** The size of a name that isn't the current one, against one that is. Matches score.css. */
const NAME_ASIDE = 0.56;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Most of the change at once, then a long settle. */
const quiet = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3.4;

/** A small seeded random source: the same recording is always drawn by the same hand. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The tooth of the paper, as what it keeps back from a pencil: one tile, shared. */
let toothTile: HTMLCanvasElement | null = null;
function tooth() {
  if (toothTile) return toothTile;
  const n = 256;
  const rand = seeded(7);
  /** Noise blurred over r px, back to mean 0 and deviation 1. It wraps, so the tile has no seam. */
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
  for (let i = 0; i < n * n; i++) image.data[i * 4 + 3] = 255 * smooth(-1.3, 2.3, fine[i] * 0.66 + grit[i] * 0.6 + broad[i] * 0.24);
  c.putImageData(image, 0, 0);
  toothTile = tile;
  return tile;
}

/** The loudest value in each of n equal parts, on a scale where the loudest is 1. */
function resample(peaks: readonly number[], n: number) {
  const out = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * peaks.length;
    const b = ((i + 1) / n) * peaks.length;
    let v = 0;
    for (let j = Math.floor(a); j < Math.max(Math.ceil(b), Math.floor(a) + 1); j++) v = Math.max(v, Math.abs(peaks[j] ?? 0));
    out[i] = v;
    max = Math.max(max, v);
  }
  if (max > 0) for (let i = 0; i < n; i++) out[i] /= max;
  return out;
}

type Line = ReturnType<typeof createLine>;

/** A stretch of the line, 0–1, and the passage it belongs to: -1 where nothing is named. */
type Stretch = { from: number; to: number; passage: number };
const WHOLE: Stretch[] = [{ from: 0, to: 1, passage: -1 }];

/** The whole line in stretches, end to end: each passage, and any gap before, between or after them. */
function stretches(passages: readonly ScorePassage[] | undefined, duration: number): Stretch[] {
  if (!passages?.length || !duration) return WHOLE;
  const order = passages.map((p, passage) => ({ p, passage })).sort((a, b) => a.p.start - b.p.start);
  const out: Stretch[] = [];
  let at = 0;
  const lay = (to: number, passage: number) => {
    if (to - at > 0.004) out.push({ from: at, to, passage });
    else if (out.length) out[out.length - 1].to = to;
    at = Math.max(at, to);
  };
  order.forEach(({ p, passage }, i) => {
    lay(clamp(p.start / duration, at, 1), -1);
    const next = order[i + 1]?.p.start ?? duration;
    lay(clamp(Math.min(p.end ?? next, next) / duration, at, 1), passage);
  });
  lay(1, -1);
  return out.length ? out : WHOLE;
}

/**
 * The hand that draws. It knows nothing about sound: it is given peaks, the
 * stretches it's in, where the ink has got to, and where the reader's hand is.
 */
function createLine(canvas: HTMLCanvasElement, size: Size, onFrame?: (dt: number) => boolean) {
  const form = FORM[size];
  const ctx = canvas.getContext("2d")!;
  /** Pencil and dry ink are kept as two finished layers and only redrawn when something in them moves. */
  const pencil = document.createElement("canvas").getContext("2d")!;
  const ink = document.createElement("canvas").getContext("2d")!;

  let width = 0;
  let dpr = 1;
  let peaks: readonly number[] | null = null;
  let parts: Stretch[] = WHOLE;
  let plain = true; // nothing is named, so nothing steps back
  let still = false;
  let visible = true;
  let mood: "steady" | "waiting" | "failed" = "steady";
  let colour = { ink: "#000", wet: "#000", pencil: "#888" };

  let n = 0;
  let x = new Float32Array(0); // where each stroke stands on the line
  let up = x, down = x, nib = x, slant = x, shade = x, load = x, inkX = x, inkY = x;
  let part = new Int16Array(0); // which passage it belongs to
  let head = x, headV = x, foot = x, footV = x; // lean of the two ends, px, and their speeds
  let wetAt = new Float64Array(0), liftAt = wetAt;

  let tones: number[] = []; // 0 quiet … 1 brought forward
  let braceAt: number[] = []; // when each brace began to be inked, or -Infinity
  let braceOff: number[] = [];
  let current = -1;
  let hovered = -1;

  let place = 0; // where the pen is, 0–1
  let lag = 0; // how far the ink still has to run to get there, in strokes
  let lagV = 0;
  let written = 0; // strokes already inked
  let hand: { x: number; y: number; pull: number; /** How far past an end it is, px, already softened. */ over?: number } | null = null;
  let bow = 0; // how far the playhead bends when pulled past an end
  let bowV = 0;
  let held = false;
  let ringed = false; // keyboard focus is on the playhead
  let restAt = -Infinity;
  let endedAt = -Infinity;
  let running = false;
  let grownAt = -Infinity;
  let trail = 0; // the pen running dry, for a recording that failed

  let raf = 0;
  let last = 0;
  let ticking = false;
  let again = false;
  let stalePencil = true;
  let staleInk = true;

  /* scratch for one stroke: centre line and half width */
  const X = new Float32Array(64);
  const Y = new Float32Array(64);
  const H = new Float32Array(64);
  let m = 0;

  const xAt = (p: number) => START + p * (width - MARGIN);

  function build() {
    if (!width) return;
    const inkedTo = n ? written / n : place;
    n = Math.max(8, Math.round((width - MARGIN) / form.pitch));
    const rand = seeded(97);
    const near = (spread: number) => (rand() + rand() - 1) * spread;
    const loud = peaks ? resample(peaks, n) : null;
    const partOf = (i: number) => {
      const at = (i + 0.5) / n;
      let k = 0;
      while (k < parts.length - 1 && at >= parts[k].to) k++;
      return k;
    };
    const make = (f: (i: number) => number) => Float32Array.from({ length: n }, (_, i) => f(i));
    // the hand drifts a little off the line as it travels, and comes back
    const drift = make((i) => Math.sin(i * 0.071 + 1.3) * 0.5 + Math.sin(i * 0.029) * 0.5);
    x = make((i) => xAt((i + 0.5) / n) + near(0.7));
    up = make((i) => (loud ? 2.2 + (form.up - 2.2) * loud[i] ** (size === "md" ? 0.86 : 1) * (0.965 + near(0.05)) : 2.4 + near(0.5)));
    down = make((i) => (loud ? 1.6 + (form.down - 1.6) * loud[i] ** 0.8 * (0.94 + near(0.09)) : 1.8 + near(0.5)) + drift[i]);
    nib = make((i) => form.hair + (form.nib - form.hair) * (0.34 + 0.66 * (loud ? loud[i] ** 0.7 : 0.1)) * (0.96 + near(0.1)));
    slant = make(() => SLANT + near(0.016));
    shade = make(() => 0.9 + near(0.12));
    // a dip pen: full and dark from the well, paler as it runs, dipped again every couple of dozen strokes
    let run = 1;
    let since = 0;
    load = make((i) => {
      const fresh = i > 0 && partOf(i) !== partOf(i - 1);
      if (fresh || since >= run) {
        run = 17 + Math.floor(rand() * 15);
        since = 0;
      }
      return 1 - 0.3 * (since++ / 30) ** 0.85;
    });
    inkX = make(() => near(0.55));
    inkY = make(() => 1 + near(0.022));
    part = Int16Array.from({ length: n }, (_, i) => partOf(i));
    head = new Float32Array(n);
    headV = new Float32Array(n);
    foot = new Float32Array(n);
    footV = new Float32Array(n);
    wetAt = new Float64Array(n).fill(-Infinity);
    liftAt = new Float64Array(n).fill(-Infinity);
    written = Math.round(inkedTo * n);
    if (tones.length !== parts.length) {
      tones = parts.map((_, k) => (plain || k === current ? 1 : 0));
      braceAt = parts.map((_, k) => (k === current ? LONG_AGO : -Infinity));
      braceOff = parts.map(() => -Infinity);
    }
    stalePencil = staleInk = true;
  }

  /** How tall stroke i stands just now: up from the ruled line when the sound arrives. */
  function grown(i: number, now: number) {
    if (grownAt === -Infinity) return 1;
    return quiet((now - grownAt - (i / n) * 460) / 720);
  }
  /** Waiting: the pen tries itself along the line, one low swell travelling left to right. */
  function trying(i: number, now: number) {
    if (mood !== "waiting" || still) return 0;
    const d = (i / n - (((now / 2800) % 1.35) - 0.17)) / 0.07;
    return Math.exp(-d * d) * (size === "md" ? 11 : 7);
  }

  /** The passage being played stands a little taller than the others. */
  const stand = (i: number) => 0.87 + 0.13 * tones[part[i]];

  /** Lays stroke i into the scratch: a hairline up from the last foot, then the swelling stroke down. */
  function trace(i: number, now: number, kind: "pencil" | "ink", upTo = 1) {
    const g = grown(i, now) * stand(i);
    const t = trying(i, now);
    const own = kind === "ink";
    const u = 2.2 + (up[i] - 2.2) * g * (own ? inkY[i] : 1) + t;
    const d = 1.6 + (down[i] - 1.6) * g + t * 0.45;
    const x0 = x[i] + (own ? inkX[i] : 0);
    const round = form.pitch * 0.24; // keeps low strokes rounded, like a written m
    const topX = x0 - round + slant[i] * u + head[i];
    const topY = form.line - u;
    const footY = form.line + d;
    // the pencil presses evenly; the pen is a pointed nib that opens on the way down
    const hair = own ? form.hair : 0.78;
    const full = own ? nib[i] : 0.66 + nib[i] * 0.26;
    m = 0;
    const joined = i > 0 && part[i] === part[i - 1];
    const steps = clamp(Math.ceil((u + d) / 8), 5, 13);
    const rise = joined ? clamp(Math.ceil((u + d) / 13), 4, 8) : 0;
    const total = rise + steps + 1;
    const cut = upTo * (total - 1);
    if (joined) {
      const j = i - 1;
      const gj = grown(j, now) * stand(j);
      const dj = 1.6 + (down[j] - 1.6) * gj + trying(j, now) * 0.45;
      const fromX = x[j] + (own ? inkX[j] : 0) + round - slant[j] * dj + foot[j];
      const fromY = form.line + dj;
      for (let s = 0; s < rise; s++) {
        const q = s / rise;
        X[m] = fromX + (topX - fromX) * q;
        Y[m] = fromY + (topY - fromY) * (0.5 - Math.cos(Math.PI * q) / 2);
        H[m] = hair / 2;
        m++;
      }
    }
    for (let s = 0; s <= steps; s++) {
      const q = s / steps;
      const y = topY + (footY - topY) * (0.5 - Math.cos(Math.PI * q) / 2);
      const above = form.line - y;
      // reeds: rooted on the line, bending more toward the ends
      const bend = above > 0 ? head[i] * (above / u) ** 1.55 : foot[i] * (-above / d) ** 1.55;
      X[m] = x0 + round * (q * 2 - 1) + slant[i] * above + bend;
      Y[m] = y;
      const swell = smooth(0, 0.42, q) * (1 - 0.42 * smooth(0.72, 1, q));
      H[m] = (hair + (full - hair) * swell) / 2;
      m++;
    }
    if (upTo < 1) {
      const whole = Math.floor(cut);
      const f = cut - whole;
      const e = Math.min(whole + 1, m - 1);
      X[e] = X[whole] + (X[e] - X[whole]) * f;
      Y[e] = Y[whole] + (Y[e] - Y[whole]) * f;
      m = e + 1;
    }
  }

  /** Fills the scratch line as one shape of changing width. `more` widens it, for wet ink and its halo. */
  function fill(c: CanvasRenderingContext2D, more = 0, capped = false) {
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
    if (capped) {
      c.beginPath();
      c.arc(X[m - 1], Y[m - 1], H[m - 1] + more + 0.25, 0, Math.PI * 2);
      c.fill();
    }
  }

  /** A brace over passage k: it swells along its arms and points at the name under it. */
  function brace(k: number, own: boolean) {
    const a = xAt(parts[k].from) - 3;
    const b = xAt(parts[k].to) - 9;
    const w = b - a;
    if (w < 14) return;
    const rand = seeded(311 + k * 17);
    const tilt = (rand() - 0.5) * 1.6;
    const nudge = own ? 0.7 : 0;
    const top = form.brace;
    const tall = 13;
    const r = Math.min(17, w * 0.2);
    const mid = w / 2 + (rand() - 0.5) * Math.min(8, w * 0.05);
    const arm = tall * 0.5;
    const cubic = (p: number[], q: number) => {
      const v = 1 - q;
      return [
        v * v * v * p[0] + 3 * v * v * q * p[2] + 3 * v * q * q * p[4] + q * q * q * p[6],
        v * v * v * p[1] + 3 * v * v * q * p[3] + 3 * v * q * q * p[5] + q * q * q * p[7],
      ];
    };
    const sag = (0.9 + rand() * 0.6) * Math.min(1, w / 220);
    const pieces: [number[], number, number, number][] = [
      // control points, samples, width at the start and at the end
      [[0, 0, 0.6, arm * 0.8, r * 0.4, arm, r, arm], 7, 0.55, 1.5],
      [[r, arm, r + (mid - 2 * r) * 0.33, arm - sag * 0.4, r + (mid - 2 * r) * 0.66, arm - sag, mid - r, arm], 9, 1.5, 1.7],
      [[mid - r, arm, mid - r * 0.4, arm + 0.4, mid - 0.6, arm + 2, mid, tall], 7, 1.7, 0.6],
      [[mid, tall, mid + 0.6, arm + 2, mid + r * 0.4, arm + 0.4, mid + r, arm], 7, 0.6, 1.7],
      [[mid + r, arm, mid + r + (w - mid - 2 * r) * 0.33, arm - sag, mid + r + (w - mid - 2 * r) * 0.66, arm - sag * 0.4, w - r, arm], 9, 1.7, 1.5],
      [[w - r, arm, w - r * 0.4, arm, w - 0.6, arm * 0.8, w, 0], 7, 1.5, 0.55],
    ];
    m = 0;
    for (const [p, count, w0, w1] of pieces)
      for (let s = m ? 1 : 0; s <= count; s++) {
        const q = s / count;
        const [px, py] = cubic(p, q);
        X[m] = a + px + nudge * 0.6;
        Y[m] = top + py + nudge + tilt * (px / w - 0.5);
        H[m] = ((w0 + (w1 - w0) * q) * (own ? 1 : 0.62)) / 2 + (own ? 0 : 0.12);
        m++;
      }
  }

  /** The bar that closes a piece of music, thin then thick, drawn downward. `drawn` runs 0–2. */
  function bar(c: CanvasRenderingContext2D, own: boolean, drawn = 2) {
    for (let b = 0; b < 2; b++) {
      const q = clamp(drawn - b, 0, 1);
      if (!q) return;
      const at = width - 11 + b * 6.5;
      const tall = form.bar * (b ? 1 : 0.96);
      const low = tall * 0.56;
      const h = b ? form.nib * (own ? 1.1 : 1) : form.hair * 1.9;
      m = 0;
      for (let s = 0; s <= 6; s++) {
        const y = tall - (tall + low) * q * (s / 6);
        X[m] = at + SLANT * y + Math.sin(s * 1.1 + b) * 0.18;
        Y[m] = form.line - y;
        H[m] = (h * (s === 0 ? 0.7 : 1)) / 2;
        m++;
      }
      fill(c, 0, true);
    }
  }

  const fresh = (c: CanvasRenderingContext2D) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.setTransform(dpr, 0, 0, dpr, BLEED * dpr, ABOVE * dpr);
  };

  /** Paper keeps some of what is laid on it: the grain stays with the paper while strokes move across it. */
  function rub(c: CanvasRenderingContext2D, amount: number) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "destination-out";
    c.globalAlpha = amount;
    c.fillStyle = c.createPattern(tooth(), "repeat")!;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }

  function paintPencil(now: number) {
    fresh(pencil);
    pencil.fillStyle = colour.pencil;
    // the ruled line everything stands on
    pencil.globalAlpha = 0.34;
    m = 0;
    for (let s = 0; s <= 40; s++) {
      X[m] = -4 + (s / 40) * (width + 8);
      Y[m] = form.line + Math.sin(s * 0.9) * 0.16;
      H[m] = 0.36;
      m++;
    }
    fill(pencil);
    for (let i = 0; i < n; i++) {
      // a failed recording: the pencil gives out part of the way along
      const dry = trail ? 1 - trail * smooth(0.1, 0.42, i / n) : 1;
      if (dry <= 0.01) break;
      const press = (form.brace ? 0.5 + 0.42 * tones[part[i]] : 0.4 + 0.34 * tones[part[i]]) * shade[i] * dry;
      trace(i, now, "pencil");
      // the side of the lead, then its point
      pencil.globalAlpha = press * 0.3;
      fill(pencil, form.brace ? 0.42 : 0.28);
      pencil.globalAlpha = press;
      fill(pencil);
    }
    if (mood === "steady") {
      pencil.globalAlpha = 0.85;
      bar(pencil, false);
    }
    if (form.brace)
      for (let k = 0; k < parts.length; k++) {
        if (parts[k].passage < 0) continue;
        pencil.globalAlpha = 0.85;
        brace(k, false);
        fill(pencil);
      }
    rub(pencil, 0.92);
    stalePencil = false;
  }

  /** How strongly the ink of a passage reads: dry ink outside the current one steps back. */
  const inkTone = (k: number) => 0.68 + 0.32 * tones[k];

  function paintInk(now: number) {
    fresh(ink);
    ink.fillStyle = colour.ink;
    for (let i = 0; i < written; i++) {
      ink.globalAlpha = inkTone(part[i]) * load[i];
      trace(i, now, "ink");
      fill(ink);
      pool(ink);
    }
    staleInk = false;
  }
  /** Ink gathers where the pen turns at the foot of a stroke. */
  function pool(c: CanvasRenderingContext2D) {
    if (H[m - 3] < 0.6) return;
    c.beginPath();
    c.ellipse(X[m - 2], Y[m - 2], H[m - 3] * 1.12, H[m - 3] * 1.7, SLANT, 0, Math.PI * 2);
    c.fill();
  }

  function paint(now: number): boolean {
    let busy = false;
    if (stalePencil) paintPencil(now);
    if (staleInk) paintInk(now);
    fresh(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(pencil.canvas, 0, 0);
    ctx.drawImage(ink.canvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, BLEED * dpr, ABOVE * dpr);

    // ink being lifted off
    ctx.fillStyle = colour.ink;
    for (let i = written; i < n; i++) {
      const t = (now - liftAt[i]) / LIFT;
      if (t >= 1) continue;
      busy = true;
      ctx.globalAlpha = inkTone(part[i]) * load[i] * (1 - quiet(t));
      trace(i, now, "ink");
      fill(ctx);
    }

    // the stroke under the pen
    const front = clamp(place * n + lag, 0, n);
    const k = Math.min(n - 1, Math.floor(front));
    const f = front - k;
    let tipX = xAt(front / n);
    let tipY: number = form.line;
    let tipH = form.nib / 2;
    if (front > 0.02 && f > 0.01 && k >= written) {
      ctx.globalAlpha = inkTone(part[k]) * load[k];
      trace(k, now, "ink", f);
      fill(ctx, 0, true);
      if (!still) {
        ctx.fillStyle = colour.wet;
        ctx.globalAlpha = 0.9;
        fill(ctx, 0.22, true);
      }
      tipX = X[m - 1];
      tipY = Y[m - 1];
      tipH = H[m - 1];
    } else if (written > 0) {
      trace(written - 1, now, "ink");
      tipX = X[m - 1];
      tipY = Y[m - 1];
      tipH = H[m - 1];
    }

    // wet ink: darker and fuller, with the water creeping out into the paper as it dries
    if (!still)
      for (let i = 0; i < written; i++) {
        const age = (now - wetAt[i]) / SOAK;
        if (age >= 1) continue;
        busy = true;
        const wet = (1 - age) ** 1.7;
        trace(i, now, "ink");
        ctx.fillStyle = colour.wet;
        ctx.globalAlpha = 0.11 * (1 - age) ** 1.2;
        fill(ctx, 0.7 + 2.6 * quiet(age));
        ctx.globalAlpha = 0.95 * wet;
        fill(ctx, 0.24 * wet);
      }

    // braces in ink
    if (form.brace) {
      ctx.fillStyle = colour.ink;
      for (let b = 0; b < parts.length; b++) {
        if (parts[b].passage < 0) continue;
        const drawn = braceAt[b] === -Infinity ? 0 : still ? 1 : clamp((now - braceAt[b]) / 680, 0, 1);
        const gone = braceOff[b] === -Infinity ? 0 : clamp((now - braceOff[b]) / LIFT, 0, 1);
        if (!drawn || gone >= 1) continue;
        if (drawn < 1 || gone > 0) busy = true;
        brace(b, true);
        // the pen is off at once along the first arm, and slows into the last hook
        const e = 1 - (1 - drawn) ** 1.9;
        m = Math.max(2, Math.round(m * e));
        ctx.globalAlpha = 0.95 * (1 - quiet(gone));
        fill(ctx);
      }
    }

    // the end: the closing bar is inked once the last stroke is down, and the pen is put away
    let away = 0;
    if (written >= n && n) {
      if (endedAt === -Infinity) endedAt = now;
      away = still ? 1 : clamp((now - endedAt - 120) / 560, 0, 1);
      if (away < 1) busy = true;
      ctx.fillStyle = colour.ink;
      ctx.globalAlpha = 1;
      if (away > 0) bar(ctx, true, 2 * (1 - (1 - away) ** 1.8));
      if (held || ringed) away = 0;
    } else endedAt = -Infinity;

    // the playhead: one fine line at the slant of the hand
    if (mood === "steady" && n && away < 1) {
      const px = xAt(place);
      const top = size === "md" ? 104 : 35;
      const foot = size === "md" ? 42 : 15;
      ctx.fillStyle = colour.wet;
      ctx.globalAlpha = 1 - away;
      m = 0;
      for (let s = 0; s <= 8; s++) {
        const y = top - (top + foot) * (s / 8);
        X[m] = px + SLANT * y + bow * (y > 0 ? (y / top) ** 1.7 : -0.25 * (-y / foot) ** 1.7);
        Y[m] = form.line - y;
        // drawn along a rule: a touch lighter where the pen lands and lifts
        H[m] = (held ? 0.68 : 0.5) * (0.62 + 0.38 * Math.sin(Math.PI * clamp(s / 8, 0.06, 0.94)) ** 0.5);
        m++;
      }
      fill(ctx);

      // keyboard focus: a ring round the playhead, leaning with it, on a margin of clear paper
      if (ringed) {
        const r = size === "md" ? 7 : 5.5;
        const y0 = form.line - top + 1;
        const y1 = form.line + foot - 1;
        const at = (y: number) => px + SLANT * (form.line - y);
        ctx.beginPath();
        ctx.arc(at(y0), y0, r, Math.PI + SLANT, SLANT);
        ctx.arc(at(y1), y1, r, SLANT, Math.PI + SLANT);
        ctx.closePath();
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = colour.wet;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // a pen left resting on the paper makes a blot
      if (!running && !held && !lag && front > 0.02 && !away) {
        const t = still ? 1 : clamp((now - restAt) / 1100, 0, 1);
        if (t < 1) busy = true;
        const r = tipH + (size === "md" ? 1.55 : 1.05) * quiet(t) * (0.6 + 0.4 * t);
        // not quite round: it follows the paper
        ctx.beginPath();
        for (let q = 0; q < 24; q++) {
          const a = (q / 24) * Math.PI * 2;
          const o = r * (1 + 0.07 * Math.sin(2 * a + 0.6) + 0.05 * Math.sin(3 * a + 2));
          ctx.lineTo(tipX + Math.cos(a) * o, tipY + Math.sin(a) * o * 1.06);
        }
        ctx.fill();
      }
    }
    return busy;
  }

  /** One spring per end of each stroke. The hand draws them in; tall strokes are the slower reeds. */
  function lean(dt: number): boolean {
    let moving = false;
    const reach = size === "md" ? 40 : 24;
    const far = size === "md" ? 19 : 8;
    const steps = Math.max(1, Math.ceil(dt / 0.006));
    const h = dt / steps;
    const above = hand ? clamp((form.line - hand.y) / form.up, -1, 1) : 0;
    const toBow = hand?.over ?? 0;
    if (toBow || bow || bowV) {
      for (let s = 0; s < steps; s++) {
        bowV += ((toBow - bow) * 300 - bowV * 19) * h;
        bow += bowV * h;
      }
      if (!toBow && Math.abs(bow) < 0.05 && Math.abs(bowV) < 1) bow = bowV = 0;
      else if (Math.abs(toBow - bow) > 0.05 || Math.abs(bowV) > 1) moving = true;
    }
    for (let i = 0; i < n; i++) {
      let toHead = 0;
      let toFoot = 0;
      if (hand) {
        const u = (hand.x - x[i]) / reach;
        const g = Math.abs(u) > 4 ? 0 : u * Math.exp(0.5 * (1 - u * u)) * hand.pull * far;
        toHead = g * (up[i] / form.up) ** 0.75 * (0.68 + 0.32 * above);
        toFoot = g * (down[i] / form.down) ** 0.75 * (0.34 - 0.3 * above);
      }
      if (!toHead && !toFoot && Math.abs(head[i]) + Math.abs(foot[i]) < 0.03 && Math.abs(headV[i]) + Math.abs(footV[i]) < 0.6) {
        head[i] = headV[i] = foot[i] = footV[i] = 0;
        continue;
      }
      const stiff = 330 - 170 * (up[i] / form.up);
      const damp = 1.18 * Math.sqrt(stiff);
      for (let s = 0; s < steps; s++) {
        headV[i] += ((toHead - head[i]) * stiff - headV[i] * damp) * h;
        head[i] += headV[i] * h;
        footV[i] += ((toFoot - foot[i]) * (stiff + 60) - footV[i] * damp) * h;
        foot[i] += footV[i] * h;
      }
      if (Math.abs(headV[i]) + Math.abs(footV[i]) > 0.6 || Math.abs(toHead - head[i]) > 0.03) moving = true;
    }
    return moving;
  }

  const leaning = () => head.some((v) => v !== 0) || foot.some((v) => v !== 0);

  /** Moves the inked edge to where the pen now is, noting what was wetted or lifted on the way. */
  function advance(now: number) {
    const front = clamp(place * n + lag, 0, n);
    const to = front >= n - 0.001 ? n : Math.floor(front);
    if (to === written) return;
    if (to > written) {
      for (let i = written; i < to; i++) {
        wetAt[i] = now;
        liftAt[i] = -Infinity;
        if (!staleInk) {
          ink.fillStyle = colour.ink;
          ink.globalAlpha = inkTone(part[i]) * load[i];
          trace(i, now, "ink");
          fill(ink);
          pool(ink);
        }
        // the sound is felt: a loud stroke sets its neighbours trembling
        if (running && !still && i > 1) {
          const strike = Math.max(0, up[i] - up[i - 2]) / form.up;
          if (strike > 0.07)
            for (let j = Math.max(0, i - 7); j < Math.min(n, i + 12); j++) {
              const d = j - i;
              headV[j] += (d < 0 ? -1 : 1) * strike * 150 * Math.exp(-Math.abs(d) / 4) * (up[j] / form.up + 0.15);
            }
        }
      }
      written = to;
    } else {
      for (let i = to; i < written; i++) liftAt[i] = still ? -Infinity : now;
      written = to;
      staleInk = true;
    }
  }

  function tick(now: number) {
    raf = 0;
    ticking = true;
    again = false;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    let busy = onFrame?.(dt) ?? false;

    if (lag || lagV) {
      // the ink runs after the pen: critically damped, so it never overruns
      const w = 9.5;
      const a = -w * w * lag - 2 * w * lagV;
      lagV += a * dt;
      lag += lagV * dt;
      if (still || (Math.abs(lag) < 0.05 && Math.abs(lagV) < 1)) {
        lag = lagV = 0;
        restAt = now;
      } else busy = true;
    }
    advance(now);

    for (let k = 0; k < tones.length; k++) {
      const to = plain || k === current ? 1 : k === hovered ? 0.55 : 0;
      if (tones[k] === to) continue;
      tones[k] += (to - tones[k]) * (1 - Math.exp(-dt / (still ? 0.03 : 0.11)));
      if (Math.abs(to - tones[k]) < 0.006) tones[k] = to;
      else busy = true;
      stalePencil = staleInk = true;
    }

    if (!still) {
      const leant = leaning();
      if (lean(dt)) busy = true;
      if (leant || leaning()) stalePencil = staleInk = true;
    }

    if (grownAt !== -Infinity) {
      stalePencil = staleInk = true;
      if (now - grownAt > 1240) grownAt = -Infinity;
      busy = true;
    }
    if (mood === "waiting" && !still) {
      stalePencil = staleInk = true;
      busy = true;
    }
    const wantTrail = mood === "failed" ? 1 : 0;
    if (trail !== wantTrail) {
      trail += (wantTrail - trail) * (1 - Math.exp(-dt / 0.14));
      if (still || Math.abs(wantTrail - trail) < 0.01) trail = wantTrail;
      else busy = true;
      stalePencil = true;
    }

    if (paint(now)) busy = true;
    ticking = false;
    if ((busy || again) && visible) raf = requestAnimationFrame(tick);
  }

  /** Runs the loop until nothing moves. */
  function wake() {
    if (ticking) again = true;
    if (raf || ticking || !visible || !width) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(tick);
  }
  /** Draws straight away, for a change that must not be a frame late. */
  function now() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!width) return;
    last = performance.now() - 16;
    tick(performance.now());
  }

  function readColours() {
    const s = getComputedStyle(canvas);
    colour = { ink: s.color, wet: s.borderTopColor, pencil: s.borderLeftColor };
    stalePencil = staleInk = true;
  }

  return {
    wake,
    slantAt: (y: number) => SLANT * (form.line - y),
    /** Where along the piece (0–1) a point is, following the slant of the writing. */
    placeOf: (px: number, py: number) => (px - SLANT * (form.line - clamp(py, form.line - form.up, form.line + form.down)) - START) / (width - MARGIN),
    xOf: xAt,
    /** `right` is the room to lean into on that side, so the drawing never widens the page. */
    resize(w: number, ratio: number, right: number) {
      const full = w + BLEED + clamp(Math.floor(right), 0, BLEED);
      if (w === width && ratio === dpr && canvas.width === Math.round(full * ratio)) return;
      const same = w === width;
      width = w;
      dpr = ratio;
      canvas.style.width = `${full}px`;
      for (const c of [canvas, pencil.canvas, ink.canvas]) {
        c.width = Math.round(full * dpr);
        c.height = Math.round((form.height + ABOVE * 2) * dpr);
      }
      readColours();
      if (!same) build();
      now();
    },
    recolour() {
      readColours();
      now();
    },
    setPeaks(next: readonly number[] | null, grow: boolean) {
      if (next && peaks && next.length === peaks.length && next.every((v, i) => v === peaks![i])) return;
      peaks = next;
      build();
      if (grow && !still) grownAt = performance.now();
      wake();
    },
    setParts(next: Stretch[]) {
      parts = next;
      plain = parts.every((p) => p.passage < 0);
      current = -1;
      tones = [];
      build();
      wake();
    },
    setMood(next: typeof mood) {
      mood = next;
      stalePencil = staleInk = true;
      wake();
    },
    setStill(next: boolean) {
      still = next;
      if (still) {
        head.fill(0);
        foot.fill(0);
        lag = lagV = bow = bowV = 0;
      }
      wake();
    },
    setCurrent(k: number, first = false) {
      if (k === current) return;
      const t = performance.now();
      if (current >= 0) {
        braceOff[current] = t;
        if (still) braceAt[current] = -Infinity;
      }
      current = k;
      if (k < braceAt.length) {
        braceAt[k] = first ? LONG_AGO : t;
        braceOff[k] = -Infinity;
      }
      if (first) tones = tones.map((_, i) => (plain || i === k ? 1 : 0));
      wake();
    },
    setHovered(k: number) {
      hovered = k;
      wake();
    },
    /** Puts the pen somewhere. `run` lets the ink catch up behind it; otherwise it's simply there. */
    setPlace(p: number, run: boolean) {
      const before = place * n + lag;
      place = clamp(p, 0, 1);
      restAt = performance.now();
      if (run && !still) lag = before - place * n;
      else lag = lagV = 0;
      wake();
    },
    /** Follows a moving pen, without hurrying ink that is still catching up. */
    follow(p: number) {
      place = clamp(p, 0, 1);
      wake();
    },
    /** The ink to a given place, already dry: for a piece that opens part-way through. */
    settle(p: number) {
      place = clamp(p, 0, 1);
      lag = lagV = 0;
      written = place >= 1 ? n : Math.floor(place * n);
      wetAt.fill(-Infinity);
      liftAt.fill(-Infinity);
      restAt = -Infinity;
      staleInk = true;
      wake();
    },
    setHand(next: typeof hand, down = false) {
      hand = next;
      if (held && !down) restAt = performance.now();
      held = down;
      wake();
    },
    setRing(next: boolean) {
      ringed = next;
      wake();
    },
    setRunning(next: boolean) {
      if (running !== next && !next) restAt = performance.now();
      running = next;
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

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const prefersStill = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ties a drawing to its canvas: size, theme, motion preference and whether it's on screen. */
function useLine(size: Size, onFrame?: (dt: number) => boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const line = useRef<Line | null>(null);
  const frame = useRef(onFrame);
  frame.current = onFrame;
  const [width, setWidth] = useState(0);
  const [seen, setSeen] = useState(false);

  useIsoLayoutEffect(() => {
    const el = canvas.current!;
    const host = el.parentElement!;
    const l = createLine(el, size, (dt) => frame.current?.(dt) ?? false);
    line.current = l;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => l.setStill(motion.matches);
    still();
    motion.addEventListener("change", still);

    const measure = () => {
      const w = host.clientWidth;
      if (!w) return;
      l.resize(w, Math.min(window.devicePixelRatio || 1, 2.5), document.documentElement.clientWidth - host.getBoundingClientRect().right);
      setWidth(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);

    const io = new IntersectionObserver(([e]) => {
      l.setVisible(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    });
    io.observe(host);

    // the ink is read from CSS, so it's read again whenever a theme class above it changes
    const mo = new MutationObserver(() => l.recolour());
    for (let up: HTMLElement | null = el; up; up = up.parentElement) mo.observe(up, { attributes: true, attributeFilter: ["class", "data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => l.recolour();
    scheme.addEventListener("change", recolour);
    el.addEventListener("transitionend", recolour); // where a theme fades in rather than switching

    return () => {
      motion.removeEventListener("change", still);
      scheme.removeEventListener("change", recolour);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      l.destroy();
      line.current = null;
    };
  }, [size]);

  return { canvas, line, width, seen };
}

/* ------------------------------------------------------------------ */
/* sound                                                               */
/* ------------------------------------------------------------------ */

/**
 * Reads a recording's loudness and length from its bytes, in the browser.
 * Work it out once when a file is uploaded and store it, and `Score` can draw
 * straight away without loading any sound.
 */
export async function measurePeaks(file: ArrayBuffer, count = 480): Promise<{ peaks: number[]; duration: number }> {
  // decoded at 8 kHz: plenty for loudness, and a sixth of the memory
  const buffer = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(file);
  const raw = new Float32Array(count);
  let max = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < count; i++) {
      const a = Math.floor((i / count) * data.length);
      const b = Math.max(a + 1, Math.floor(((i + 1) / count) * data.length));
      let sum = 0;
      let top = 0;
      for (let j = a; j < b; j++) {
        sum += data[j] * data[j];
        top = Math.max(top, Math.abs(data[j]));
      }
      raw[i] = Math.max(raw[i], top * 0.35 + Math.sqrt(sum / (b - a)) * 1.1);
      max = Math.max(max, raw[i]);
    }
  }
  return { peaks: Array.from(raw, (v) => Math.round((v / (max || 1)) * 1000) / 1000), duration: buffer.duration };
}

/** A breath of silence. Playing it on the press keeps the player allowed to start once the real file has arrived. */
const SILENCE = "data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA";

/** The Score that is playing. Starting another one pauses it. */
let playingNow: (() => void) | null = null;

/** Short, soft-edged snippets of the recording from under the hand. */
function createScrubber(ctx: AudioContext, buffer: AudioBuffer) {
  const shape = Float32Array.from({ length: 33 }, (_, i) => Math.sin((Math.PI * i) / 32) ** 2);
  let next = 0;
  return (seconds: number, level: number) => {
    if (level < 0.03 || ctx.currentTime < next) return;
    next = ctx.currentTime + 0.05;
    const grain = ctx.createBufferSource();
    grain.buffer = buffer;
    const env = ctx.createGain();
    env.gain.setValueCurveAtTime(shape.map((v) => v * Math.min(0.7, level)), ctx.currentTime, 0.13);
    grain.connect(env).connect(ctx.destination);
    grain.start(ctx.currentTime, clamp(seconds, 0, buffer.duration - 0.14), 0.13);
  };
}

/* ------------------------------------------------------------------ */
/* time, in figures and in words                                       */
/* ------------------------------------------------------------------ */

function clock(seconds: number, tenths = false) {
  const s = Math.max(0, seconds);
  const whole = Math.floor(s + (tenths ? 0 : 0.0001));
  const h = Math.floor(whole / 3600);
  const min = Math.floor((whole % 3600) / 60);
  const sec = String(whole % 60).padStart(2, "0");
  const base = h ? `${h}:${String(min).padStart(2, "0")}:${sec}` : `${min}:${sec}`;
  return tenths ? `${base}.${Math.floor((s % 1) * 10)}` : base;
}

function spoken(seconds: number) {
  const s = Math.max(0, Math.floor(seconds + 0.0001));
  const parts = [
    [Math.floor(s / 3600), "hour"],
    [Math.floor((s % 3600) / 60), "minute"],
    [s % 60, "second"],
  ] as const;
  const words = parts.filter(([v]) => v).map(([v, unit]) => `${v} ${unit}${v === 1 ? "" : "s"}`);
  return words.length ? words.join(" ") : "0 seconds";
}

/* ------------------------------------------------------------------ */
/* the component                                                       */
/* ------------------------------------------------------------------ */

type Scrub = { ctx: AudioContext; play: ReturnType<typeof createScrubber> | null; last: number };

type Gesture = {
  id: number;
  x0: number;
  y0: number;
  /** Where the recording was, to go back to if the gesture is cancelled. */
  from: number;
  live: boolean;
  resume: boolean;
  trail: { x: number; t: number }[];
};

/**
 * Plays one recording, drawn on a line. Press Play, or drag along the writing.
 * With `passages`, each is braced and named underneath and can be chosen.
 * Nothing sounds until it's asked to.
 */
export function Score(props: ScoreProps) {
  // a different file is a different recording: start afresh
  return <Player key={typeof props.src === "string" ? props.src : undefined} {...props} />;
}

function Player({
  src,
  label,
  peaks: givenPeaks,
  duration: givenDuration,
  passages,
  defaultTime = 0,
  size = "md",
  speeds = DEFAULT_SPEEDS,
  audibleScrub = true,
  onPlayingChange,
  onTimeChange,
  onPassageChange,
  className,
}: ScoreProps) {
  const [measured, setMeasured] = useState<{ peaks: number[] | null; duration: number } | null>(null);
  const peaks = givenPeaks ?? measured?.peaks ?? null;
  const [heard, setHeard] = useState(0); // the length the audio element reports
  const duration = givenDuration ?? (measured?.duration || heard);

  /** What was asked for. The button follows this at once; the sound follows when it can. */
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [second, setSecond] = useState(Math.floor(defaultTime));
  /** The time last told to assistive tech: on a seek, a pause or a new passage, never every second. */
  const [told, setTold] = useState(defaultTime);
  const [current, setCurrent] = useState(-1);
  const [speed, setSpeed] = useState(speeds[0] ?? 1);
  const [scrubbing, setScrubbing] = useState(false);

  const audio = useRef<HTMLAudioElement | null>(null);
  /** The audio element has the recording, rather than nothing or the silence. */
  const loaded = useRef(false);
  const url = useRef<Promise<string> | null>(null);
  const ownUrl = useRef<string | null>(null);
  const time = useRef(defaultTime);
  const wants = useRef(false);
  const sounding = useRef(false);
  const gesture = useRef<Gesture | null>(null);
  const coast = useRef<{ v: number; resume: boolean } | null>(null);
  const scrub = useRef<Scrub | null>(null);
  const flag = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const { canvas, line, width, seen } = useLine(size, frame);

  // passages are compared by what they say, so a list written inline doesn't redraw the piece
  const partsKey = `${duration}|${passages?.map((p) => `${p.start},${p.end ?? ""},${p.id ?? p.name}`).join("|") ?? ""}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const parts = useMemo(() => stretches(passages, duration), [partsKey]);
  const latest = useRef({ onPlayingChange, onTimeChange, onPassageChange, passages, parts, duration, src, speed });
  latest.current = { onPlayingChange, onTimeChange, onPassageChange, passages, parts, duration, src, speed };

  const partAt = (t: number) => {
    const { parts: list, duration: total } = latest.current;
    const k = list.findIndex((p) => t / (total || 1) < p.to - 1e-5);
    return k < 0 ? list.length - 1 : k;
  };
  const partNow = useRef(-1);
  const secondNow = useRef(-1);

  /** Everything that follows from the time: the clock, the passage coming forward, the callbacks. */
  const reflect = useCallback(
    (t: number, tell: boolean) => {
      time.current = t;
      const s = Math.floor(t + 0.0001);
      if (s !== secondNow.current) setSecond((secondNow.current = s));
      const k = partAt(t);
      if (k !== partNow.current) {
        const first = partNow.current < 0;
        partNow.current = k;
        const passage = latest.current.parts[k].passage;
        setCurrent(passage);
        line.current?.setCurrent(k, first);
        if (!first) latest.current.onPassageChange?.(latest.current.passages?.[passage] ?? null);
        tell = true;
      }
      if (tell) setTold(t);
    },
    [line],
  );

  /* ---- drawing follows data ---- */

  useIsoLayoutEffect(() => {
    const l = line.current;
    if (!l) return;
    l.setParts(parts);
    partNow.current = -1;
    reflect(time.current, true);
    l.settle(duration ? time.current / duration : 0);
  }, [parts, duration, line, reflect, size]);

  const drawn = useRef(!!givenPeaks);
  useIsoLayoutEffect(() => {
    line.current?.setPeaks(peaks, !drawn.current && !!peaks);
    drawn.current ||= !!peaks;
  }, [peaks, line, size]);

  const loading = !failed && !peaks && !measured;
  useIsoLayoutEffect(() => {
    line.current?.setMood(failed && !peaks ? "failed" : loading ? "waiting" : "steady");
  }, [failed, loading, peaks, line, size]);

  /* ---- the recording ---- */

  const resolve = useCallback(() => {
    if (!url.current) {
      const s = latest.current.src;
      const found = (async () => (typeof s === "function" ? s() : s))();
      found.catch(() => (url.current = null));
      url.current = found;
    }
    return url.current;
  }, []);

  const stop = useCallback(
    (tell: boolean) => {
      const was = wants.current;
      wants.current = sounding.current = false;
      setPlaying(false);
      setWaiting(false);
      if (tell) setTold(time.current);
      line.current?.setRunning(false);
      if (was) latest.current.onPlayingChange?.(false);
    },
    [line],
  );
  const pause = useCallback(() => {
    audio.current?.pause();
    if (wants.current) stop(true);
  }, [stop]);
  const fail = useCallback(() => {
    stop(false);
    setFailed(true);
  }, [stop]);

  const player = useCallback(() => {
    if (audio.current) return audio.current;
    const a = new Audio();
    a.preload = "none";
    /** Listens for the recording only, never for the silence that goes before it. */
    const on = (type: string, then: () => void) => a.addEventListener(type, () => loaded.current && then());
    on("loadedmetadata", () => Number.isFinite(a.duration) && setHeard(a.duration));
    on("playing", () => {
      if (!wants.current) return;
      sounding.current = true;
      setWaiting(false);
      line.current?.setRunning(true);
    });
    on("waiting", () => {
      if (!wants.current) return;
      sounding.current = false;
      setWaiting(true);
    });
    on("timeupdate", () => {
      if (!sounding.current || gesture.current?.live) return;
      reflect(a.currentTime, false);
      latest.current.onTimeChange?.(a.currentTime);
    });
    on("ended", () => {
      line.current?.setPlace(1, false);
      reflect(latest.current.duration || a.duration, false);
      stop(true);
    });
    on("error", fail);
    audio.current = a;
    return a;
  }, [fail, line, reflect, stop]);

  const load = useCallback(
    (u: string, preload: "auto" | "metadata") => {
      const a = player();
      a.preload = preload;
      loaded.current = true;
      a.src = u;
      return a;
    },
    [player],
  );

  /** Gets the file ready, without a sound, when someone reaches for Play. */
  const warm = () => {
    if (failed || loaded.current || wants.current) return;
    resolve().then(
      (u) => {
        if (!loaded.current && !wants.current) load(u, "auto");
      },
      () => {}, // Play will say so
    );
  };

  const play = useCallback(async () => {
    const a = player();
    if (playingNow !== pause) playingNow?.();
    playingNow = pause;
    if (!wants.current) latest.current.onPlayingChange?.(true);
    wants.current = true;
    setPlaying(true);
    setFailed(false);
    const total = latest.current.duration;
    if (total && time.current >= total - 0.05) {
      line.current?.setPlace(0, true);
      reflect(0, true);
    }
    try {
      if (!loaded.current) {
        setWaiting(true);
        a.src = SILENCE;
        a.play().catch(() => {});
        const u = await resolve();
        if (!wants.current) return;
        if (!loaded.current) load(u, "auto");
      }
      a.playbackRate = latest.current.speed;
      if (Math.abs(a.currentTime - time.current) > 0.03) a.currentTime = time.current;
      await a.play();
    } catch (error) {
      const name = (error as Error)?.name;
      if (name === "AbortError") return; // paused, or moved on, before it began
      if (name === "NotAllowedError") return pause(); // the browser wants another press
      fail();
    }
  }, [fail, line, load, pause, player, reflect, resolve]);

  /** Tries again from the beginning: a new link, a new download. */
  const retry = () => {
    button.current?.focus({ preventScroll: true }); // "Try again" is about to go
    url.current = null;
    loaded.current = false;
    audio.current?.removeAttribute("src");
    setFailed(false);
    if (peaks || measured) void play();
    else setAttempt((n) => n + 1);
  };

  const toggle = () => {
    stopCoast();
    if (failed) retry();
    else if (wants.current) pause();
    else void play();
  };

  // no peaks given: read the file once it's on screen
  useEffect(() => {
    if (givenPeaks || measured || !seen || failed) return;
    let live = true;
    (async () => {
      const u = await resolve();
      try {
        const response = await fetch(u);
        if (!response.ok) throw new Error(String(response.status));
        const file = await response.blob();
        const found = await measurePeaks(await file.arrayBuffer());
        if (!live) return;
        // the sound is already here, so play it from here
        if (!loaded.current) {
          ownUrl.current = URL.createObjectURL(file);
          url.current = Promise.resolve(ownUrl.current);
        }
        setMeasured(found);
      } catch {
        // it can't be read from here (another origin, say), but it may still play: draw it even
        if (!live) return;
        const a = loaded.current ? player() : load(u, "metadata");
        if (a.readyState < 1)
          await new Promise<void>((ok, no) => {
            a.addEventListener("loadedmetadata", () => ok(), { once: true });
            a.addEventListener("error", () => no(a.error), { once: true });
          });
        if (live) setMeasured({ peaks: null, duration: a.duration });
      }
    })().catch(() => live && fail());
    return () => {
      live = false;
    };
  }, [givenPeaks, measured, seen, failed, attempt, resolve, player, load, fail]);

  useEffect(
    () => () => {
      if (playingNow === pause) playingNow = null;
      wants.current = sounding.current = loaded.current = false;
      audio.current?.pause();
      audio.current?.removeAttribute("src");
      audio.current = null;
      void scrub.current?.ctx.close();
      scrub.current = null;
      if (ownUrl.current) URL.revokeObjectURL(ownUrl.current);
    },
    [pause],
  );

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);

  /* ---- moving about ---- */

  /** Moves the recording to a time. The pen is there at once; with `run`, the ink follows it there. */
  function moveTo(t: number, how: "run" | "jump" | "drag") {
    const { duration: total, onTimeChange: tell } = latest.current;
    if (!total) return;
    const to = clamp(t, 0, total);
    // in a drag, ink still catching up from the first press goes on doing so
    if (how === "drag") line.current?.follow(to / total);
    else line.current?.setPlace(to / total, how === "run");
    if (scrub.current && (gesture.current?.resume || coast.current?.resume)) {
      const now = performance.now();
      const pace = Math.abs(to - time.current) / Math.max(0.004, (now - scrub.current.last) / 1000);
      scrub.current.last = now;
      if (pace > 0.05) scrub.current.play?.(to, 0.25 + pace * 0.25);
    }
    reflect(to, false);
    tell?.(to);
  }

  function stopCoast() {
    if (!coast.current) return;
    coast.current = null;
    setScrubbing(false);
    line.current?.setHand(null);
  }

  /** The hand has let go: the sound picks up from here if it was playing. */
  function land(resume: boolean) {
    coast.current = null;
    setScrubbing(false);
    setTold(time.current);
    line.current?.setHand(null);
    void scrub.current?.ctx.suspend();
    if (loaded.current && audio.current) audio.current.currentTime = time.current;
    if (resume) void play();
    else line.current?.setRunning(false);
  }

  /** From the keyboard, a passage or a tap: straight there, and playing on if it was playing. */
  function seek(t: number, how: "run" | "jump") {
    const resume = !!coast.current?.resume;
    stopCoast();
    moveTo(t, how);
    setTold(time.current);
    if (loaded.current && audio.current) audio.current.currentTime = time.current;
    if (resume) void play();
  }

  /** One frame of whatever is moving the pen: a throw, or the sound itself. */
  function frame(dt: number): boolean {
    const l = line.current;
    const total = latest.current.duration;
    if (!l || !total) return false;
    const c = coast.current;
    if (c) {
      // thrown: the pen keeps the speed it was let go with, and comes to rest
      c.v *= Math.exp(-dt / 0.15);
      const t = clamp(time.current + c.v * dt, 0, total);
      const pace = Math.abs(c.v) * (width / total); // px a second
      moveTo(t, "drag");
      if (pace < 14 || t === 0 || t === total) land(c.resume);
      else l.setHand({ x: l.xOf(t / total), y: FORM[size].line - 30, pull: Math.min(0.9, pace * 0.004) }, true);
      return true;
    }
    if (sounding.current && !gesture.current?.live && audio.current) {
      // the element's clock moves in steps in some browsers: run our own, and lean on it
      const real = audio.current.currentTime;
      const guess = time.current + dt * latest.current.speed;
      const t = Math.min(total, Math.abs(real - guess) > 0.12 ? real : guess + (real - guess) * 0.08);
      l.follow(t / total);
      reflect(t, false);
      return true;
    }
    return false;
  }

  /* ---- the hand ---- */

  const point = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** The time under the hand, on a small flag above the writing. */
  function showFlag(p: number | null) {
    const el = flag.current;
    const l = line.current;
    if (!el || !l) return;
    if (p === null) {
      delete el.dataset.on;
      return;
    }
    const at = clamp(p, 0, 1);
    el.dataset.on = "";
    el.textContent = clock(at * duration, duration < 600);
    const half = el.offsetWidth / 2;
    el.style.transform = `translateX(${clamp(l.xOf(at) + l.slantAt(18), half - 4, width - half + 4) - half}px)`;
  }

  /** Past either end the hand can still pull, less and less: the pen stays put and bends toward it. */
  function pulling(x: number, y: number) {
    const l = line.current!;
    const at = x - l.slantAt(clamp(y, 0, FORM[size].height));
    const end = clamp(at, l.xOf(0), l.xOf(1));
    const over = (size === "md" ? 24 : 12) * Math.sign(at - end) * (1 - Math.exp(-Math.abs(at - end) / 80));
    return { x: end + over * 1.4, y, over };
  }

  function begin(g: Gesture) {
    g.live = true;
    g.resume = wants.current;
    coast.current = null;
    setScrubbing(true);
    if (wants.current) {
      sounding.current = false;
      audio.current?.pause();
      if (audibleScrub && duration <= 240) hear();
    }
    line.current?.setRunning(false);
  }

  /** Lets the recording be heard under the hand. It's decoded the first time it's grabbed while playing. */
  function hear() {
    if (scrub.current) {
      void scrub.current.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    const s: Scrub = { ctx, play: null, last: 0 };
    scrub.current = s;
    resolve()
      .then((u) => fetch(u))
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((b) => (s.play = createScrubber(ctx, b)))
      .catch(() => {}); // it stays silent under the hand
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const l = line.current;
    if (!l || e.button !== 0 || !duration || gesture.current) return;
    const { x, y } = point(e);
    const touch = e.pointerType === "touch";
    const g: Gesture = { id: e.pointerId, x0: x, y0: y, from: time.current, live: false, resume: false, trail: [{ x, t: e.timeStamp }] };
    gesture.current = g;
    l.setHand({ x: x - l.slantAt(y), y, pull: 0.85 }, !touch);
    // a finger may be about to scroll the page: the strokes answer it, but the time waits until it's clear.
    // One that lands on a moving pen catches it.
    if (touch && !coast.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    l.setRing(false);
    begin(g);
    if (touch) return;
    moveTo(l.placeOf(x, y) * duration, "run");
    showFlag(l.placeOf(x, y));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const l = line.current;
    if (!l || !duration) return;
    const { x, y } = point(e);
    const g = gesture.current;
    if (!g) {
      // passing over: the strokes notice, and the flag says when
      if (e.pointerType === "touch" || coast.current) return;
      l.setHand({ x: x - l.slantAt(y), y, pull: 0.34 });
      showFlag(l.placeOf(x, y));
      return;
    }
    if (g.id !== e.pointerId) return;
    if (!g.live) {
      const dx = Math.abs(x - g.x0);
      if (dx < 6 || dx < Math.abs(y - g.y0)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      begin(g);
      moveTo(l.placeOf(x, y) * duration, "run");
    }
    g.trail.push({ x, t: e.timeStamp });
    while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 90) g.trail.shift();
    moveTo(l.placeOf(x, y) * duration, "drag");
    l.setHand({ ...pulling(x, y), pull: 1 }, true);
    showFlag(l.placeOf(x, y));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    const { x, y } = point(e);
    if (e.pointerType === "touch") showFlag(null);
    if (!g.live) {
      // a tap
      line.current?.setHand(null);
      seek(line.current!.placeOf(x, y) * duration, "run");
      return;
    }
    const a = g.trail[0];
    const b = g.trail[g.trail.length - 1];
    const v = b.t - a.t > 8 && e.timeStamp - b.t < 60 ? (b.x - a.x) / (b.t - a.t) : 0;
    if (Math.abs(v) > 0.35 && !prefersStill()) {
      coast.current = { v: (clamp(v, -2.4, 2.4) * 1000 * duration) / width, resume: g.resume };
      line.current?.wake();
    } else land(g.resume);
  };

  /** Escape, or the browser took the gesture to scroll: back to where it was. */
  const cancel = () => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    showFlag(null);
    line.current?.setHand(null);
    if (!g.live) return;
    moveTo(g.from, "run");
    land(g.resume);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !duration) return;
    if (e.key !== "Shift") line.current?.setRing(true);
    if (e.key === "Escape" && gesture.current?.live) {
      e.preventDefault();
      e.stopPropagation();
      return cancel();
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) toggle();
      return;
    }
    const t = time.current;
    const step = (duration > 60 ? 5 : 1) * (e.shiftKey ? 5 : 1);
    const starts = parts.filter((p) => p.passage >= 0).map((p) => p.from * duration);
    const to = {
      ArrowRight: t + step,
      ArrowUp: t + step,
      ArrowLeft: t - step,
      ArrowDown: t - step,
      PageDown: starts.length ? (starts.find((s) => s > t + 0.05) ?? duration) : t + step * 5,
      PageUp: starts.length ? (starts.reverse().find((s) => s < t - 0.8) ?? 0) : t - step * 5,
      Home: 0,
      End: duration,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    seek(to, "jump");
  };

  /* ---- names under the braces ---- */

  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const named = useMemo(() => (size === "md" ? parts.filter((p) => p.passage >= 0) : []), [parts, size]);
  useIsoLayoutEffect(() => {
    if (!named.length || !width) return;
    const fit = () => {
      const at = (p: number) => START + p * (width - MARGIN);
      const set: { x: number; w: number }[] = [];
      // the current name goes down first; the others take the room that's left, in order
      const order = [...named].sort((a, b) => Number(b.passage === current) - Number(a.passage === current));
      for (const { from, to, passage } of order) {
        const el = names.current[passage];
        const on = passage === current;
        const full = el?.querySelector<HTMLElement>("[data-slot=moon-score-name]")?.offsetWidth ?? 0;
        const w = on ? Math.min(full, width) : full * NAME_ASIDE;
        const mid = (at(from) + at(to)) / 2 - 6;
        const room = at(to) - at(from);
        let x = clamp(mid, w / 2, width - w / 2);
        // a name steps aside for one already down, as long as it's still under its own brace
        for (const other of set) {
          const apart = (other.w + w) / 2 + 12;
          if (Math.abs(x - other.x) < apart) x = clamp(other.x + (mid < other.x ? -apart : apart), w / 2, width - w / 2);
        }
        const fits = on || (Math.abs(x - mid) <= Math.max(6, room * 0.3) && w <= room * 1.4 && set.every((o) => Math.abs(x - o.x) > (o.w + w) / 2 + 9));
        if (fits) set.push({ x, w });
        el?.style.setProperty("--score-shift", `${(fits ? x - mid : 0).toFixed(1)}px`);
        el?.style.setProperty("--score-wide", `${w.toFixed(1)}px`);
        el?.style.setProperty("--score-fit", (Math.min(1, width / (full || 1))).toFixed(3));
        el?.toggleAttribute("data-crowded", !fits);
      }
    };
    fit();
    // the names are measured again once their face has loaded
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
    };
  }, [named, width, current]);

  const busy = waiting && playing;
  const passageName = current >= 0 ? passages?.[current]?.name : undefined;

  return (
    <div role="group" aria-label={label} data-slot="moon-score" data-size={size} data-playing={playing ? "" : undefined} className={cn("moon-score", className)}>
      <div className="moon-score-sheet">
        <div ref={stage} data-slot="moon-score-stage" className="moon-score-stage" dir="ltr">
          <canvas ref={canvas} aria-hidden className="moon-score-line" />
          <span ref={flag} aria-hidden className="moon-score-flag" data-held={scrubbing ? "" : undefined} />
          <div
            role="slider"
            tabIndex={duration ? 0 : -1}
            aria-label={`${label}, position`}
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(told)}
            aria-valuetext={duration ? `${spoken(told)} of ${spoken(duration)}${passageName ? `, ${passageName}` : ""}` : "Not loaded"}
            aria-disabled={!duration || undefined}
            data-slot="moon-score-slider"
            className="moon-score-slider"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={cancel}
            onLostPointerCapture={() => gesture.current?.live && cancel()}
            onPointerLeave={() => {
              if (gesture.current?.live) return;
              showFlag(null);
              if (!coast.current) line.current?.setHand(null);
            }}
            onKeyDown={onKeyDown}
            onFocus={(e) => line.current?.setRing(e.currentTarget.matches(":focus-visible"))}
            onBlur={() => line.current?.setRing(false)}
          />
        </div>

        {named.length > 0 && (
          <ol data-slot="moon-score-passages" aria-label="Passages" className="moon-score-passages">
            {named.map(({ from, to, passage: k }) => {
              const p = passages![k];
              return (
                <li
                  key={p.id ?? p.name}
                  style={{ left: `calc(${START}px + (100% - ${MARGIN}px) * ${from.toFixed(5)})`, width: `calc((100% - ${MARGIN}px) * ${(to - from).toFixed(5)})` }}
                >
                  <button
                    ref={(el) => {
                      names.current[k] = el;
                    }}
                    type="button"
                    aria-current={k === current ? "true" : undefined}
                    aria-label={`${p.name}, from ${spoken(p.start)}`}
                    className="moon-score-passage"
                    onClick={() => seek(p.start, "run")}
                    onPointerEnter={(e) => e.pointerType !== "touch" && line.current?.setHovered(parts.findIndex((x) => x.passage === k))}
                    onPointerLeave={() => line.current?.setHovered(-1)}
                  >
                    <span data-slot="moon-score-name" className="moon-score-name">
                      {p.name}
                    </span>
                    <span className="moon-score-range">
                      {clock(p.start)} – {clock(to * duration)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div data-slot="moon-score-controls" className="moon-score-controls">
        <Button
          ref={button}
          size={size === "md" ? "icon-lg" : "icon"}
          variant={size === "md" ? "primary" : "secondary"}
          aria-label={playing ? "Pause" : "Play"}
          data-loading={busy ? "" : undefined}
          aria-busy={busy || undefined}
          className="moon-score-play"
          onPointerEnter={warm}
          onFocus={warm}
          onClick={toggle}
        >
          <PlayMark playing={playing} />
        </Button>
        {failed ? (
          <p role="status" className="moon-score-note">
            This recording didn’t load.{" "}
            <button type="button" className="moon-score-retry moon-target" onClick={retry}>
              Try again
            </button>
          </p>
        ) : (
          <>
            {loading ? (
              <p role="status" className="moon-score-note">
                Loading<span className="sr-only"> {label}</span>
              </p>
            ) : (
              <p className="moon-score-time tabular-nums">
                <span className="moon-score-now">{clock(second)}</span>
                <span className="moon-score-of">
                  <span aria-hidden> / </span>
                  <span className="sr-only"> of </span>
                  {duration ? clock(duration) : "–:––"}
                </span>
              </p>
            )}
            {speeds.length > 1 && (
              <button
                type="button"
                className="moon-score-speed moon-target tabular-nums"
                aria-label={`Speed, ${speed} times`}
                onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}
              >
                {speed}×
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Play and pause, made with the same pen: a filled wedge, and two strokes at the slant of the writing. */
function PlayMark({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="moon-score-mark" data-playing={playing ? "" : undefined}>
      <path className="moon-score-mark-play" d="M6.3 3.5C6.4 2.8 7 2.6 7.6 2.9 10.7 4.5 13.6 6.4 16.3 8.8 17 9.4 17 10.2 16.3 10.8 13.6 13.2 10.8 15.2 7.7 16.9 7.1 17.2 6.4 17 6.3 16.3 5.9 12 5.9 7.8 6.3 3.5Z" />
      <path className="moon-score-mark-pause" d="M8 3.6C8.9 3.2 9.7 3.5 9.6 4.3L7.7 15.6C7.5 16.7 5.6 17 5.5 16 5.4 14.9 7.1 4.4 7.2 4.2 7.3 3.9 7.6 3.7 8 3.6Z M13.6 3.5C14.5 3.1 15.3 3.4 15.2 4.2L13.3 15.5C13.1 16.6 11.2 16.9 11.1 15.9 11 14.8 12.7 4.3 12.8 4.1 12.9 3.8 13.2 3.6 13.6 3.5Z" />
    </svg>
  );
}

export type ScoreLineProps = {
  /** Loudness from start to end, 0–1. */
  peaks: readonly number[];
  /** How much is inked, 0–1. When it changes, the pen writes its way there. */
  progress?: number;
  /** How long that takes, in ms. Default 900. */
  pace?: number;
  /** Where passages start, 0–1: the pen lifts between them. */
  breaks?: readonly number[];
  size?: "md" | "sm";
  className?: string;
};

/** The drawing on its own, for a list, a link preview or a picture of a recording. Decorative: name the recording beside it. */
export function ScoreLine({ peaks, progress = 0, pace = 900, breaks, size = "sm", className }: ScoreLineProps) {
  const run = useRef({ from: progress, to: progress, t: 1 });
  const { canvas, line } = useLine(size, (dt) => {
    const r = run.current;
    if (r.t >= 1) return false;
    r.t = Math.min(1, r.t + (dt * 1000) / pace);
    const e = r.t < 1 ? 1 - (1 - r.t) ** 2.2 : 1;
    line.current?.follow(r.from + (r.to - r.from) * e);
    if (r.t >= 1) line.current?.setRunning(false);
    return true;
  });
  useIsoLayoutEffect(() => {
    const ends = [...(breaks ?? []), 1];
    line.current?.setParts(ends.map((to, i) => ({ from: i ? ends[i - 1] : 0, to, passage: -1 })));
    line.current?.setPeaks(peaks, false);
    line.current?.settle(run.current.to);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- breaks by value
  }, [peaks, breaks?.join(), line, size]);
  useEffect(() => {
    const r = run.current;
    if (progress === r.to && r.t >= 1) return;
    const e = r.t < 1 ? 1 - (1 - r.t) ** 2.2 : 1;
    const from = r.from + (r.to - r.from) * e;
    run.current = { from, to: progress, t: prefersStill() ? 0.999 : 0 };
    line.current?.setRunning(true);
  }, [progress, line]);
  return (
    <span aria-hidden data-slot="moon-score-line" data-size={size} className={cn("moon-score-stage", className)}>
      <canvas ref={canvas} className="moon-score-line" />
    </span>
  );
}
