"use client";

import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./witness.css";

/*
 * Witness: a page that shows what each of its claims rests on.
 *
 * Sourced phrases carry a broken pencil underline and a dot. Choose one and
 * its source opens in the margin at once, while a single pencil line leaves
 * the dot, runs under the words, turns up or down through the gutter and
 * closes a bracket round the exact sentence. When it lands, that sentence
 * comes up to full ink and the rest of the passage steps back.
 *
 * There is only ever one line. Choose again while it's travelling and the tip
 * swings to the new source from where it is, at the speed it was going, while
 * the other end is laid to the new dot (every point of the line is a spring
 * about its place on the new route, so it can be caught at any moment).
 * Choose a source instead and the line is drawn the other way: back through
 * the gutter to every claim that rests on it, gathered in a brace.
 *
 * It is honest. The quotation is looked for in the passage; if it isn't there,
 * or nothing was cited, the line has nowhere to go and ends in a question mark.
 *
 * Where there's no room for a margin, the source is a slip that comes out from
 * under the line of text and lies over the lines below. The words never move.
 *
 * Drawing is one canvas, only as large as the line, and one loop that stops
 * when the pencil does. Under reduced motion the line is simply there.
 */

export type WitnessSource = {
  id: string;
  title: string;
  /** Who and when: “Ines Marlow, 15 Jan 2027”. */
  detail?: string;
  /** The mark of where it’s from. It takes the place of the number. */
  icon?: React.ReactNode;
  /** The text of the source, or the part of it that matters. Long passages are trimmed round the quotation. */
  passage: string;
  /** Where the original lives. Opens at the quoted sentence in browsers that support text fragments. */
  href?: string;
};

export type Citation = {
  /** The id of a source. */
  source: string;
  /** The words in its passage that prove the claim, as they stand there. */
  quote: string;
};

export type WitnessProps = {
  sources: WitnessSource[];
  /** The page: ordinary prose, with `<Claim>` round each sourced phrase. */
  children: React.ReactNode;
  /** The claim whose source is showing. Use with `onClaimChange`. */
  claim?: string | null;
  defaultClaim?: string | null;
  /** Start from a source instead, with every claim that rests on it. */
  defaultSource?: string;
  onClaimChange?: (claim: string | null) => void;
  /** Names the column of sources. Default “Sources”. */
  label?: string;
  /** `auto` keeps the sources in the margin where there's room for one. */
  layout?: "auto" | "margin" | "inset";
  className?: string;
};

export type ClaimProps = {
  /** A stable name for `claim`, `defaultClaim` and `onClaimChange`. */
  id?: string;
  source?: string;
  quote?: string;
  /** For a claim with more than one source. Choosing it again goes to the next. */
  cites?: Citation[];
  className?: string;
  children: React.ReactNode;
};

/** Narrower than this, there is no margin to put a source in. */
const ROOM = 540;

/* ------------------------------------------------------------- quotations */

/** A text with its case, spacing and typographer's marks evened out, and where each character came from. */
function even(text: string) {
  let out = "";
  const from: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/\s/.test(c)) {
      if (out.endsWith(" ")) continue;
      c = " ";
    } else if (/[‘’‛′]/.test(c)) c = "'";
    else if (/[“”„″]/.test(c)) c = '"';
    else if (/[‐‑‒–—−]/.test(c)) c = "-";
    else c = c.toLowerCase().length === 1 ? c.toLowerCase() : c;
    out += c;
    from.push(i);
  }
  return { out, from };
}

/** Where a quotation stands in a passage, or null. Forgives case, spacing and the shape of quotes and dashes, nothing else. */
export function findQuote(passage: string, quote: string): [number, number] | null {
  const page = even(passage);
  const words = even(quote.trim()).out;
  if (!words) return null;
  const at = page.out.indexOf(words);
  return at < 0 ? null : [page.from[at], page.from[at + words.length - 1] + 1];
}

/** The sentence that comes nearest to a quotation that isn't there, if one comes near at all. */
function nearest(passage: string, quote: string): [number, number] | null {
  const words = (t: string) => new Set(even(t).out.match(/[\p{L}\p{N}]+/gu) ?? []);
  const wanted = words(quote);
  let best: [number, number] | null = null;
  let score = 0.5;
  let at = 0;
  for (const part of passage.split(/(?<=[.!?]["”’)]?)(?=\s)/)) {
    const has = words(part);
    const share = [...wanted].filter((w) => has.has(w)).length / Math.max(1, wanted.size);
    if (share > score) {
      score = share;
      best = [at + part.length - part.trimStart().length, at + part.length];
    }
    at += part.length;
  }
  return best;
}

type Piece = { text: string; cited: boolean };

/** The quoted sentences and enough round them to judge them by. */
function excerpt(passage: string, ranges: [number, number][], around = 150): Piece[] {
  const spans = ranges.toSorted((a, b) => a[0] - b[0]).reduce<[number, number][]>((all, [a, b]) => {
    const last = all[all.length - 1];
    if (last && a < last[1]) last[1] = Math.max(last[1], b);
    else all.push([a, b]);
    return all;
  }, []);
  const before = (text: string) => {
    const t = text.trim();
    if (t.length <= around) return t;
    const cut = t.slice(-around);
    return `… ${cut.slice(cut.search(/\s/) + 1)}`;
  };
  const after = (text: string) => {
    const t = text.trim();
    if (t.length <= around) return t;
    return `${t.slice(0, around).replace(/\s+\S*$/, "")} …`;
  };
  if (!spans.length) return [{ text: after(passage), cited: false }];
  const out: Piece[] = [];
  spans.forEach(([a, b], i) => {
    const gap = passage.slice(i ? spans[i - 1][1] : 0, a);
    const lead = i === 0 ? before(gap) : gap.trim().length > around * 2 ? `${after(gap)} ${before(gap)}` : gap.trim();
    if (lead) out.push({ text: lead, cited: false });
    out.push({ text: passage.slice(a, b).trim(), cited: true });
  });
  const tail = after(passage.slice(spans[spans.length - 1][1]));
  if (tail) out.push({ text: tail, cited: false });
  return out;
}

/** A link that opens at the sentence, where the browser can. */
function linkTo(href: string, quote?: string) {
  if (!quote || href.includes(":~:") || !/^https?:/.test(href)) return href;
  const words = quote.trim().split(/\s+/);
  const part = (w: string[]) => encodeURIComponent(w.join(" ")).replace(/-/g, "%2D");
  const text = words.length > 10 ? `${part(words.slice(0, 5))},${part(words.slice(-4))}` : part(words);
  return `${href}${href.includes("#") ? "" : "#"}:~:text=${text}`;
}

/** What’s said under a passage that doesn’t contain the words quoted from it. */
const misquoted = (near: boolean) => (near ? "Quoted here as" : "Not in this source:");
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/* ----------------------------------------------------------------- pencil */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

/** One wandering value, -1 to 1: the tremor of a hand, or how evenly it presses. */
function tremor(seed: number) {
  const rand = seeded(seed);
  const v = Array.from({ length: 256 }, () => rand() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = v[((i % 256) + 256) % 256];
    const b = v[(((i + 1) % 256) + 256) % 256];
    return a + (b - a) * f * f * (3 - 2 * f);
  };
}

const TILE = 256;
const PRESSES = 7;
let teeth: Float32Array | null = null;
/** The tooth of the paper: how high it stands at each point of one tile. */
function tooth() {
  if (teeth) return teeth;
  const n = TILE;
  const rand = seeded(7);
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
  const broad = field(4, 4);
  teeth = grit.map((v, i) => fine[i] * 0.74 + v * 0.5 + broad[i] * 0.16);
  return teeth;
}
const leads = new Map<string, HTMLCanvasElement[]>();
/** What a lead leaves on the paper, from the lightest press to the heaviest, in one colour. */
function lead(colour: string) {
  const kept = leads.get(colour);
  if (kept) return kept;
  const height = tooth();
  const tiles = Array.from({ length: PRESSES }, (_, k) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = TILE;
    const c = tile.getContext("2d")!;
    const image = c.createImageData(TILE, TILE);
    const reach = 1.6 - ((k + 1) / PRESSES) * 3.2;
    for (let i = 0; i < height.length; i++) image.data[i * 4 + 3] = 255 * smooth(reach - 0.75, reach + 0.95, height[i]);
    c.putImageData(image, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = colour;
    c.fillRect(0, 0, TILE, TILE);
    return tile;
  });
  if (leads.size > 5) leads.clear();
  leads.set(colour, tiles);
  return tiles;
}

type Point = [number, number];

/** A stroke of the pencil: where it goes, how hard it presses, and when it gets to each point. */
type Stroke = {
  n: number;
  x: Float32Array;
  y: Float32Array;
  /** Pressure, 0–1. */
  p: Float32Array;
  /** Length so far. */
  s: Float32Array;
  /** Milliseconds from its start. */
  t: Float32Array;
  ms: number;
};

const STEP = 1.6;

/** Points along straight lines and Bézier curves, evenly spaced. */
function route(from: Point) {
  const rough: Point[] = [from];
  const last = () => rough[rough.length - 1];
  const api = {
    curve(a: Point, b: Point, to: Point) {
      const o = last();
      const long = Math.hypot(a[0] - o[0], a[1] - o[1]) + Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(to[0] - b[0], to[1] - b[1]);
      const n = Math.max(6, Math.ceil(long / 1.2));
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const u = 1 - t;
        rough.push([
          u * u * u * o[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * to[0],
          u * u * u * o[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * to[1],
        ]);
      }
      return api;
    },
    line(to: Point) {
      const o = last();
      const n = Math.max(1, Math.ceil(Math.hypot(to[0] - o[0], to[1] - o[1]) / 1.2));
      for (let i = 1; i <= n; i++) rough.push([o[0] + ((to[0] - o[0]) * i) / n, o[1] + ((to[1] - o[1]) * i) / n]);
      return api;
    },
    /** A corner turned by a hand: almost square. */
    corner(at: Point, to: Point, r = 2.4) {
      const o = last();
      const a = Math.hypot(at[0] - o[0], at[1] - o[1]) || 1;
      const b = Math.hypot(to[0] - at[0], to[1] - at[1]) || 1;
      const k = Math.min(r, a / 2, b / 2);
      const p: Point = [at[0] - ((at[0] - o[0]) / a) * k, at[1] - ((at[1] - o[1]) / a) * k];
      const q: Point = [at[0] + ((to[0] - at[0]) / b) * k, at[1] + ((to[1] - at[1]) / b) * k];
      return api.line(p).curve(at, at, q).line(to);
    },
    get points() {
      return rough;
    },
  };
  return api;
}

type Hand = {
  seed: number;
  /** How far the line wanders from true. */
  wander?: number;
  press: (u: number, s: number, long: number) => number;
  /** Speed in px/ms: cruising, arriving into the stroke, and leaving it. */
  pace: number;
  into?: number;
  outOf?: number;
  /** Gathers and gives up speed, px/ms². */
  brake?: number;
};

function stroke(rough: Point[], hand: Hand): Stroke {
  // evenly spaced
  const xs: number[] = [rough[0][0]];
  const ys: number[] = [rough[0][1]];
  let carry = 0;
  for (let i = 1; i < rough.length; i++) {
    const [ax, ay] = rough[i - 1];
    const [bx, by] = rough[i];
    const d = Math.hypot(bx - ax, by - ay);
    let at = STEP - carry;
    while (at <= d) {
      xs.push(ax + ((bx - ax) * at) / d);
      ys.push(ay + ((by - ay) * at) / d);
      at += STEP;
    }
    carry = d - (at - STEP);
  }
  const end = rough[rough.length - 1];
  if (xs.length < 3 || Math.hypot(end[0] - xs[xs.length - 1], end[1] - ys[ys.length - 1]) > STEP * 0.4) {
    xs.push(end[0]);
    ys.push(end[1]);
  } else {
    xs[xs.length - 1] = end[0];
    ys[ys.length - 1] = end[1];
  }
  const n = xs.length;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const s = new Float32Array(n);
  const p = new Float32Array(n);
  const t = new Float32Array(n);
  const long = (n - 1) * STEP;
  const slow = tremor(hand.seed);
  const quick = tremor(hand.seed + 9);
  const wander = hand.wander ?? 0.7;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const dx = xs[b] - xs[a];
    const dy = ys[b] - ys[a];
    const d = Math.hypot(dx, dy) || 1;
    const at = i * STEP;
    // both ends stay put, so strokes still meet
    const hold = smooth(0, 14, at) * smooth(0, 14, long - at);
    const off = (slow(at / 46) * wander + quick(at / 9) * 0.17) * hold;
    x[i] = xs[i] - (dy / d) * off;
    y[i] = ys[i] + (dx / d) * off;
    s[i] = i ? s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]) : 0;
  }
  const total = s[n - 1] || 1;
  // a hand slows for a bend and picks up again after it
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 3);
    const b = Math.min(n - 1, i + 3);
    const m1x = x[i] - x[a];
    const m1y = y[i] - y[a];
    const m2x = x[b] - x[i];
    const m2y = y[b] - y[i];
    const turn = Math.abs(Math.atan2(m1x * m2y - m1y * m2x, m1x * m2x + m1y * m2y)) / (3 * STEP);
    v[i] = Math.max(0.2, hand.pace / (1 + turn * 13));
    p[i] = clamp(hand.press(s[i] / total, s[i], total) * (1 + 0.14 * slow(s[i] / 30 + 70)), 0.05, 1);
  }
  const brake = hand.brake ?? 0.011;
  v[0] = Math.min(v[0], hand.into ?? 0.3);
  v[n - 1] = Math.min(v[n - 1], hand.outOf ?? 0.12);
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 0.013 * STEP));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * STEP));
  for (let i = 1; i < n; i++) t[i] = t[i - 1] + (2 * (s[i] - s[i - 1])) / (v[i] + v[i - 1]);
  return { n, x, y, s, p, t, ms: t[n - 1] };
}

function backwards(st: Stroke): Stroke {
  const flip = (a: Float32Array, whole = 0) => Float32Array.from(a, (_, i) => (whole ? whole - a[a.length - 1 - i] : a[a.length - 1 - i]));
  return { ...st, x: flip(st.x), y: flip(st.y), p: flip(st.p), s: flip(st.s, st.s[st.n - 1]), t: flip(st.t, st.ms) };
}

/** How far along a stroke the pencil is, as a fractional sample. */
function reached(st: Stroke, ms: number) {
  if (ms <= 0) return -1;
  if (ms >= st.ms) return st.n - 1;
  let lo = 0;
  let hi = st.n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (st.t[mid] <= ms) lo = mid;
    else hi = mid;
  }
  return lo + (ms - st.t[lo]) / Math.max(1e-3, st.t[hi] - st.t[lo]);
}

/** One of the line's strokes: the part under the words, the way across, or a mark at the end of it. */
type Laid = { stroke: Stroke; at: number; part: "words" | "way" | "mark" };
type Dot = { x: number; y: number; r: number; at: number };

type Plan = {
  /** What it joins, so the same line isn't drawn twice. */
  key: string;
  claim?: string;
  laid: Laid[];
  dots: Dot[];
  /** Width of the lead. */
  lead: number;
  ends: number;
};

/** Where every point of the way still is, relative to its place on the new route: it settles as a spring. */
type Swing = { at: number; x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array };
const SWING = 0.0115; // per ms, critically damped: a throw of any size is home in about half a second

const FADE = 260;

type Pencil = ReturnType<typeof createPencil>;

function createPencil(canvas: HTMLCanvasElement, landed: (done: boolean) => void) {
  const ctx = canvas.getContext("2d")!;
  let dpr = 1;
  let ox = 0;
  let oy = 0;
  let wide = 0;
  let high = 0;
  let colour = "#000";
  let patterns: CanvasPattern[] = [];
  let plan: Plan | null = null;
  let began = 0;
  let swing: Swing | null = null;
  let ghosts: { laid: Laid[]; dots: Dot[]; lead: number; upTo: number; at: number }[] = [];
  let raf = 0;
  let done = true;

  /** The strokes as the ribbon a lead leaves: a soft smear, and the grain that catches on it. */
  function ribbon(x: Float32Array, y: Float32Array, p: Float32Array, from: number, to: number, w: number) {
    // `to` may fall between samples, so the tip moves smoothly
    const last = Math.floor(to);
    const part = to - last;
    const count = last - from + 1 + (part > 0.02 && last + 1 < x.length ? 1 : 0);
    if (count < 2) return;
    const px = (k: number) => (from + k <= last ? x[from + k] : x[last] + (x[last + 1] - x[last]) * part);
    const py = (k: number) => (from + k <= last ? y[from + k] : y[last] + (y[last + 1] - y[last]) * part);
    const left: number[] = [];
    ctx.beginPath();
    for (let k = 0; k < count; k++) {
      const a = Math.max(0, k - 1);
      const b = Math.min(count - 1, k + 1);
      let tx = px(b) - px(a);
      let ty = py(b) - py(a);
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const h = w * (0.7 + 0.4 * p[Math.min(from + k, p.length - 1)]) * 0.5;
      if (k === 0) ctx.moveTo(px(k) + ty * h, py(k) - tx * h);
      else ctx.lineTo(px(k) + ty * h, py(k) - tx * h);
      left.push(px(k) - ty * h, py(k) + tx * h);
    }
    for (let k = left.length - 2; k >= 0; k -= 2) ctx.lineTo(left[k], left[k + 1]);
    ctx.closePath();
    ctx.fill();
  }

  /** `run` samples at a time, so the press can change along the way. */
  function trace(x: Float32Array, y: Float32Array, p: Float32Array, to: number, w: number, alpha: number) {
    const run = 9;
    if (alpha <= 0) return;
    for (const pass of [0, 1]) {
      for (let i = 0; i < to; i += run) {
        const press = p[Math.min(p.length - 1, i + (run >> 1))];
        if (pass === 0) {
          ctx.fillStyle = colour;
          ctx.globalAlpha = alpha * (0.16 + 0.34 * press);
        } else {
          ctx.fillStyle = patterns[clamp(Math.round((press * 1.02 - 0.06) * PRESSES), 1, PRESSES) - 1];
          ctx.globalAlpha = alpha * (0.42 + 0.34 * press);
        }
        ribbon(x, y, p, i, Math.min(to, i + run), w * (pass ? 1 : 1.12));
      }
    }
  }

  function blot(d: Dot, grow: number, alpha: number) {
    for (const pass of [0, 1]) {
      ctx.fillStyle = pass ? patterns[PRESSES - 1] : colour;
      ctx.globalAlpha = alpha * (pass ? 0.8 : 0.55);
      ctx.beginPath();
      // round by hand: a little flat on one side
      ctx.ellipse(d.x, d.y, d.r * grow, d.r * grow * 0.9, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The way across as it lies now, still swinging or settled. */
  function lie(st: Stroke, now: number) {
    if (!swing) return st;
    const dt = now - swing.at;
    const e = Math.exp(-SWING * dt);
    if (e * (1 + SWING * dt) < 0.002) {
      swing = null;
      return st;
    }
    const x = new Float32Array(st.n);
    const y = new Float32Array(st.n);
    for (let i = 0; i < st.n; i++) {
      x[i] = st.x[i] + (swing.x[i] + (swing.vx[i] + SWING * swing.x[i]) * dt) * e;
      y[i] = st.y[i] + (swing.y[i] + (swing.vy[i] + SWING * swing.y[i]) * dt) * e;
    }
    return { ...st, x, y };
  }

  function paint(now: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr);
    ghosts = ghosts.filter((g) => now - g.at < FADE);
    for (const g of ghosts) {
      const alpha = (1 - (now - g.at) / FADE) ** 2.2;
      // out in the margin the sources are already on the move, so the pencil leaves there first
      const away = Math.max(0, 1 - (now - g.at) / (FADE * 0.5)) ** 2;
      for (const l of g.laid) trace(l.stroke.x, l.stroke.y, l.stroke.p, reached(l.stroke, g.upTo - l.at), g.lead, l.part === "words" ? alpha : away);
      for (const d of g.dots) if (g.upTo >= d.at) blot(d, 1, alpha);
    }
    if (!plan) return ghosts.length > 0;
    const T = now - began;
    for (const l of plan.laid) {
      const to = reached(l.stroke, T - l.at);
      if (to < 0) continue;
      const st = l.part === "way" ? lie(l.stroke, now) : l.stroke;
      trace(st.x, st.y, st.p, to, plan.lead, 1);
    }
    for (const d of plan.dots) {
      const t = (T - d.at) / 190;
      if (t > 0) blot(d, 1 - 0.5 * (1 - clamp(t, 0, 1)) ** 3, 1);
    }
    if (!done && T >= plan.ends) {
      done = true;
      landed(true);
    }
    return T < plan.ends || !!swing || ghosts.length > 0;
  }

  function tick(now: number) {
    raf = 0;
    if (paint(now)) raf = requestAnimationFrame(tick);
  }
  /** The first mark is made in the same frame as the choice. */
  function draw() {
    cancelAnimationFrame(raf);
    tick(performance.now());
  }

  /** The canvas is only ever as big as what's on it. */
  function fit(limit: { left: number; right: number }) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    const see = (x: number, y: number) => {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    };
    const all = (laid: Laid[], dots: Dot[], off: Swing | null) => {
      for (const { stroke: st, part } of laid)
        for (let i = 0; i < st.n; i += 2) {
          see(st.x[i], st.y[i]);
          // and wherever it's swinging in from
          if (off && part === "way") see(st.x[i] + off.x[i], st.y[i] + off.y[i]);
        }
      for (const d of dots) see(d.x, d.y);
    };
    if (plan) all(plan.laid, plan.dots, swing);
    for (const g of ghosts) all(g.laid, g.dots, null);
    if (x0 > x1) return;
    const pad = 14;
    ox = Math.max(limit.left, Math.floor(x0 - pad));
    oy = Math.floor(y0 - pad);
    wide = Math.min(limit.right, Math.ceil(x1 + pad)) - ox;
    high = Math.ceil(y1 + pad) - oy;
    dpr = Math.min(window.devicePixelRatio || 1, 3, 8000 / Math.max(wide, high));
    canvas.style.translate = `${ox}px ${oy}px`;
    canvas.style.width = `${wide}px`;
    canvas.style.height = `${high}px`;
    canvas.width = Math.round(wide * dpr);
    canvas.height = Math.round(high * dpr);
    ink();
  }

  /** The grain belongs to the paper, so it stays where it is however the canvas moves. */
  function ink() {
    colour = getComputedStyle(canvas).color;
    patterns = lead(colour).map((tile) => {
      const pattern = ctx.createPattern(tile, "repeat")!;
      // patterns are laid in user space, so undo the scale: one grain, one pixel
      pattern.setTransform(new DOMMatrix().scale(1 / dpr));
      return pattern;
    });
  }

  function lay(next: Plan | null, how: "draw" | "swing" | "there", limit: { left: number; right: number }) {
    const now = performance.now();
    const T = now - began;
    const old = plan;
    const oldWay = old?.laid.find((l) => l.part === "way");
    const way = next?.laid.find((l) => l.part === "way");
    if (how === "there") {
      ghosts = [];
      swing = null;
      plan = next;
      began = -1e9;
    } else {
      const tip = oldWay ? reached(oldWay.stroke, T - oldWay.at) : -1;
      if (how === "swing" && old && oldWay && way && next && tip > 2) {
        const was = lie(oldWay.stroke, now);
        const a = Math.floor(tip);
        const f = tip - a;
        const at = (arr: Float32Array, k: number) => {
          const i = clamp(Math.floor(k), 0, arr.length - 1);
          return arr[i] + (arr[Math.min(arr.length - 1, i + 1)] - arr[i]) * (k - i);
        };
        const tx = at(was.x, tip);
        const ty = at(was.y, tip);
        // the nearest place on the new route, short of its end
        const st = { ...way.stroke };
        let h = 2;
        let near = Infinity;
        for (let i = 2; i < st.n * 0.86; i++) {
          const d = (st.x[i] - tx) ** 2 + (st.y[i] - ty) ** 2;
          if (d < near) {
            near = d;
            h = i;
          }
        }
        // never at the sentence before the line has nearly stopped swinging
        const slower = Math.max(1, 340 / (st.ms - st.t[h]));
        st.t = st.t.map((t, i) => (i > h ? st.t[h] + (t - st.t[h]) * slower : t));
        const later = st.t[st.n - 1] - st.ms;
        st.ms += later;
        // the speed the tip is going at, less the speed it would have on the new route there
        const step = (o: Stroke, k: number, ax: Float32Array) => {
          const i = clamp(Math.floor(k), 0, o.n - 2);
          return (ax[i + 1] - ax[i]) / Math.max(0.3, o.t[i + 1] - o.t[i]);
        };
        const moving = tip < oldWay.stroke.n - 1 ? 1 : 0;
        const vx = step(oldWay.stroke, a, was.x) * moving - step(st, h, st.x);
        const vy = step(oldWay.stroke, a, was.y) * moving - step(st, h, st.y);
        const swung: Swing = { at: now, x: new Float32Array(st.n), y: new Float32Array(st.n), vx: new Float32Array(st.n), vy: new Float32Array(st.n) };
        const dtOld = swing ? now - swing.at : 0;
        for (let i = 0; i < st.n; i++) {
          if (i <= h) {
            const k = (st.s[i] / st.s[h]) * at(oldWay.stroke.s, tip);
            // the sample of the old line at the same share of the way
            let j = Math.min(a, Math.round(k / STEP));
            while (j < a && oldWay.stroke.s[j] < k) j++;
            while (j > 0 && oldWay.stroke.s[j] > k) j--;
            const g = i === h ? a + f : j + clamp((k - oldWay.stroke.s[j]) / STEP, 0, 1);
            swung.x[i] = at(was.x, g) - st.x[i];
            swung.y[i] = at(was.y, g) - st.y[i];
            if (swing) {
              const e = Math.exp(-SWING * dtOld);
              const q = Math.min(swing.x.length - 1, j);
              swung.vx[i] = (swing.vx[q] - SWING * (swing.vx[q] + SWING * swing.x[q]) * dtOld) * e;
              swung.vy[i] = (swing.vy[q] - SWING * (swing.vy[q] + SWING * swing.y[q]) * dtOld) * e;
            }
            const share = smooth(0.55, 1, i / h);
            swung.vx[i] += (vx - swung.vx[i]) * share;
            swung.vy[i] += (vy - swung.vy[i]) * share;
          } else {
            const share = 1 - smooth(0, 150, st.s[i] - st.s[h]);
            swung.x[i] = swung.x[h] * share;
            swung.y[i] = swung.y[h] * share;
            swung.vx[i] = vx * share;
            swung.vy[i] = vy * share;
          }
        }
        const sameWords = old.claim === next.claim;
        const letGo = old.laid.filter((l) => l !== oldWay && !(sameWords && l.part === "words"));
        ghosts = [...ghosts, { laid: letGo, dots: sameWords ? [] : old.dots, lead: old.lead, upTo: T, at: now }];
        const start = way.at + st.t[h];
        swing = swung;
        plan = {
          ...next,
          laid: next.laid.map((l) => {
            if (l === way) return { ...l, stroke: st, at: l.at - start };
            // the new words are underlined meanwhile
            if (l.part === "words") return { ...l, at: sameWords ? -1e6 : l.at };
            return { ...l, at: l.at - start + later };
          }),
          dots: next.dots.map((d) => (sameWords ? { ...d, at: -1e6 } : d)),
          ends: Math.max(next.ends - start + later, sameWords ? 0 : way.at),
        };
        began = now;
      } else {
        if (old) ghosts = [...ghosts, { laid: old.laid.map((l) => (l.part === "way" ? { ...l, stroke: lie(l.stroke, now) } : l)), dots: old.dots, lead: old.lead, upTo: T, at: now }];
        swing = null;
        plan = next;
        // a frame's worth is already on the paper
        began = now - 12;
      }
    }
    done = how === "there" || !next;
    landed(!!next && done);
    fit(limit);
    draw();
  }

  return {
    lay,
    /** Whether it's still on its way: past the words, and not yet home. */
    get travelling() {
      if (!plan) return false;
      const T = performance.now() - began;
      const way = plan.laid.find((l) => l.part === "way");
      return !!way && T > way.at + 16 && T < plan.ends;
    },
    get plan() {
      return plan;
    },
    /** Straight to the end: off screen, or the page has changed under it. */
    finish() {
      if (!plan || (done && !swing && !ghosts.length)) return;
      began = -1e9;
      swing = null;
      ghosts = [];
      draw();
    },
    recolour() {
      if (!canvas.width || !plan) return;
      ink();
      draw();
    },
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}

/* ------------------------------------------------------------ the drawing */

type Box = { left: number; right: number; top: number; bottom: number };

/** A question mark, one and a half strokes. */
function query(x: number, y: number, size: number, pace: number, seed: number): Stroke[] {
  const at = (u: number, v: number): Point => [x + (u - 0.5) * size, y + v * size];
  const press = (u: number) => 0.66 + 0.24 * Math.sin(u * Math.PI);
  return [
    stroke(route(at(0.02, 0.34)).curve(at(0.06, -0.16), at(1.02, -0.22), at(0.98, 0.36)).curve(at(0.95, 0.74), at(0.46, 0.76), at(0.47, 1.26)).points, { seed, pace: pace * 0.6, press, wander: 0.3 }),
    stroke(route(at(0.42, 1.62)).line(at(0.52, 1.66)).line(at(0.44, 1.7)).line(at(0.52, 1.72)).points, { seed: seed + 1, pace: 0.2, press: () => 1, wander: 0 }),
  ];
}

type Sketch = {
  /** The claim's words, line by line. */
  words: Box[];
  /** The right-hand edge of the prose. */
  edge: number;
  /** The size of the claim's type and the source's, in px. */
  em: number;
  small: number;
  seed: number;
};

/** The pencil's level under a line of type. The broken underline is printed at the same one. */
const under = (b: Box, em: number) => b.bottom - em * 0.185;
/** Past the words it sags a little, so it can't be taken for a mark under anybody else's. */
const SAG = 0.22;

/** Sets a list of strokes going one after another, with the pencil lifted between them. */
function sequence() {
  const laid: Laid[] = [];
  let clock = 0;
  let tip: Point | null = null;
  return {
    laid,
    get clock() {
      return clock;
    },
    add(st: Stroke, part: Laid["part"], joined = false) {
      if (tip && !joined) clock += clamp(Math.hypot(st.x[0] - tip[0], st.y[0] - tip[1]) / 2.6, 26, 90);
      laid.push({ stroke: st, at: clock, part });
      clock += st.ms;
      tip = [st.x[st.n - 1], st.y[st.n - 1]];
      return clock;
    },
  };
}

/** The strokes under a claim's words; the last runs on to the edge of the page. */
function underWords(k: Sketch, pace: number, runOn: boolean, seq: ReturnType<typeof sequence>) {
  k.words.forEach((b, i) => {
    const y = under(b, k.em);
    const last = i === k.words.length - 1;
    const x0 = b.left + (i ? 0 : k.em * 0.18);
    const from: Point = [x0, y];
    if (last && runOn) {
      const long = b.right - x0;
      // pressed under the words that matter, then let run
      const press = (_: number, s: number) => 0.92 - 0.52 * smooth(long - 6, long + 30, s);
      seq.add(stroke(route(from).line([b.right, y + 0.3]).curve([b.right + (k.edge - b.right) * 0.3, y + 0.3], [b.right + (k.edge - b.right) * 0.4, y + k.em * SAG], [k.edge, y + k.em * SAG]).points, { seed: k.seed + i, pace, press, into: 0.6, outOf: pace }), "words");
    } else seq.add(stroke(route(from).line([b.right - 1, y + 0.4]).points, { seed: k.seed + i, pace, press: (u) => 0.92 - 0.16 * smooth(0.8, 1, u), into: 0.6 }), "words");
  });
}

/**
 * Under the words, across the gutter, and round the sentence. `lane` is the back of the bracket it comes to first,
 * and `shut` the back of the other. `down` is a margin to go down before turning in to it, where that's clearer.
 */
function toSentence(k: Sketch, lines: Box[], lane: number, shut: number, down?: number): Plan {
  const seq = sequence();
  const first = k.words[k.words.length - 1];
  const E: Point = [k.edge, under(first, k.em) + k.em * SAG];
  const top = lines[0].top - k.small * 0.02;
  const foot = lines[lines.length - 1].bottom + k.small * 0.1;
  const dir = Math.sign(shut - lane);
  const tick = k.small * 0.58;
  const across = Math.abs((down ?? lane) - E[0]);
  const long = k.words.reduce((s, b) => s + b.right - b.left, 0) + (k.edge - first.right) + across + Math.abs((top + foot) / 2 - E[1]);
  const pace = clamp(long / 640, 0.78, 1.5);
  // quick under words that have just been read, slower where there's something to follow
  underWords(k, pace * 1.5, true, seq);

  const reach = 13;
  const below = E[1] > foot + reach;
  const above = E[1] < top - reach;
  const side = down !== undefined;
  const middle = side || (!below && !above);
  // it goes up the bracket's back if it came from below, and down it if it came from above
  const up = !side && (below || (middle && E[1] > (top + foot) / 2));
  const near = up ? foot : top;
  const far = up ? top : foot;
  const sway = tremor(k.seed + 31);
  const way = route(E);
  let meet = near;
  if (side) {
    const level = (top + foot) / 2 - 1;
    const r = Math.min(16, (down - lane) * 0.7);
    way.curve([down - 3, E[1]], [down, E[1] + 2], [down, E[1] + 15]);
    way.curve([down + 1.2 * sway(3), E[1] + (level - E[1]) * 0.4], [down - 1.2 * sway(5), level - r * 1.8], [down, level - r]);
    way.curve([down, level - r * 0.3], [down - r * 0.4, level], [down - r, level]).line([lane + 5, level + 0.3]);
    meet = Math.min(level + 5, foot - 3);
    way.curve([lane + 1, level + 0.3], [lane, level + 1], [lane, meet]);
  } else if (middle) {
    meet = clamp(E[1] + (up ? -13 : 13), top + 5, foot - 5);
    way.curve([E[0] + (lane - E[0]) * 0.62, E[1] + 0.6], [lane, E[1]], [lane, meet]);
  } else {
    const rise = near - E[1];
    const sign = Math.sign(rise);
    const lean = 2 * sway(3);
    // further along the margin it keeps clear of the other sources' numbers, and steps in at the sentence
    const clear = Math.abs(rise) > across + 24 ? lane - dir * k.small * 0.95 : lane;
    const turn = Math.min(Math.abs(rise), Math.abs(clear - E[0]) * 1.15);
    const round = E[1] + sign * turn;
    way.curve([E[0] + (clear - E[0]) * 0.7, E[1] + 0.4], [clear + lean * 0.5, E[1] + sign * turn * 0.24], [clear + lean, round]);
    if (Math.abs(near - round) > 4) {
      const step = clear === lane ? 0 : 27 * sign;
      way.curve([clear + lean * 1.4, round + (near - round) * 0.34], [clear - lean * 0.6, near - step - (near - round) * 0.3], [clear, near - step]);
      if (step) way.curve([clear, near - step * 0.42], [lane, near - step * 0.56], [lane, near]);
    } else way.line([lane, near]);
  }
  way.corner([lane + 0.4 * dir, far], [lane + tick * dir, far + (up ? -0.5 : 0.6)]);
  const press = (_: number, s: number, all: number) => 0.46 + 0.46 * smooth(all - Math.abs(far - meet) - 40, all - Math.abs(far - meet) + 6, s) - 0.24 * smooth(all - tick, all, s);
  seq.add(stroke(way.points, { seed: k.seed + 5, pace, press, into: pace, wander: 0.85 }), "way", true);

  const mark = pace * 0.62;
  const level = (u: number) => 0.9 - 0.2 * smooth(0.86, 1, u);
  // the other side, from where it left off, and back under the last line to close it
  seq.add(stroke(route([shut - tick * dir, far + 0.4]).corner([shut, far], [shut + 0.5, (far + near) / 2]).corner([shut, near], [shut - tick * dir, near + 0.5]).points, { seed: k.seed + 6, pace: mark, press: level, wander: 0.5 }), "mark");
  if (middle) seq.add(stroke(route([lane, meet + (up ? -3 : 3)]).corner([lane, near], [lane + tick * dir, near + 0.4]).points, { seed: k.seed + 7, pace: mark, press: level, wander: 0.3, brake: 0.003 }), "mark");
  else seq.add(stroke(route([lane + tick * dir, near + 0.3]).line([lane - 0.4 * dir, near]).points, { seed: k.seed + 7, pace: mark, press: level, wander: 0.2, brake: 0.0016 }), "mark");
  return { key: "", laid: seq.laid, dots: [startDot(k)], lead: k.em * 0.105, ends: seq.clock };
}

const startDot = (k: Sketch): Dot => ({ x: k.words[0].left + k.em * 0.18, y: under(k.words[0], k.em), r: k.em * 0.2, at: 0 });

/** Under the words and out into the gutter, where it finds nothing. */
function toNowhere(k: Sketch, to: Point | null, mark: Point): Plan {
  const seq = sequence();
  const last = k.words[k.words.length - 1];
  const E: Point = [k.edge, under(last, k.em) + k.em * SAG];
  const pace = 1.15;
  underWords(k, pace, true, seq);
  const way = route(E);
  if (to && to[1] - E[1] > 14 && to[0] - E[0] < 14) {
    // no gutter to cross: down the edge of the slip
    way.curve([to[0] - 2, E[1]], [to[0], E[1] + 2], [to[0], E[1] + 13]).line(to);
  } else if (to) {
    const mid = (E[0] + to[0]) / 2;
    way.curve([mid + 8, E[1]], [mid - 8, to[1]], to);
  } else way.curve([E[0] + 5, E[1]], [E[0] + 9, E[1] - 0.5], [E[0] + 13, E[1] - 2]);
  // it gives out rather than stops
  seq.add(stroke(way.points, { seed: k.seed + 5, pace, press: (u) => 0.5 - 0.3 * smooth(0.4, 1, u), into: pace }), "way", true);
  for (const st of query(mark[0], mark[1], k.em * 0.72, 0.62, k.seed + 8)) seq.add(st, "mark");
  return { key: "", laid: seq.laid, dots: [startDot(k)], lead: k.em * 0.105, ends: seq.clock };
}

/** The other way: from a source, through the gutter, to every claim that rests on it. */
function toClaims(all: Sketch[], from: Point, lane?: number): Plan {
  const seq = sequence();
  const em = all[0].em;
  const seed = all[0].seed + 77;
  const rows = [...new Set(all.map((k) => Math.round(under(k.words[k.words.length - 1], em))))].sort((a, b) => a - b);
  const edge = all[0].edge;
  const pace = 1.25;
  const drawBack = (k: Sketch, at: number, run: boolean) => {
    const own = sequence();
    underWords(k, 1.4, run, own);
    let clock = at;
    for (const l of own.laid.toReversed()) {
      seq.laid.push({ stroke: backwards(l.stroke), at: clock, part: "words" });
      clock += l.stroke.ms + 30;
    }
    return clock;
  };
  let ends: number;
  const dots: Dot[] = [{ x: from[0], y: from[1], r: em * 0.15, at: 0 }];
  if (lane !== undefined) {
    // the sources are below the page: along to its edge, up beside the lines, and in to each of them
    const top = rows[0] + 1;
    const long = lane - from[0] + from[1] - top;
    const speed = clamp(long / 620, 0.9, 2.4);
    const way = route(from)
      .curve([from[0] + (lane - from[0]) * 0.5, from[1] + 1.5], [lane - 14, from[1] + 1], [lane - 9, from[1] - 1])
      .curve([lane - 2, from[1] - 3], [lane, from[1] - 9], [lane + 0.5, from[1] - 20])
      .curve([lane + 1.4, from[1] - (from[1] - top) * 0.4], [lane - 1.4, top + (from[1] - top) * 0.3], [lane, top + 7])
      .curve([lane, top + 2], [lane - 1, top], [edge, top]);
    seq.add(stroke(way.points, { seed, pace: speed, press: (u) => 0.6 + 0.2 * smooth(0.6, 1, u), wander: 0.7 }), "way");
    ends = seq.clock;
    for (const y of rows) {
      const at = clamp((lane - from[0] + from[1] - y) / speed + 60, 0, seq.clock);
      if (y > rows[0]) seq.laid.push({ stroke: stroke(route([lane, y - 4]).curve([lane, y], [lane - 2, y + 1], [edge, y + 1]).points, { seed: seed + y, pace: 0.6, press: () => 0.75, wander: 0 }), at, part: "mark" });
      for (const k of all) if (Math.round(under(k.words[k.words.length - 1], em)) === y) ends = Math.max(ends, drawBack(k, at + 60, false));
    }
  } else if (rows.length === 1) {
    const y = under(all[0].words[all[0].words.length - 1], em) + em * SAG;
    const w = from[0] - edge;
    seq.add(stroke(route(from).curve([from[0] - w * 0.62, from[1]], [edge + w * 0.62, y], [edge, y]).points, { seed, pace, press: () => 0.62, outOf: pace, wander: 0.9 }), "way");
    ends = seq.clock;
    // claims on one line of type share one line of pencil
    const reach = all.reduce((a, b) => (a.words[a.words.length - 1].left <= b.words[b.words.length - 1].left ? a : b));
    for (const k of all) ends = Math.max(ends, drawBack(k, seq.clock, k === reach));
  } else {
    const y0 = rows[0];
    const y1 = rows[rows.length - 1];
    const back = edge + 13;
    const point: Point = [edge + 23, clamp(from[1], y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.64)];
    const w = from[0] - point[0];
    seq.add(stroke(route(from).curve([from[0] - w * 0.7, from[1]], [point[0] + w * 0.6, point[1]], point).points, { seed, pace, press: () => 0.62, outOf: 0.7, wander: 0.8 }), "way");
    const joint = seq.clock;
    const swell = (u: number) => 0.62 + 0.34 * Math.sin(Math.PI * clamp(u, 0, 1));
    const arm = (to: number, n: number) => {
      const sign = Math.sign(to - point[1]);
      const r = Math.min(9, Math.abs(to - point[1]) / 2);
      const st = stroke(
        route(point)
          .curve([back + 2, point[1]], [back, point[1] + sign * 2], [back, point[1] + sign * r])
          .line([back, to - sign * r])
          .curve([back, to - sign * 1], [back - 4, to], [edge + 1, to]).points,
        { seed: seed + n, pace, press: swell, into: 0.6, wander: 0.45 },
      );
      return st;
    };
    ends = joint;
    [y0, y1].forEach((to, n) => {
      const st = arm(to, n + 1);
      seq.laid.push({ stroke: st, at: joint, part: "mark" });
      ends = Math.max(ends, joint + st.ms);
    });
    // a claim between the ends gets a short stroke of its own off the back of the brace
    const passed = (y: number) => joint + 60 + (Math.abs(y - point[1]) / Math.max(1, Math.abs((y < point[1] ? y0 : y1) - point[1]))) * 150;
    for (const y of rows.slice(1, -1)) {
      const st = stroke(route([back, y]).curve([back - 4, y + 0.2], [back - 8, y], [edge + 1, y]).points, { seed: seed + y, pace: 0.7, press: () => 0.7, wander: 0 });
      seq.laid.push({ stroke: st, at: passed(y), part: "mark" });
    }
    for (const k of all) {
      const y = Math.round(under(k.words[k.words.length - 1], em));
      ends = Math.max(ends, drawBack(k, passed(y) + 40, false));
    }
  }
  for (const k of all) dots.push({ ...startDot(k), at: ends - 120 });
  return { key: "", laid: seq.laid, dots, lead: em * 0.105, ends };
}

/* --------------------------------------------------------------- the page */

type Kept = { id: string; el?: HTMLElement; cites: Citation[] };
type Page = {
  held: string | null;
  traced: ReadonlySet<string>;
  choose: (id: string, count: number) => void;
  follow: () => void;
  keep: (claim: Kept) => () => void;
  sourceId: (id: string) => string;
  noneId: string;
  known: (id: string) => boolean;
};
const PageContext = createContext<Page | null>(null);

/**
 * A phrase that rests on something. Give it the `source` and the `quote` that
 * proves it, or several in `cites`. With neither, it says plainly that nothing
 * was cited.
 */
export function Claim({ id, source, quote, cites, className, children }: ClaimProps) {
  const page = useContext(PageContext);
  if (!page) throw new Error("Claim must be inside Witness.");
  const own = useId();
  const name = id ?? own;
  const el = useRef<HTMLSpanElement>(null);
  const list = useMemo<Citation[]>(() => cites ?? (source ? [{ source, quote: quote ?? "" }] : []), [cites, source, quote]);
  const { keep } = page;
  const same = JSON.stringify(list);
  useLayoutEffect(() => keep({ id: name, el: el.current!, cites: JSON.parse(same) }), [keep, name, same]);
  const held = page.held === name;
  const first = list.find((c) => page.known(c.source));
  const choose = () => page.choose(name, list.length);
  // a span and not a link: a browser won't let a selection start inside a link, and these are words first
  return (
    <span
      ref={el}
      role="button"
      tabIndex={0}
      data-slot="moon-witness-claim"
      data-held={held || undefined}
      data-traced={page.traced.has(name) || undefined}
      data-bare={first ? undefined : ""}
      aria-expanded={held}
      aria-describedby={first ? page.sourceId(first.source) : page.noneId}
      className={cn("moon-witness-claim", className)}
      onClick={(e) => {
        // the end of a drag that selected some words isn't a choice
        const chosen = window.getSelection();
        if (e.detail && chosen && !chosen.isCollapsed && chosen.containsNode(e.currentTarget, true)) return;
        choose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat) choose();
        }
        if (e.key === "ArrowRight" && first) {
          e.preventDefault();
          if (!held) choose();
          page.follow();
        }
      }}
    >
      {children}
    </span>
  );
}

/** The citations of a claim written directly in the page, so its source is already open in the server's HTML. */
function citedBy(node: React.ReactNode, id: string): Citation[] | null {
  let found: Citation[] | null = null;
  Children.forEach(node, (child) => {
    if (found || !isValidElement<ClaimProps>(child)) return;
    const { props } = child;
    if (child.type === Claim && props.id === id) found = props.cites ?? (props.source ? [{ source: props.source, quote: props.quote ?? "" }] : []);
    else found = citedBy(props.children, id);
  });
  return found;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** A slip out on the page, and still under its line. */
const OUT = { transform: "none", clipPath: "inset(0 -40px -60px -40px)" };
const UNDER = { transform: "translateY(-100%)", clipPath: "inset(100% -40px -60px -40px)" };
const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Elements' boxes line by line, relative to the page. Nested marks on one line are one box. */
function linesOf(rects: Iterable<DOMRect>, origin: DOMRect): Box[] {
  const out: Box[] = [];
  for (const r of rects) {
    if (r.width < 1) continue;
    const b = { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top };
    const last = out[out.length - 1];
    if (last && Math.abs(last.bottom - b.bottom) < (b.bottom - b.top) * 0.5) {
      last.left = Math.min(last.left, b.left);
      last.right = Math.max(last.right, b.right);
      last.top = Math.min(last.top, b.top);
      last.bottom = Math.max(last.bottom, b.bottom);
    } else out.push(b);
  }
  return out;
}
function textLines(el: Element, origin: DOMRect) {
  const rects: DOMRect[] = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    range.selectNodeContents(walk.currentNode);
    rects.push(...range.getClientRects());
  }
  return linesOf(rects, origin);
}

/** The height of the tallest passage any claim can open, set in the list's own type and thrown away. */
function tallest(like: Element | null, sources: WitnessSource[], claims: Kept[]) {
  if (!like) return 0;
  const bench = like.cloneNode(false) as HTMLElement;
  bench.removeAttribute("data-open");
  const line = (text: string, className: string) => {
    const p = document.createElement("p");
    p.className = className;
    p.textContent = text;
    return p;
  };
  for (const c of claims)
    for (const cite of c.cites) {
      const s = sources.find((x) => x.id === cite.source);
      if (!s) continue;
      const at = findQuote(s.passage, cite.quote);
      const near = at ?? nearest(s.passage, cite.quote);
      const words = document.createElement("div");
      words.className = "moon-witness-words";
      words.append(...excerpt(s.passage, near ? [near] : []).map((p) => line(p.text, p.cited ? "moon-witness-line" : "moon-witness-around")));
      const fold = document.createElement("div");
      fold.append(words);
      if (!at) fold.append(line(`${misquoted(!!near)} “${cite.quote}”`, "moon-witness-foot"));
      if (c.cites.length > 1) fold.append(line("1", "moon-witness-foot"));
      if (s.href) fold.append(line(`Open ${s.title}`, "moon-witness-foot"));
      bench.append(fold);
    }
  like.after(bench);
  const height = Math.max(0, ...[...bench.children].map((el) => (el as HTMLElement).offsetHeight));
  bench.remove();
  return height;
}

type Held = { kind: "claim"; id: string; turn: number } | { kind: "source"; id: string } | null;

/**
 * A page of prose with its sources in the margin. Wrap each sourced phrase in
 * `<Claim source quote>`; choosing it opens the source at the sentence that
 * proves it, and draws the way there.
 */
export function Witness({ sources, children, claim, defaultClaim = null, defaultSource, onClaimChange, label = "Sources", layout = "auto", className }: WitnessProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const prose = useRef<HTMLDivElement>(null);
  const margin = useRef<HTMLElement>(null);
  const slip = useRef<HTMLDivElement | null>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pencil = useRef<Pencil | null>(null);

  const [ownClaim, setOwnClaim] = useState<string | null>(defaultClaim);
  const [source, setSource] = useState<string | null>(defaultSource ?? null);
  const [turn, setTurn] = useState(0);
  const [narrow, setNarrow] = useState(layout === "inset");
  // every claim on the page, in reading order; null until they've arrived
  const [kept, setClaims] = useState<Kept[] | null>(null);
  const claimId = claim === undefined ? ownClaim : claim;

  const claims = useMemo<Kept[]>(() => {
    if (kept) return kept;
    const cites = claimId ? citedBy(children, claimId) : null;
    return cites ? [{ id: claimId!, cites }] : [];
    // the page as first written stands in for them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, claimId]);

  const held = useMemo<Held>(() => {
    if (source) return { kind: "source", id: source };
    if (claimId && claims.some((c) => c.id === claimId)) return { kind: "claim", id: claimId, turn };
    return null;
  }, [source, claimId, turn, claims]);

  /* ---- what is held, and the words for it */

  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const citesOf = useCallback((c?: Kept) => (c?.cites ?? []).filter((x) => byId.has(x.source)), [byId]);
  const chosen = held?.kind === "claim" ? claims.find((c) => c.id === held.id) : undefined;
  const chosenCites = citesOf(chosen);
  const cite = chosenCites[turn % Math.max(1, chosenCites.length)] as Citation | undefined;
  const openId = held?.kind === "source" ? held.id : cite?.source;
  const resting = useCallback((id: string) => claims.filter((c) => citesOf(c).some((x) => x.source === id)), [claims, citesOf]);
  const restsWords = (id: string) => {
    const all = resting(id);
    const wrong = all.filter((c) => citesOf(c).some((x) => x.source === id && !findQuote(byId.get(id)!.passage, x.quote)));
    return restsOn(all.length, wrong.length);
  };
  const traced = useMemo(() => new Set(held?.kind === "source" ? resting(held.id).map((c) => c.id) : []), [held, resting]);
  const found = cite ? findQuote(byId.get(cite.source)!.passage, cite.quote) : null;

  const nearly = cite && !found ? nearest(byId.get(cite.source)!.passage, cite.quote) : null;

  const said = !held
    ? ""
    : held.kind === "source"
      ? `${byId.get(held.id)?.title}. ${restsWords(held.id)}`
      : cite
        ? `${chosenCites.length > 1 ? `Source ${(turn % chosenCites.length) + 1} of ${chosenCites.length}. ` : ""}${byId.get(cite.source)!.title}${byId.get(cite.source)!.detail ? `, ${byId.get(cite.source)!.detail}` : ""}. ${found ? `“${cite.quote}”` : `The words “${cite.quote}” aren't in it.${nearly ? ` The nearest it comes is: “${byId.get(cite.source)!.passage.slice(...nearly)}”` : ""}`}`
        : "No source given.";

  /* ---- choosing */

  const onClaimChangeRef = useRef(onClaimChange);
  onClaimChangeRef.current = onClaimChange;
  const state = useRef({ claimId, source, turn });
  state.current = { claimId, source, turn };
  const setHeld = useCallback((next: string | null, from: string | null = null, at = 0) => {
    const was = state.current;
    setTurn(at);
    setSource(from);
    setOwnClaim(next);
    if (next !== was.claimId) onClaimChangeRef.current?.(next);
  }, []);
  const choose = useCallback(
    (id: string, count: number) => {
      const { claimId: was, source: from, turn: at } = state.current;
      if (was === id && !from) {
        if (at + 1 < count) setHeld(id, null, at + 1);
        else setHeld(null);
      } else setHeld(id);
    },
    [setHeld],
  );
  const chooseSource = (id: string) => (held?.kind === "source" && held.id === id ? setHeld(null) : setHeld(null, id));
  /** A slip that's put away goes back under its line: a copy of it does the going, so nothing waits for it. */
  const keepSlip = useCallback((el: HTMLDivElement) => {
    slip.current = el;
    const since = performance.now();
    return () => {
      slip.current = null;
      if (performance.now() - since < 60 || prefersStill() || !el.parentElement) return;
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.inert = true;
      ghost.ariaHidden = "true";
      ghost.style.zIndex = "0";
      el.parentElement.append(ghost);
      ghost.animate([OUT, UNDER], { duration: 340, easing: "cubic-bezier(0.3, 0.1, 0.2, 1)", fill: "forwards" }).finished.finally(() => ghost.remove());
    };
  }, []);

  const chosenEl = chosen?.el;
  const letGo = () => {
    if (root.current?.querySelector(".moon-witness-slip")?.contains(document.activeElement)) chosenEl?.focus({ preventScroll: true });
    setHeld(null);
  };

  const wantsFollow = useRef(false);
  const follow = useCallback(() => {
    wantsFollow.current = true;
    setClaims((c) => c && [...c]);
  }, []);

  const keep = useCallback((one: Kept) => {
    const inOrder = (a: Kept, b: Kept) => (a.el!.compareDocumentPosition(b.el!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    setClaims((all) => [...(all ?? []).filter((c) => c.id !== one.id), one].sort(inOrder));
    return () => setClaims((all) => all && all.filter((c) => c !== one));
  }, []);
  const sourceId = useCallback((id: string) => `${uid}-${id}`, [uid]);
  const noneId = `${uid}-none`;
  const known = useCallback((id: string) => byId.has(id), [byId]);
  const heldClaim = held?.kind === "claim" ? held.id : null;
  const page = useMemo<Page>(() => ({ held: heldClaim, traced, choose, follow, keep, sourceId, noneId, known }), [heldClaim, traced, choose, follow, keep, sourceId, noneId, known]);

  /* ---- drawing */

  const shown = useRef<{ key: string; source?: string; tops: number[] }>({ key: "", tops: [] });
  const room = useRef<{ width: number; height: number; claims?: Kept[]; sources?: WitnessSource[] }>({ width: 0, height: 0 });
  const glides = useRef<Animation[]>([]);
  const wipes = useRef(new Map<HTMLElement, { wipe: Animation; from: number; to: number }>());
  const ready = useRef(false);
  const key = !held ? "" : held.kind === "source" ? `s:${held.id}` : `c:${held.id}:${cite ? `${cite.source}:${cite.quote}` : "none"}`;

  const place = useCallback(
    (instant: boolean) => {
      const pen = pencil.current;
      const pageEl = paper.current;
      const proseEl = prose.current;
      const marginEl = margin.current;
      if (!pen || !pageEl || !proseEl || !marginEl) return;
      const still = instant || prefersStill();
      const items = [...marginEl.querySelectorAll<HTMLElement>(".moon-witness-source")];
      // where each source is to the eye, before anything is put in its new place
      const seen = items.map((el, i) => (shown.current.tops[i] ?? el.offsetTop) + (parseFloat(getComputedStyle(el).translate.split(" ")[1] ?? "0") || 0));
      // and how much of each passage is uncovered
      const bared = items.map((el) => {
        const fold = el.querySelector<HTMLElement>(".moon-witness-fold")!;
        const w = wipes.current.get(fold);
        if (!w) return el.dataset.source === shown.current.source ? 1 : 0;
        const done = w.wipe.effect?.getComputedTiming().progress;
        return done == null ? w.to : w.from + (w.to - w.from) * done;
      });
      glides.current.forEach((a) => a.cancel());
      glides.current = [];
      wipes.current.clear();

      // the sheet keeps room for its tallest source, so opening one never changes its size
      if (!narrow) {
        const list = marginEl.firstElementChild as HTMLElement;
        const width = marginEl.offsetWidth;
        if (room.current.width !== width || room.current.claims !== claims || room.current.sources !== sources) {
          const open = items.reduce((h, el) => h + el.querySelector<HTMLElement>(".moon-witness-fold")!.offsetHeight, 0);
          room.current = { width, claims, sources, height: Math.ceil(list.offsetHeight - open + tallest(items[0]?.querySelector(".moon-witness-fold") ?? null, sources, claims)) };
        }
        marginEl.style.minHeight = `${room.current.height}px`;
        // taller than the screen, it sticks by its foot instead of its head
        list.style.setProperty("--witness-tall", `${list.offsetHeight}px`);
      } else marginEl.style.minHeight = "";
      pageEl.style.minHeight = "";

      const origin = pageEl.getBoundingClientRect();
      const em = parseFloat(getComputedStyle(proseEl).fontSize);
      const proseStyle = getComputedStyle(proseEl);
      const edge = proseEl.getBoundingClientRect().right - origin.left - (parseFloat(proseStyle.paddingRight) || 0) + (narrow ? 1 : em * 0.25);
      const sketch = (c: Kept): Sketch => ({
        words: c.el ? linesOf(c.el.getClientRects(), origin) : [],
        edge,
        em: c.el ? parseFloat(getComputedStyle(c.el).fontSize) : em,
        small: 13,
        seed: seedOf(c.el?.textContent ?? "") >>> 8,
      });

      const changed = shown.current.key !== key;
      let plan: Plan | null = null;
      const slipEl = slip.current;
      const noteEl = note.current;
      if (held?.kind === "claim" && chosen) {
        const k = sketch(chosen);
        const row = k.words[k.words.length - 1];
        if (row) {
          if (narrow && slipEl) {
            // it comes out from under the line of type, and ends between two others
            const line = parseFloat(proseStyle.lineHeight) || em * 1.7;
            const topOf = under(row, k.em) + (line - (row.bottom - row.top)) * 0.5 + 1;
            slipEl.style.top = `${topOf}px`;
            slipEl.style.height = "";
            const need = slipEl.offsetHeight;
            const feet = textLines(proseEl, origin).map((b) => b.bottom + (line - (b.bottom - b.top)) / 2);
            feet.push(...items.map((el) => el.getBoundingClientRect().bottom - origin.top + 5));
            const foot = feet.find((y) => y >= topOf + need - 2) ?? topOf + need;
            slipEl.style.height = `${foot - topOf}px`;
            if (changed && !instant) {
              // only if it would open past the end of the screen
              const past = origin.top + foot + 12 - window.innerHeight;
              if (past > 0) window.scrollBy({ top: Math.min(past, origin.top + topOf - 60), behavior: still ? "auto" : "smooth" });
            }
            if (foot + 12 > pageEl.offsetHeight) pageEl.style.minHeight = `${Math.ceil(foot + 12)}px`;
          }
          const within = narrow ? slipEl : items.find((el) => el.dataset.source === cite?.source);
          const sentence = within?.querySelector<HTMLElement>(".moon-witness-sentence");
          const words = within?.querySelector<HTMLElement>(".moon-witness-words");
          if (words) k.small = parseFloat(getComputedStyle(words).fontSize);
          if (sentence && !words?.hasAttribute("data-missing")) {
            const lines = textLines(sentence, origin);
            const box = sentence.getBoundingClientRect();
            const gap = k.small * 0.72;
            const outer = Math.max(...lines.map((b) => b.right)) + gap;
            const inner = box.left - origin.left - gap;
            // from the margin it meets the left-hand bracket first, on a slip the right-hand one
            const side = Math.min(origin.width - 4, Math.max(outer, edge + 9));
            plan = !narrow ? toSentence(k, lines, inner, outer) : side - outer > 24 ? toSentence(k, lines, outer, inner, side) : toSentence(k, lines, side, inner);
          } else if (cite && words) {
            const b = textLines(sentence ?? words, origin)[0];
            const y = (b.top + b.bottom) / 2;
            const x = narrow ? edge + 4 : b.left - k.em * 0.95;
            plan = toNowhere(k, narrow ? [x, y - k.em * 0.95] : [x - k.em * 0.75, y + 2], [x, y - k.em * 0.5]);
          } else if (!cite) {
            const b = narrow && words ? textLines(words, origin)[0] : null;
            const y = b ? (b.top + b.bottom) / 2 : under(row, k.em);
            const gutter = marginEl.getBoundingClientRect().left - origin.left - edge;
            const x = narrow ? edge + 4 : edge + gutter * 0.5;
            plan = toNowhere(k, null, [x, y - k.em * (narrow ? 0.42 : 1.05)]);
            if (noteEl && !narrow) {
              noteEl.style.left = `${edge - 6}px`;
              noteEl.style.width = `${gutter + 12}px`;
              noteEl.style.top = `${y + k.em * 0.55}px`;
            }
          }
          if (plan) plan.claim = chosen.id;
        }
      } else if (held?.kind === "source") {
        const el = items.find((i) => i.dataset.source === held.id);
        const all = resting(held.id).map(sketch).filter((k) => k.words.length);
        const title = el?.querySelector<HTMLElement>(".moon-witness-title");
        if (title && all.length) {
          const b = textLines(title, origin)[0];
          const y = (b.top + b.bottom) / 2;
          plan = narrow ? toClaims(all, [b.right + 10, y], edge + 9) : toClaims(all, [marginEl.getBoundingClientRect().left - origin.left - em * 0.5, y]);
        }
      }

      if (plan) plan.key = key;
      // the canvas may lie over the page's own padding, never past the edge of the window
      const limit = { left: -Math.min(24, origin.left), right: origin.width + clamp(document.documentElement.clientWidth - origin.right, 0, 24) };
      if (!changed || still) {
        if (changed || pen.plan || plan) pen.lay(plan, "there", limit);
        if (changed && !instant && plan) canvas.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear" });
      } else {
        // it swings only from one sentence to another; coming back from a source it sets off afresh
        const from = pen.plan?.claim;
        pen.lay(plan, from && plan?.claim && (from === plan.claim || pen.travelling) ? "swing" : "draw", limit);
      }

      if (changed && narrow && slipEl && !instant) {
        const how = still ? { duration: 120 } : { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
        glides.current.push(slipEl.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [UNDER, OUT], how));
      }

      // The other sources make room. Each passage is uncovered or covered by exactly the space between its name
      // and the next, so words never cross words.
      const tops = items.map((el) => el.offsetTop);
      if (changed && !still) {
        const how = { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
        items.forEach((el, i) => {
          const d = seen[i] - tops[i];
          if (Math.abs(d) > 0.5) glides.current.push(el.animate([{ translate: `0 ${d}px` }, { translate: "0 0" }], how));
          const fold = el.querySelector<HTMLElement>(".moon-witness-fold")!;
          const to = fold.dataset.open ? 1 : 0;
          const from = bared[i];
          if (from === to) return;
          const inner = fold.firstElementChild as HTMLElement;
          const cut = (part: number) => `inset(0 -40px ${((1 - part) * 100).toFixed(2)}% -40px)`;
          const wipe = inner.animate([{ clipPath: cut(from), opacity: from ? 1 : 0.3 }, { clipPath: cut(to), opacity: to ? 1 : 0 }], how);
          glides.current.push(wipe, fold.animate([{ visibility: "visible", overflow: "visible" }, { visibility: "visible", overflow: "visible" }], how));
          wipes.current.set(fold, { wipe, from, to });
        });
      }
      shown.current = { key, source: narrow && held?.kind === "claim" ? undefined : openId, tops };
    },
    // `key` stands for what is held
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, narrow, claims, sources, openId],
  );
  const placeRef = useRef(place);
  placeRef.current = place;

  // the pencil, and everything that can move the page under it
  useIsoLayoutEffect(() => {
    const el = root.current!;
    const pen = createPencil(canvas.current!, (done) => {
      if (done) el.dataset.landed = "";
      else delete el.dataset.landed;
    });
    pencil.current = pen;
    let width = 0;
    let height = 0;
    const measure = () => {
      const w = el.clientWidth;
      const h = prose.current!.offsetHeight;
      if (w === width && h === height) return;
      width = w;
      height = h;
      setNarrow(layout === "inset" || (layout === "auto" && w < ROOM));
      if (ready.current) placeRef.current(true);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(prose.current!);
    document.fonts?.ready.then(() => pencil.current === pen && placeRef.current(true));

    const io = new IntersectionObserver(([e]) => !e.isIntersecting && pen.finish());
    io.observe(el);
    // a sources column that sticks moves against the prose while the page scrolls
    let lag = 0;
    let frame = 0;
    const onScroll = () => {
      if (frame || !pen.plan) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const now = (margin.current?.firstElementChild?.getBoundingClientRect().top ?? 0) - (paper.current?.getBoundingClientRect().top ?? 0);
        if (Math.abs(now - lag) > 0.5) {
          lag = now;
          placeRef.current(true);
        }
      });
    };
    lag = margin.current!.firstElementChild!.getBoundingClientRect().top - paper.current!.getBoundingClientRect().top;
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    const mo = new MutationObserver(() => pen.recolour());
    for (let up: HTMLElement | null = el.parentElement; up; up = up.parentElement) mo.observe(up, { attributes: true, attributeFilter: ["class", "data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => pen.recolour();
    scheme.addEventListener("change", recolour);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, { capture: true });
      scheme.removeEventListener("change", recolour);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      pen.destroy();
      pencil.current = null;
    };
  }, [layout]);

  useIsoLayoutEffect(() => {
    // a page that opens with a claim already chosen opens with the line already drawn
    place(!ready.current);
    if (kept) ready.current = true;
    if (wantsFollow.current && openId) {
      wantsFollow.current = false;
      const box = narrow ? slip.current : margin.current;
      box?.querySelector<HTMLElement>(narrow ? "[data-follow]" : `[data-source="${CSS.escape(openId)}"] .witness-name`)?.focus({ preventScroll: true });
    }
  }, [place, kept]);

  /* ---- words */

  // a source that's closing keeps the words it was open at until it has closed
  const views = useRef(new Map<string, string>());
  if (openId) views.current.set(openId, held?.kind === "claim" && cite ? cite.quote : "");

  const shut = (
    <button type="button" data-follow className="moon-witness-action moon-witness-shut" onClick={letGo}>
      Close
    </button>
  );
  const passage = (s: WitnessSource, open: boolean, slipped = false) => {
    const quote = views.current.get(s.id);
    const mode = quote ? "claim" : "source";
    const cite = quote ? { source: s.id, quote } : undefined;
    const quotes = cite ? [cite.quote] : resting(s.id).flatMap((c) => citesOf(c).filter((x) => x.source === s.id).map((x) => x.quote));
    const ranges = quotes.map((q) => findQuote(s.passage, q)).filter((r) => r !== null);
    const missing = cite && !ranges.length;
    const near = missing ? nearest(s.passage, cite.quote) : null;
    if (near) ranges.push(near);
    return (
      <>
        <div className="moon-witness-words" data-missing={missing ? "" : undefined}>
          {mode === "source" ? (
            <p className="moon-witness-around">
              {excerpt(s.passage, ranges).map((p, i) => (p.cited ? <mark key={i} className="moon-witness-cited">{p.text} </mark> : `${p.text} `))}
            </p>
          ) : (
            excerpt(s.passage, ranges).map((p, i) => (
              <p key={i} className={p.cited ? "moon-witness-line" : "moon-witness-around"}>
                {p.cited ? <mark className="moon-witness-sentence">{p.text}</mark> : p.text}
              </p>
            ))
          )}
        </div>
        {missing && (
          <p className="moon-witness-foot moon-witness-missing">
            {misquoted(!!near)} <q>{cite.quote.replace(/[.]$/, "")}</q>
          </p>
        )}
        {(slipped || s.href || (open && mode === "claim" && chosenCites.length > 1)) && (
          <p className="moon-witness-foot">
            {open && mode === "claim" && chosenCites.length > 1 && (
              <button type="button" className="moon-witness-action" onClick={() => setHeld(chosen!.id, null, (turn + 1) % chosenCites.length)}>
                {(turn % chosenCites.length) + 1} of {chosenCites.length}, {turn % chosenCites.length === chosenCites.length - 1 ? "first" : "next"} source
              </button>
            )}
            {s.href && (
              <a className="moon-witness-action" href={linkTo(s.href, cite && !missing ? cite.quote : undefined)} target="_blank" rel="noreferrer">
                Open {s.title}
              </a>
            )}
            {slipped && shut}
          </p>
        )}
      </>
    );
  };

  return (
    <PageContext.Provider value={page}>
      <div
        ref={root}
        data-slot="moon-witness"
        data-layout={layout}
        data-held={held?.kind}
        data-narrow={narrow || undefined}
        className={cn("moon-witness", className)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && held) {
            e.stopPropagation();
            letGo();
          }
        }}
      >
        <div ref={paper} className="moon-witness-page">
          <div
            ref={prose}
            className="moon-witness-prose"
            onClick={(e) => {
              // the slip lies over the page: a tap on the page puts it away
              if (narrow && held?.kind === "claim" && !(e.target as Element).closest(".moon-witness-claim")) letGo();
            }}
          >
            {children}
          </div>
          <aside ref={margin} className="moon-witness-margin" aria-label={label}>
            <ol>
              {sources.map((s, i) => {
                const isOpen = openId === s.id && (!narrow || held?.kind === "source");
                const rests = resting(s.id);
                return (
                  <li key={s.id} className="moon-witness-source" data-source={s.id} data-open={isOpen || undefined}>
                    <button
                      type="button"
                      id={sourceId(s.id)}
                      className="moon-witness-name"
                      aria-expanded={isOpen}
                      onClick={() => chooseSource(s.id)}
                      // before it's chosen, a glance at what rests on it
                      onPointerEnter={(e) => e.pointerType === "mouse" && rests.forEach((c) => c.el?.setAttribute("data-near", ""))}
                      onPointerLeave={() => claims.forEach((c) => c.el?.removeAttribute("data-near"))}
                      onKeyDown={(e) => {
                        const back = chosenEl ?? rests[0]?.el;
                        if (e.key === "ArrowLeft" && back) {
                          e.preventDefault();
                          back.focus();
                        }
                      }}
                    >
                      {s.icon ? (
                        <span aria-hidden className="moon-witness-mark">
                          {s.icon}
                        </span>
                      ) : (
                        <span className="moon-witness-number">{i + 1}</span>
                      )}
                      <span className="moon-witness-title">{s.title}</span>
                      {s.detail && <span className="moon-witness-detail">{s.detail}</span>}
                    </button>
                    <div className="moon-witness-fold" data-open={isOpen ? held?.kind : undefined}>
                      <div>
                        {passage(s, isOpen)}
                        {narrow && isOpen && <p className="moon-witness-foot">{restsWords(s.id)}</p>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </aside>
          {!narrow && (
            <p ref={note} aria-hidden className="moon-witness-note" data-open={(held?.kind === "claim" && !cite) || undefined}>
              no source given
            </p>
          )}
          {narrow && held?.kind === "claim" && (
            <div ref={keepSlip} key={key} className="moon-witness-slip" role="group" aria-label={cite ? byId.get(cite.source)!.title : "No source"}>
              {cite ? (
                <>
                  <p className="moon-witness-slip-name">
                    {byId.get(cite.source)!.icon && (
                      <span aria-hidden className="moon-witness-mark">
                        {byId.get(cite.source)!.icon}
                      </span>
                    )}
                    <span className="moon-witness-title">{byId.get(cite.source)!.title}</span>
                    {byId.get(cite.source)!.detail && <span className="moon-witness-detail">{byId.get(cite.source)!.detail}</span>}
                  </p>
                  {passage(byId.get(cite.source)!, true, true)}
                </>
              ) : (
                <>
                  <div className="moon-witness-words">
                    <p className="moon-witness-around">No source given.</p>
                  </div>
                  <p className="moon-witness-foot">{shut}</p>
                </>
              )}
            </div>
          )}
          <canvas ref={canvas} aria-hidden className="moon-witness-pencil" />
        </div>
        <span id={noneId} hidden>
          No source given
        </span>
        <span role="status" className="sr-only">
          {said}
        </span>
      </div>
    </PageContext.Provider>
  );
}

/** What to say of a source: how many claims rest on it, and whether any of them gets it wrong. */
function restsOn(n: number, wrong: number) {
  const count = (k: number) => COUNT[k] ?? String(k);
  const right = n - wrong;
  const misquote = `${count(wrong)} ${wrong === 1 ? "claim misquotes" : "claims misquote"} it`;
  if (!n) return "Nothing on this page rests on this";
  if (!right) return misquote;
  return `${count(right)} ${right === 1 ? "claim rests" : "claims rest"} on this${wrong ? `. ${misquote}` : ""}`;
}
