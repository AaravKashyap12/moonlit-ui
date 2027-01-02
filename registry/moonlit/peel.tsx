"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { HandClock, type Heard } from "./hand-clock";
import { unhurried, type Work } from "./unhurried";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./peel.css";

/*
 * Peel: a gummed paper seal over something private.
 *
 * The seal is one sheet of paper that bends and never stretches. At any moment
 * it is described by a few numbers: which corner is up, the direction it is
 * pulled (`phi`), how much paper is off the page (`len`), and whether that
 * paper is held out as a flap or left to roll up on itself (`flap`). From
 * those, `bend` walks along the paper turning a little at each step, which
 * gives its true shape; every pose in between is a shape real paper can take,
 * so it can be caught, reversed or let go at any point.
 *
 * Held by a corner, `phi` and `len` are solved so the corner sits exactly
 * under the finger. Let go early and the gum takes it back down. Past the
 * point of no return it comes away and, being gummed paper, rolls itself up
 * against its last edge, inside its own footprint. Roll it out again to reseal.
 *
 * One WebGL context, shared by every seal on the page, lights the sheet from
 * high on the left and prints the frame into each seal's own canvas. Nothing
 * is drawn while nothing moves. Without WebGL, or with reduced motion, the
 * seal changes state with a short fade.
 *
 * What is underneath is not in the document until the seal gives way: until
 * then a peek shows only a security tint, like the inside of a PIN mailer.
 */

export type PeelReason = "press" | "drag" | "timer";

export type PeelProps = Omit<React.ComponentProps<"div">, "children" | "onError"> & {
  /** What is under the seal, in plain words: "API key", "Gift code". Names the control and the region. */
  label: string;
  /** The private content. Put in the document only while the seal is open. */
  children?: React.ReactNode;
  /** Fetches the private content when the seal gives way, so it is never sent to the page before. Wins over `children`. */
  load?: (signal: AbortSignal) => Promise<React.ReactNode>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: PeelReason) => void;
  /** Seal itself again after this many ms. Waits while the content is hovered, focused or selected. */
  resealAfter?: number;
  /** Printed on the seal: who sealed it. */
  maker?: string;
  /** Printed on the seal beside the lifting corner. Default "Lift here". */
  hint?: string;
  disabled?: boolean;
  /** Classes for the box the content sits in. */
  contentClassName?: string;
};

/* ------------------------------------------------------------------ paper */

/** Stations along the lifted paper. */
const STEPS = 260;
/** How far the view leans: paper at height z is seen this much further up the page. */
const LEAN = 0.24;

type Pose = { sx: 1 | -1; sy: 1 | -1; phi: number; len: number; flap: number; ease: number };
type Curve = { x: Float32Array; z: Float32Array; t: Float32Array };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const newCurve = (): Curve => ({ x: new Float32Array(STEPS + 1), z: new Float32Array(STEPS + 1), t: new Float32Array(STEPS + 1) });

/** Radius of the fold while the paper is held out, and of the finished roll. */
type Stock = { fold: number; roll: number; full: number };

/**
 * The paper's profile from the line where it leaves the page to its free end:
 * a round fold, then (as `flap` runs from 1 to 0) a straight flap that is
 * taken up, from its free end, into a roll.
 */
function bend(out: Curve, len: number, flap: number, ease: number, stock: Stock) {
  const inner = stock.roll * 0.4;
  const gap = (Math.PI * (stock.roll * stock.roll * 0.9 - inner * inner)) / stock.full;
  const wound = Math.sqrt(inner * inner + (gap * len) / Math.PI);
  // a corner only just lifted bends gently; the fold tightens as more paper comes up
  const r = mix(wound, stock.fold, flap) + 30 * Math.exp(-len / 26) + ease;
  const turn = Math.PI * mix(1, 0.9, flap);
  const base = turn * r;
  const free = Math.max(0, len - base);
  const curl = free * (1 - flap);
  const straight = free - curl;
  // held out, the flap rises off the fold and bows over toward the hand
  const bow = 0.62 * smooth(0, 150, straight);
  const da = len / STEPS;
  let x = 0;
  let z = 0;
  let t = 0;
  out.x[0] = out.z[0] = out.t[0] = 0;
  for (let i = 1; i <= STEPS; i++) {
    const a = (i - 0.5) * da;
    let k: number;
    if (a < base) k = (1 - 0.62 * flap * Math.cos((2 * Math.PI * a) / base)) / r;
    else if (a < base + straight) k = (bow / straight) * (0.4 + (1.2 * (a - base)) / straight);
    else k = 1 / (Math.sqrt(inner * inner + (gap * (len - a)) / Math.PI) + ease);
    const mid = t + (k * da) / 2;
    x += Math.cos(mid) * da;
    z += Math.sin(mid) * da;
    t += k * da;
    out.x[i] = x;
    out.z[i] = z;
    out.t[i] = t;
  }
}

/* ------------------------------------------------------------------ print */

type Inks = { stock: string; ink: string; gum: string; edge: string; shade: string; depth: number; trace: number; pale: boolean };
type Art = { front: HTMLCanvasElement; back: HTMLCanvasElement };

/** Reads a CSS colour's lightness, roughly, to tell pale ink on dark paper from dark ink on pale paper. */
function rgb(ctx: CanvasRenderingContext2D, colour: string): [number, number, number] {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

/** A small, repeatable random. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Pt = [number, number];

/** A smooth line through points, sampled about every `gap`. */
function through(pts: Pt[], gap: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / gap));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * The picture on the seal: a parcel tied with string. It is modelled as a
 * relief (two cords in a reef knot, with the lay of the twist cut into them)
 * and then ruled the way nineteenth-century medal engravers did it: straight
 * parallel lines that ride up over the form, and swell where it turns from
 * the light. Seen close it is only lines.
 */
function* engrave(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, inks: Inks): Work<void> {
  // a small seal is cut more plainly: thicker string, higher relief, no twist, fewer folds
  const fine = h < 90;
  const rho = clamp(Math.min(h * (fine ? 0.107 : 0.093), w / 15.5), 3.6, 15);
  const step = rho > 8 ? 1 : 0.5;
  const cut = fine ? 0.05 : 0.2; // how deep the lay of the string is cut
  const nx = Math.ceil(w / step) + 1;
  const ny = Math.ceil(h / step) + 1;
  const height = new Float32Array(nx * ny);

  const far = w / 2 / rho + 2;
  const right: Pt[] = [
    [-far, 1.06],
    [-far / 2 - 3, 1.12],
    [-6.4, 1.06],
    [-4.6, 1.1],
    [-2.7, 1.45],
    [0, 2.5],
    [2.4, 3.36],
    [4.3, 3.1],
    [5.5, 1.8],
    [5.8, 0],
  ];
  function* cord(flip: 1 | -1, level: (x: number) => number): Work<void> {
    const loop: Pt[] = [...right, ...right.slice(0, -1).reverse().map(([x, y]): Pt => [x, -y])];
    const line = through(loop.map(([x, y]): Pt => [flip * x * rho + w / 2, y * rho + h / 2]), rho * 0.16);
    let run = 0;
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(0, i - 1)];
      const b = line[Math.min(line.length - 1, i + 1)];
      const [px, py] = line[i];
      if (i) run += Math.hypot(px - line[i - 1][0], py - line[i - 1][1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / len;
      const ty = (b[1] - a[1]) / len;
      const gx = ((px - w / 2) * flip) / rho;
      const zc = level(gx) * rho;
      const reach = Math.ceil((rho * 1.1) / step);
      const ci = Math.round(px / step);
      const cj = Math.round(py / step);
      for (let j = Math.max(0, cj - reach); j <= Math.min(ny - 1, cj + reach); j++)
        for (let k = Math.max(0, ci - reach); k <= Math.min(nx - 1, ci + reach); k++) {
          const ox = k * step - px;
          const oy = j * step - py;
          if (Math.abs(ox * tx + oy * ty) > rho * 0.3) continue;
          const d = (-ox * ty + oy * tx) / rho;
          if (Math.abs(d) >= 1) continue;
          const lay = (run + (ox * tx + oy * ty)) / (rho * 1.9) + Math.asin(d) * 0.4;
          const strand = Math.abs(Math.sin(Math.PI * lay));
          const v = zc + rho * Math.sqrt(1 - d * d) * (1 - cut + cut * Math.sqrt(strand));
          const at = j * nx + k;
          if (v > height[at]) height[at] = v;
        }
      if (i % 12 === 11) yield;
    }
  }
  const near = (x: number, c: number) => Math.exp(-((x - c) ** 2) / 2.6);
  // over, under, over: a reef knot, both ends of each cord leaving on the same side of the other's loop
  yield* cord(1, (x) => 0.1 + 1.15 * near(x, 0));
  yield* cord(-1, (x) => 0.1 + 1.15 * Math.max(smooth(1.4, 4.9, x), near(x, -5.8)));

  // the parcel itself: wrapping paper swelling either side of the string, and gathered in folds round the knot
  const cords = height.slice();
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const X = (i * step - w / 2) / rho;
      const Y = (j * step - h / 2) / rho;
      const r = Math.hypot(X * 0.72, Y);
      const ang = Math.atan2(Y, X * 0.72);
      const fold = (n: number, turn: number) => Math.pow(0.5 + 0.5 * Math.cos(n * ang + turn), 2.4);
      const gather = (0.62 * fold(9, 1.1) + 0.5 * fold(14, 4) + 0.3 * fold(5, 2.2)) * Math.abs(Math.sin(ang)) ** 0.7;
      const swell = 0.5 * smooth(1.6, 7, Math.abs(Y)) - 0.5 * smooth(7, 17, Math.abs(Y));
      const g = rho * (fine ? 0.5 : 1) * (gather * smooth(3, 5.6, r) * Math.exp(-Math.max(0, r - 5) / 6.5) + swell);
      const o = j * nx + i;
      if (g > height[o]) height[o] = g;
    }
    if (j % 8 === 7) yield;
  }

  // ease the cliffs where one cord drops to another, so a ruled line can follow them
  for (let pass = 0; pass < 2; pass++) {
    const from = height.slice();
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = j * nx + i;
        height[o] = (from[o] * 4 + from[o - 1] + from[o + 1] + from[o - nx] + from[o + nx]) / 8;
      }
    yield;
  }

  const at = (x: number, y: number) => {
    const fx = clamp(x / step, 0, nx - 1.001);
    const fy = clamp(y / step, 0, ny - 1.001);
    const i = fx | 0;
    const j = fy | 0;
    const u = fx - i;
    const v = fy - j;
    const o = j * nx + i;
    return (height[o] * (1 - u) + height[o + 1] * u) * (1 - v) + (height[o + nx] * (1 - u) + height[o + nx + 1] * u) * v;
  };

  // light from high on the left, with the shadow it throws
  const tone = (x: number, y: number) => {
    const e = step * 1.1;
    const c = at(x, y);
    const gx = (at(x + e, y) - at(x - e, y)) / (2 * e);
    const gy = (at(x, y + e) - at(x, y - e)) / (2 * e);
    const lit = (0.5 * gx + 0.62 * gy + 0.72) / Math.sqrt(1 + gx * gx + gy * gy) / 0.72;
    let cast = 0;
    for (let i = 1; i <= 7; i++) {
      const d = (i * rho * 1.7) / 7;
      cast = Math.max(cast, (at(x - d * 0.62, y - d * 0.78) - c) / rho - (d / rho) * 0.72);
    }
    const ground = cords[Math.round(clamp(y / step, 0, ny - 1)) * nx + Math.round(clamp(x / step, 0, nx - 1))] < rho * 0.3;
    // the field stays back so the string comes forward, on either paper
    const l = ground ? (inks.pale ? 0.27 : 0.42) + 0.5 * (clamp(lit, 0.2, 1.5) - 1) : 0.12 + 0.62 * clamp(lit, 0, 1.42);
    return clamp(l * (1 - 0.72 * smooth(0, 0.5, cast)), 0.02, 0.97);
  };

  const pitch = fine ? 1.75 : clamp(h / 52, 2, 2.7);
  const rise = fine ? 0.3 : 0.2; // how far a line rides up over the form
  const rows = Math.floor(h / pitch);
  const top = (h - (rows - 1) * pitch) / 2;
  const cols = Math.ceil(w / 1.25);
  const dx = w / cols;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.fillStyle = inks.ink;
  let above = new Float32Array(cols + 1).fill(-99);
  for (let r = -1; r < rows + 8; r++) {
    const y = top + r * pitch;
    const line = new Float32Array(cols + 1);
    const half = new Float32Array(cols + 1);
    for (let i = 0; i <= cols; i++) {
      const x = i * dx;
      line[i] = Math.max(y - at(x, y) * rise + rho * rise * 0.8, above[i] + pitch * 0.42);
      const l = tone(x, y);
      half[i] = (pitch / 2) * clamp(inks.pale ? l * 1.02 : 1.06 - l, 0.09, 0.96);
    }
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) ctx.lineTo(i * dx, line[i] - half[i]);
    for (let i = cols; i >= 0; i--) ctx.lineTo(i * dx, line[i] + half[i]);
    ctx.fill();
    above = line;
    yield;
  }
  ctx.restore();
}

let grainTiles: Record<string, HTMLCanvasElement> = {};
/** Specks of one colour, for the tooth of the paper and the way ink misses it. */
function grain(colour: string, seed: number, power: number) {
  const key = `${colour}|${seed}|${power}`;
  if (grainTiles[key]) return grainTiles[key];
  if (Object.keys(grainTiles).length > 24) grainTiles = {};
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const [r, g, b] = rgb(ctx, colour);
  const img = ctx.createImageData(256, 256);
  const roll = dice(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r * 255;
    img.data[i + 1] = g * 255;
    img.data[i + 2] = b * 255;
    img.data[i + 3] = 255 * Math.pow(roll(), power);
  }
  ctx.putImageData(img, 0, 0);
  return (grainTiles[key] = c);
}

type Words = { maker: string; hint: string; sans: string; serif: string };

const isStrip = (w: number, h: number) => h < 104 || w / h > 2.7;

/** Prints both faces of the seal at `scale` pixels per CSS pixel. */
function* print(w: number, h: number, scale: number, inks: Inks, words: Words): Work<Art> {
  const face = () => {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const ctx = c.getContext("2d")!;
    ctx.scale(c.width / w, c.height / h);
    return [c, ctx] as const;
  };
  const speckle = (ctx: CanvasRenderingContext2D, colour: string, alpha: number, seed: number, power: number, size: number) => {
    ctx.save();
    ctx.scale(size, size);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ctx.createPattern(grain(colour, seed, power), "repeat")!;
    ctx.fillRect(0, 0, w / size, h / size);
    ctx.restore();
  };

  const [front, ctx] = face();
  ctx.fillStyle = inks.stock;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = inks.ink;
  ctx.strokeStyle = inks.ink;
  ctx.textBaseline = "alphabetic";

  const rule = (x: number, y: number, rw: number, rh: number, weight: number) => {
    ctx.lineWidth = weight;
    ctx.strokeRect(x, y, rw, rh);
  };
  /** The little arrow drawn beside the hint: up and over, the way the paper goes. */
  const arrow = (x: number, y: number, s: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-s, s);
    ctx.lineWidth = 1.1 / s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-0.5, 0.42);
    ctx.bezierCurveTo(-0.52, -0.3, 0, -0.62, 0.5, -0.22);
    ctx.moveTo(0.5, -0.66);
    ctx.lineTo(0.52, -0.2);
    ctx.lineTo(0.06, -0.18);
    ctx.stroke();
    ctx.restore();
  };

  if (isStrip(w, h)) {
    // a strip: the string runs the whole way, with a paper tablet at each end
    const m = Math.max(4.5, h * 0.09);
    ctx.font = `italic 500 ${clamp(h * 0.27, 13, 18)}px ${words.serif}`;
    const hintW = words.hint ? ctx.measureText(words.hint).width + 30 : 0;
    ctx.font = `600 ${clamp(h * 0.155, 8.5, 10.5)}px ${words.sans}`;
    const makerW = words.maker ? ctx.measureText(words.maker).width + 20 : 0;
    const room = w - 2 * m - hintW - makerW > h * 1.9;
    const leftW = room ? makerW : 0;
    const rightW = room || w - 2 * m - hintW > h * 1.4 ? hintW : 0;
    yield* engrave(ctx, m + 2 + leftW, m + 2, w - 2 * m - 4 - leftW - rightW, h - 2 * m - 4, inks);
    rule(m, m, w - 2 * m, h - 2 * m, 0.9);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const x of [leftW && m + leftW, rightW && w - m - rightW]) {
      if (!x) continue;
      ctx.moveTo(x, m);
      ctx.lineTo(x, h - m);
    }
    ctx.stroke();
    if (leftW) {
      ctx.font = `600 ${clamp(h * 0.155, 8.5, 10.5)}px ${words.sans}`;
      ctx.textAlign = "center";
      ctx.fillText(words.maker, m + leftW / 2, h / 2 + clamp(h * 0.155, 8.5, 10.5) * 0.36);
    }
    if (rightW) {
      const size = clamp(h * 0.27, 13, 18);
      ctx.font = `italic 500 ${size}px ${words.serif}`;
      ctx.textAlign = "left";
      ctx.fillText(words.hint, w - m - rightW + 9, h / 2 + size * 0.3);
      arrow(w - m - 12, h / 2 + 1, 8.5);
    }
  } else {
    // a label: the picture above, two lines of type on bare paper below
    const m = clamp(Math.min(w, h) * 0.055, 7, 11);
    const foot = clamp(h * 0.15, 21, 28);
    yield* engrave(ctx, m + 2.5, m + 2.5, w - 2 * m - 5, h - 2 * m - foot - 5, inks);
    rule(m, m, w - 2 * m, h - 2 * m - foot, 0.9);
    const base = h - m - foot * 0.2;
    const small = clamp(foot * 0.41, 9.5, 11.5);
    const large = clamp(foot * 0.62, 14.5, 17.5);
    if (words.maker) {
      ctx.font = `600 ${small}px ${words.sans}`;
      ctx.textAlign = "left";
      ctx.fillText(words.maker, m, base);
    }
    if (words.hint) {
      ctx.font = `italic 500 ${large}px ${words.serif}`;
      ctx.textAlign = "right";
      ctx.fillText(words.hint, w - m - 17, base);
      arrow(w - m - 6, base - large * 0.26, 8.5);
    }
  }
  yield;
  speckle(ctx, inks.stock, 0.3, 11, 3.2, 1 / scale); // ink missing the tooth
  yield;
  speckle(ctx, inks.stock, 0.13, 5, 1.2, 1.6); // and lying unevenly
  yield;
  speckle(ctx, inks.ink, 0.045, 23, 2, 1 / scale); // fibre
  yield;

  const [back, btx] = face();
  btx.fillStyle = inks.stock;
  btx.fillRect(0, 0, w, h);
  // the print, faintly through the sheet: drawn small and back up, because paper blurs what it lets through
  const soft = document.createElement("canvas");
  soft.width = Math.ceil(w / 1.6);
  soft.height = Math.ceil(h / 1.6);
  const stx = soft.getContext("2d")!;
  stx.imageSmoothingQuality = "high";
  stx.drawImage(front, 0, 0, soft.width, soft.height);
  btx.globalAlpha = 0.24;
  btx.imageSmoothingQuality = "high";
  btx.drawImage(soft, 0, 0, w, h);
  btx.globalAlpha = 1;
  // dried gum stops short of the cut edge, and is broken with fine ribs so the sheet lies flat
  btx.fillStyle = inks.gum;
  const d = isStrip(w, h) ? 3 : 4.5;
  btx.fillRect(d, d, w - 2 * d, h - 2 * d);
  btx.save();
  btx.beginPath();
  btx.rect(d, d, w - 2 * d, h - 2 * d);
  btx.clip();
  btx.strokeStyle = inks.ink;
  btx.globalAlpha = 0.022;
  btx.lineWidth = 1.6;
  btx.beginPath();
  for (let x = -h; x < w + h; x += 5) {
    btx.moveTo(x, h);
    btx.lineTo(x + h * 0.7, 0);
  }
  btx.stroke();
  btx.restore();
  yield;
  speckle(btx, inks.ink, 0.05, 31, 2.4, 1 / scale);
  yield;
  speckle(btx, inks.stock, 0.25, 7, 1.4, 2);
  yield;
  return { front, back };
}

/* ------------------------------------------------------------------ light */

const TALL = 256;
const COMMON = `#version 300 es
precision highp float;
#define TALL ${TALL}.
#define LEAN ${LEAN}
uniform vec4 uBox;   // the canvas in page pixels: left, top, width, height
uniform vec2 uSize;  // the seal
uniform float uTeeth; // spacing of the perforations
`;
const VERT = `${COMMON}
in vec3 aPos; in vec2 aMat; in float aTurn;
uniform vec2 uN; uniform float uOff; uniform vec3 uCast;
out vec3 vP; out vec2 vM; out vec3 vN;
void main() {
  vN = vec3(-uN * sin(aTurn), cos(aTurn));
  vP = aPos + vN * uOff;
  vM = aMat;
  vec2 s = uCast.z > 0. ? vP.xy + uCast.xy * vP.z : vec2(vP.x, vP.y - LEAN * vP.z);
  vec2 c = (s - uBox.xy) / uBox.zw * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, -vP.z / TALL, 1.);
}`;
// the cut: a straight-edged sheet torn from a strip along two rows of perforations
const CUT = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float cut(vec2 m) {
  vec2 q = abs(m) - uSize * .5;
  float d = max(q.x, q.y);
  float row = floor((m.y + uSize.y * .5) / uTeeth);
  float y = (fract((m.y + uSize.y * .5) / uTeeth) - .5) * uTeeth;
  float torn = (hash(vec2(row, m.x > 0. ? 3. : 9.)) - .5) * .5;
  float hole = uTeeth * .31 - length(vec2(q.x + .1 + torn * .4, y));
  return max(d, hole);
}`;
const DEPTH_FRAG = `${COMMON}${CUT}
in vec3 vP; in vec2 vM; in vec3 vN;
void main() { if (cut(vM) > 0.) discard; }`;
const LIGHT = `
uniform sampler2D uSun; uniform sampler2D uSky; uniform vec3 uL; uniform float uAmb;
const vec2 CAST = vec2(.62, .74);
float tall(sampler2D t, vec2 q) {
  vec2 uv = (q - uBox.xy) / uBox.zw;
  return (1. - 2. * texture(t, vec2(uv.x, 1. - uv.y)).r) * TALL;
}
vec2 spot(float i, float n, float a) {
  float r = sqrt((i + .5) / n), t = i * 2.39996 + a;
  return r * vec2(cos(t), sin(t));
}
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float sun(vec3 P, float bias) {
  vec2 q = P.xy + CAST * P.z;
  float a = noise(gl_FragCoord.xy) * 6.283, sum = 0., n = 0.;
  for (float i = 0.; i < 14.; i++) {
    float h = tall(uSun, q + spot(i, 14., a) * 15.);
    if (h > P.z + bias) { sum += h - P.z; n++; }
  }
  if (n < .5) return 1.;
  float wide = clamp(sum / n * .3, .7, 17.), dark = 0.;
  for (float i = 0.; i < 30.; i++)
    dark += step(P.z + bias, tall(uSun, q + spot(i, 30., a) * wide));
  return 1. - dark / 30.;
}
float sky(vec3 P, float bias) {
  float a = noise(gl_FragCoord.yx + 17.) * 6.283, o = 0.;
  for (float i = 0.; i < 22.; i++) {
    vec2 d = spot(i, 22., a) * 30.;
    float h = tall(uSky, P.xy + d) - P.z - bias, r = length(d);
    o += clamp(h / (r + 5.), 0., 1.) * (1. - r / 36.);
  }
  return clamp(1. - o / 22. * 1.9, 0., 1.);
}`;
const GROUND_VERT = `${COMMON}
in vec2 aQuad; out vec2 vG;
void main() { vG = uBox.xy + (aQuad * .5 + .5) * uBox.zw; gl_Position = vec4(aQuad.x, -aQuad.y, .9, 1.); }`;
const GROUND_FRAG = `${COMMON}${CUT}${LIGHT}
in vec2 vG; out vec4 o; uniform vec3 uShade; uniform float uDepth; uniform vec4 uTrace;
void main() {
  vec3 P = vec3(vG, 0.);
  float light = uAmb * sky(P, .1) + (1. - uAmb) * sun(P, .12);
  vec2 e = min(vG - uBox.xy, uBox.xy + uBox.zw - vG);
  float a = (1. - light) * uDepth * smoothstep(0., 12., min(e.x, e.y));
  // where the seal has been: the page kept a shade cleaner inside, a line of gum along the edge
  float d = cut(vG);
  float t = uTrace.a * (.28 * smoothstep(.5, -.5, d) + smoothstep(1.1, 0., abs(d + .5)));
  a = max(0., a + (noise(gl_FragCoord.xy) - .5) / 255.);
  o = vec4(uShade * a + uTrace.rgb * t * (1. - a), a + t * (1. - a));
}`;
const SHEET_FRAG = `${COMMON}${CUT}${LIGHT}
in vec3 vP; in vec2 vM; in vec3 vN; out vec4 o;
uniform sampler2D uFront; uniform sampler2D uBack; uniform vec3 uEdge; uniform float uPly;
void main() {
  float d = cut(vM), aa = max(fwidth(d), 1e-4);
  float a = clamp(.5 - d / aa, 0., 1.);
  if (a < .02) discard;
  bool front = dot(vN, vec3(0., LEAN, 1.)) > 0.;
  vec3 N = normalize(front ? vN : -vN);
  vec2 uv = clamp(vM / uSize + .5, .001, .999);
  vec3 f = texture(uFront, uv).rgb;
  vec3 c = uEdge;
  float facing = dot(N, uL) / uL.z, through = max(0., -facing);
  if (front && uPly > 1.5) c = f;
  else if (!front && uPly < .5) {
    c = texture(uBack, uv).rgb;
    c = mix(c, c * mix(vec3(1.), f / max(uEdge, .05), .75), through * .5); // the print crossing the light
  }
  float lit = max(0., facing);
  float light = uAmb * sky(vP, 1.6) + (1. - uAmb) * lit * sun(vP, 1.7) + through * .2;
  light = light > 1. ? 1. + (light - 1.) * .3 : light;
  c *= pow(vec3(light), vec3(.94, 1., 1.07));
  o = vec4(c * a, a);
}`;

type Frame = { verts: Float32Array; count: number; n: Pt; box: [number, number, number, number]; size: Pt; teeth: number };
type Plates = { front: WebGLTexture; back: WebGLTexture };

/** The one press on the page: a WebGL canvas every seal is printed on in turn. */
class Press {
  canvas = document.createElement("canvas");
  gl: WebGL2RenderingContext;
  private sheet: Prog;
  private ground: Prog;
  private depth: Prog;
  private buf: WebGLBuffer;
  private sheetVao: WebGLVertexArrayObject;
  private quadVao: WebGLVertexArrayObject;
  private maps: { tex: WebGLTexture; fbo: WebGLFramebuffer }[];
  private mapSize = [0, 0];
  lost = false;

  constructor() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", () => {
      this.lost = true;
    });
    this.sheet = new Prog(gl, VERT, SHEET_FRAG);
    this.depth = new Prog(gl, VERT, DEPTH_FRAG);
    this.ground = new Prog(gl, GROUND_VERT, GROUND_FRAG);
    this.buf = gl.createBuffer()!;
    this.sheetVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.sheetVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 24, 20);
    this.quadVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.maps = [0, 1].map(() => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return { tex, fbo: gl.createFramebuffer()! };
    });
  }

  plate(source: HTMLCanvasElement): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return tex;
  }

  /** Lights one frame and prints it onto `to`. */
  pull(to: HTMLCanvasElement, frame: Frame, plates: Plates, inks: Inks & { rgb: Record<"edge" | "shade" | "ink", [number, number, number]> }, scale: number) {
    const gl = this.gl;
    const pw = Math.round(frame.box[2] * scale);
    const ph = Math.round(frame.box[3] * scale);
    if (this.canvas.width < pw || this.canvas.height < ph) {
      this.canvas.width = Math.max(this.canvas.width, pw);
      this.canvas.height = Math.max(this.canvas.height, ph);
    }
    // shadow maps at one and a quarter texels to the pixel, cut to this seal's box
    const mw = Math.ceil(frame.box[2] * 1.25);
    const mh = Math.ceil(frame.box[3] * 1.25);
    if (this.mapSize[0] !== mw || this.mapSize[1] !== mh) {
      this.mapSize = [mw, mh];
      for (const m of this.maps) {
        gl.bindTexture(gl.TEXTURE_2D, m.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, mw, mh, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, m.tex, 0);
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
      }
    }
    const shared = (p: Prog) => {
      gl.useProgram(p.id);
      gl.uniform4f(p.at("uBox"), ...frame.box);
      gl.uniform2f(p.at("uSize"), ...frame.size);
      gl.uniform1f(p.at("uTeeth"), frame.teeth);
      gl.uniform2f(p.at("uN"), ...frame.n);
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(this.sheetVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, frame.verts, gl.DYNAMIC_DRAW);

    shared(this.depth);
    gl.uniform1f(this.depth.at("uOff"), 0.8);
    gl.viewport(0, 0, mw, mh);
    [CAST, [0, 0]].forEach((cast, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.maps[i].fbo);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(this.depth.at("uCast"), cast[0], cast[1], 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, frame.count);
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pw, ph);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const tex = (unit: number, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    tex(2, this.maps[0].tex);
    tex(3, this.maps[1].tex);
    const lit = (p: Prog) => {
      shared(p);
      gl.uniform1i(p.at("uSun"), 2);
      gl.uniform1i(p.at("uSky"), 3);
      gl.uniform3f(p.at("uL"), ...SUN);
      gl.uniform1f(p.at("uAmb"), 0.46);
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    lit(this.ground);
    gl.uniform3f(this.ground.at("uShade"), ...inks.rgb.shade);
    gl.uniform1f(this.ground.at("uDepth"), inks.depth);
    gl.uniform4f(this.ground.at("uTrace"), ...inks.rgb.ink, inks.trace);
    gl.depthMask(false);
    gl.bindVertexArray(this.quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);

    tex(0, plates.front);
    tex(1, plates.back);
    lit(this.sheet);
    gl.uniform1i(this.sheet.at("uFront"), 0);
    gl.uniform1i(this.sheet.at("uBack"), 1);
    gl.uniform3f(this.sheet.at("uEdge"), ...inks.rgb.edge);
    gl.uniform3f(this.sheet.at("uCast"), 0, 0, 0);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(this.sheetVao);
    // three plies, so the paper has an edge you can see
    for (const [ply, off] of [
      [2, 1.15],
      [0, 0.1],
      [1, 0.65],
    ]) {
      gl.uniform1f(this.sheet.at("uPly"), ply);
      gl.uniform1f(this.sheet.at("uOff"), off);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, frame.count);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.disable(gl.SCISSOR_TEST);

    if (to.width !== pw || to.height !== ph) {
      to.width = pw;
      to.height = ph;
    }
    const ctx = to.getContext("2d")!;
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(this.canvas, 0, this.canvas.height - ph, pw, ph, 0, 0, pw, ph);
  }

  /** Give everything back. The seals keep the frame last printed on them. */
  close() {
    this.lost = true;
    for (const m of this.maps) this.gl.deleteTexture(m.tex);
    this.canvas.width = this.canvas.height = 1; // before the context goes: after that it keeps its size
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

const CAST: Pt = [0.62, 0.74];
/** Toward the light: high, and to the left. */
const SUN = ((): [number, number, number] => {
  const l = Math.hypot(CAST[0], CAST[1], 1);
  return [-CAST[0] / l, -CAST[1] / l, 1 / l];
})();

class Prog {
  id: WebGLProgram;
  private places = new Map<string, WebGLUniformLocation | null>();
  private gl: WebGL2RenderingContext;
  constructor(gl: WebGL2RenderingContext, vert: string, frag: string) {
    this.gl = gl;
    this.id = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(this.id, s);
    }
    ["aPos", "aMat", "aTurn"].forEach((n, i) => gl.bindAttribLocation(this.id, i, n));
    gl.bindAttribLocation(this.id, 0, "aQuad");
    gl.linkProgram(this.id);
  }
  at(name: string) {
    if (!this.places.has(name)) this.places.set(name, this.gl.getUniformLocation(this.id, name));
    return this.places.get(name)!;
  }
}

let press: Press | null | undefined;
function getPress(): Press | null {
  if (press?.lost) press = undefined;
  if (press === undefined) {
    try {
      press = new Press();
    } catch {
      press = null;
    }
  }
  return press;
}

/** How far off the window a seal gets itself ready, px. */
const AHEAD = 600;
function close(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return r.bottom > 1 - AHEAD && r.top < window.innerHeight + AHEAD - 1;
}

/** The seals on the screen, or about to be. */
const showing = new Set<Seal>();
let shutting = 0;
/** With no seal to print, the press is put away: at a phone's sharpness it holds a hundred megabytes. */
function attend(seal: Seal, here: boolean) {
  if (here) showing.add(seal);
  else showing.delete(seal);
  window.clearTimeout(shutting);
  if (showing.size) return;
  shutting = window.setTimeout(() => {
    press?.close();
    if (press) press = undefined;
  }, 400);
}

/* ------------------------------------------------------------------- hand */

/** No hand rolls paper dead straight: one end of the finished roll runs out this many pixels past the other. */
const ASKEW = 5.5;
const HOME: Pt = [1, 1];
type Speed = { phi: number; len: number; flap: number; ease: number };
type Grip =
  | { kind: "wait"; x: number; y: number }
  /**
   * By a corner, which was this far from the pointer when it was taken. Taken
   * at the corner (`pinch`), it comes the rest of the way in as you pull;
   * taken further in, or in flight, it keeps its distance.
   */
  | { kind: "tip"; dx: number; dy: number; px: number; py: number; x: number; y: number; pinch: boolean; pulled: boolean }
  /** By the roll: the line it touches down on follows the pointer. */
  | { kind: "roll"; from: number; px: number; py: number };

type SealEvents = {
  /** The gum gave way while the paper was still in the hand. */
  onGive: () => void;
  /** It came to rest. */
  onRest: (open: boolean) => void;
};

/** One seal's paper: where it is, what it is doing, and how to draw it. */
class Seal {
  w = 0;
  h = 0;
  open = false;
  reduced = false;
  visible = true;
  pose: Pose = { sx: 1, sy: 1, phi: Math.PI / 4, len: 0, flap: 1, ease: 0 };
  private v: Speed = { phi: 0, len: 0, flap: 0, ease: 0 };
  private curve = newCurve();
  private trial = newCurve();
  private grip: Grip | null = null;
  /** What was left over when it was caught, let go of quickly. */
  private slack = { phi: 0, len: 0 };
  /** A pointer close by: 0 to 1. */
  private near = 0;
  /** The corner that should be up at rest: the one the print points to, or the one under a mouse. */
  private want: Pt = HOME;
  /** Paper remembers: a seal that has been opened never lies quite as flat. */
  private creased = false;
  private raf = 0;
  private last = 0;
  private clock: HandClock | null = null;
  /** When the hand last moved it, and for how long it has since the last frame, in ms by that clock. */
  private movedAt = 0;
  private moved = 0;
  private slow = 0;
  private plates: Plates | null = null;
  private platesOn: Press | null = null;
  private art: Art | null = null;
  private inks: (Inks & { rgb: Record<"edge" | "shade" | "ink", [number, number, number]> }) | null = null;
  private verts = new Float32Array((STEPS + 3) * 2 * 6);

  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private events: SealEvents;
  constructor(root: HTMLElement, canvas: HTMLCanvasElement, events: SealEvents) {
    this.root = root;
    this.canvas = canvas;
    this.events = events;
  }

  get strip() {
    return isStrip(this.w, this.h);
  }
  get held() {
    return !!this.grip;
  }
  get flat() {
    return !getPress();
  }
  /** Which side the paper rolls up against: a strip sideways, a label up (or down). */
  get goal() {
    return this.strip ? (ASKEW * 0.45) / this.w : Math.PI / 2 - ASKEW / this.h;
  }
  /** Paper left stuck down along the last edge, so a printed margin still shows beside the roll. */
  private get keep() {
    return this.strip ? 17 : 23 + (ASKEW * this.w) / this.h / 2;
  }
  private get full() {
    return Math.max(20, this.reach(this.goal) - this.keep);
  }
  private get stock(): Stock {
    const m = Math.min(this.w, this.h);
    return { fold: clamp(m * 0.11, 8, 15), roll: clamp(m * 0.13, 12, 15.5), full: this.full };
  }
  private get lift() {
    const m = Math.min(this.w, this.h);
    return clamp(m * 0.27, 15, 30) * (1 + 0.55 * this.near) + (this.creased ? 2.5 : 0);
  }
  private reach(phi: number) {
    return this.w * Math.cos(phi) + this.h * Math.sin(phi);
  }

  /* -- geometry -- */

  /** How far the free corner has travelled, and how high it is. */
  private tip(len: number, flap: number, ease: number) {
    bend(this.trial, len, flap, ease, this.stock);
    return { gone: len - this.trial.x[STEPS], z: this.trial.z[STEPS] };
  }

  /** Where the lifted corner is seen, from the centre of the seal. */
  private corner(p: Pose) {
    const t = this.tip(p.len, p.flap, p.ease);
    return { x: p.sx * (this.w / 2 - Math.cos(p.phi) * t.gone), y: p.sy * (this.h / 2 - Math.sin(p.phi) * t.gone) - LEAN * t.z };
  }

  /** The pose that puts the free corner under a point. */
  private solve(x: number, y: number, p: Pose) {
    const m = Math.min(this.w, this.h);
    let z = 0;
    let phi = p.phi;
    let len = p.len;
    for (let pass = 0; pass < 3; pass++) {
      // glued paper can't be pulled outward: past the edge it simply won't follow
      const dx = Math.max(0, this.w / 2 - p.sx * x);
      const dy = Math.max(0, this.h / 2 - p.sy * (y + LEAN * z));
      const far = Math.hypot(dx, dy);
      const raw = far > 0.5 ? Math.atan2(dy, dx) : Math.PI / 4;
      // the first few millimetres always start from the corner, whichever way the hand sets off
      phi = mix(Math.PI / 4, raw, smooth(0.04 * m, 0.42 * m, far));
      let want = far * Math.cos(raw - phi);
      const most = this.reach(phi) - this.keep;
      const top = this.tip(most, p.flap, p.ease).gone;
      if (want > top * 0.9) want = top * (0.9 + 0.1 * (1 - Math.exp(-(want - top * 0.9) / (top * 0.1)))); // the last edge holds
      let a = 0;
      let b = most;
      for (let i = 0; i < 18; i++) {
        len = (a + b) / 2;
        if (this.tip(len, p.flap, p.ease).gone < want) a = len;
        else b = len;
      }
      z = this.tip(len, p.flap, p.ease).z;
    }
    return { phi, len };
  }

  /* -- the hand -- */

  /** Pointer near the sealed paper (or its roll): it stirs toward the hand. Null when it leaves. */
  approach(at: { x: number; y: number } | null) {
    if (this.grip) return;
    const m = Math.min(this.w, this.h);
    let near = 0;
    let want: Pt = HOME;
    if (at) {
      if (this.open) near = 1;
      else {
        const sx = at.x < 0 ? -1 : 1;
        const sy = at.y < 0 ? -1 : 1;
        const d = Math.hypot(this.w / 2 - Math.abs(at.x), this.h / 2 - Math.abs(at.y));
        const close = d < Math.max(44, m * 0.45);
        if (close) want = [sx, sy];
        near = close ? 1 : 0.35;
      }
    }
    if (near === this.near && want[0] === this.want[0] && want[1] === this.want[1]) return;
    this.near = near;
    this.want = want;
    if (!this.reduced) this.wake();
  }

  /** The corner that is up isn't the one that should be. */
  private get astray() {
    return !this.open && this.pose.len < 60 && (this.pose.sx !== this.want[0] || this.pose.sy !== this.want[1]);
  }

  private turnTo(sx: number, sy: number) {
    this.pose = { ...this.pose, sx: sx < 0 ? -1 : 1, sy: sy < 0 ? -1 : 1, len: 0, phi: Math.PI / 4 };
    this.v = { phi: 0, len: 0, flap: 0, ease: 0 };
  }

  grab(x: number, y: number, e: Heard) {
    if (!this.w) return; // there is no paper to hold yet
    this.clock = new HandClock(e);
    this.movedAt = -Infinity;
    this.moved = 0;
    const p = this.pose;
    const rolled = this.open || (p.flap < 0.5 && p.len > this.full * 0.3);
    if (rolled) this.grip = { kind: "roll", from: this.along(x, y) + p.len, px: x, py: y };
    else if (p.len > 70) this.hold(x, y, false);
    else {
      const sx = x < 0 ? -1 : 1;
      const sy = y < 0 ? -1 : 1;
      const d = Math.hypot(this.w / 2 - Math.abs(x), this.h / 2 - Math.abs(y));
      if (d < Math.max(56, Math.min(this.w, this.h) * 0.4)) {
        if (sx !== p.sx || sy !== p.sy) this.turnTo(sx, sy);
        this.hold(x, y, true);
      } else this.grip = { kind: "wait", x, y };
    }
    this.v = { phi: 0, len: 0, flap: 0, ease: 0 };
    this.wake();
  }

  private along(x: number, y: number) {
    return this.strip ? x * this.pose.sx : y * this.pose.sy;
  }

  private hold(x: number, y: number, pinch: boolean) {
    const p = this.pose;
    if (p.len < 40) p.flap = 1;
    const c = this.corner(p);
    const s = this.solve(c.x, c.y, p);
    this.slack = { phi: p.phi - s.phi, len: p.len - s.len };
    this.grip = { kind: "tip", dx: c.x - x, dy: c.y - y, px: x, py: y, x, y, pinch, pulled: false };
  }

  drag(x: number, y: number, e: Heard): void {
    const g = this.grip;
    if (!g) return;
    if (g.kind === "wait") {
      const dx = x - g.x;
      const dy = y - g.y;
      if (Math.hypot(dx, dy) < 4) return;
      // from the middle: the corner opposite the way the hand is going comes up
      const sx = Math.abs(dx) > 1.5 ? (dx < 0 ? 1 : -1) : this.pose.sx;
      const sy = Math.abs(dy) > 1.5 ? (dy < 0 ? 1 : -1) : this.pose.sy;
      if (sx !== this.pose.sx || sy !== this.pose.sy) this.turnTo(sx, sy);
      this.hold(g.x, g.y, false);
      return this.drag(x, y, e);
    }
    if (g.kind === "tip" && !g.pulled) {
      this.hold(g.x, g.y, g.pinch); // it may have risen under the finger since it was taken
      this.grip = { ...(this.grip as typeof g), pulled: true };
      return this.drag(x, y, e);
    }
    g.px = x;
    g.py = y;
    this.moved += this.clock!.since(e);
    this.movedAt = this.clock!.at;
    this.wake();
  }

  /** Let go, or with no event taken out of the hand. Says whether the seal is now open. */
  drop(e: Heard | null): boolean {
    const g = this.grip;
    this.grip = null;
    if (!g || g.kind === "wait") {
      this.wake();
      return this.open;
    }
    if (e) this.clock!.since(e);
    if (!e || this.clock!.at - this.movedAt > 70) this.v = { phi: 0, len: 0, flap: 0, ease: 0 };
    const p = this.pose;
    const len = p.len + this.v.len * 0.16; // where the throw would carry it
    const next = !e ? this.open : g.kind === "roll" ? len > this.full * 0.55 : this.tip(clamp(len, 0, this.reach(p.phi)), 1, 0).gone / this.reach(p.phi) > 0.42;
    this.go(next);
    return next;
  }

  /** Head for open or closed, from wherever it is. */
  go(open: boolean) {
    const changed = this.open !== open;
    this.open = open;
    if (open) this.creased = true;
    // not printed yet: it is put where it belongs as soon as it is
    if (this.grip || !this.w) return;
    if (this.reduced || !this.visible || document.hidden || this.flat) {
      this.settle();
      if (changed && this.visible) this.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return;
    }
    this.wake();
  }

  /** The roll leans out a little: it is about to close. */
  stir() {
    this.v.len -= 90;
    this.wake();
  }

  /** Straight to rest. */
  settle() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!this.open && (this.pose.sx !== this.want[0] || this.pose.sy !== this.want[1])) this.turnTo(...this.want);
    const p = this.pose;
    this.v = { phi: 0, len: 0, flap: 0, ease: 0 };
    p.ease = 0;
    if (this.open) Object.assign(p, { phi: this.goal, len: this.full, flap: 0 });
    else Object.assign(p, { phi: Math.PI / 4, len: this.lift });
    this.draw(true);
    this.events.onRest(this.open);
  }

  /* -- time -- */

  private wake() {
    if (this.raf || !this.w) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    const gap = this.last ? now - this.last : 1000 / 60;
    this.last = now;
    this.slow = mix(this.slow, gap, 0.15);
    const dt = clamp(gap / 1000, 0.001, 0.034);
    const p = this.pose;
    const busy = this.grip ? this.follow(dt) : this.fall(dt);
    if (!busy && !this.grip) {
      this.draw(true);
      this.events.onRest(this.open);
      return;
    }
    this.draw(false);
    if (busy) this.raf = requestAnimationFrame(this.tick);
    if (this.grip?.kind === "tip" && !this.open && this.tip(p.len, 1, 0).gone / this.reach(p.phi) > 0.42) {
      this.open = this.creased = true;
      this.events.onGive();
    }
  };

  /** In the hand: exactly where the finger is. */
  private follow(dt: number) {
    const g = this.grip!;
    const p = this.pose;
    const was = { phi: p.phi, len: p.len };
    let busy = false;
    if (g.kind === "wait") busy = this.fall(dt);
    else if (g.kind === "tip" && g.pinch && !g.pulled) busy = this.spring("len", this.lift * 1.5, 320, 30, dt, 0.1);
    else if (g.kind === "tip") {
      busy = this.spring("flap", 1, 260, 30, dt, 0.004);
      busy = this.spring("ease", 0, 200, 24, dt, 0.05) || busy;
      const apart = g.pinch ? Math.exp(-Math.hypot(g.px - g.x, g.py - g.y) / 30) : 1;
      const s = this.solve(g.px + g.dx * apart, g.py + g.dy * apart, p);
      const k = Math.exp(-dt / 0.08);
      this.slack.phi *= k;
      this.slack.len *= k;
      p.phi = s.phi + this.slack.phi;
      p.len = Math.max(0, s.len + this.slack.len);
      busy = busy || Math.abs(this.slack.len) > 0.2 || Math.abs(this.slack.phi) > 0.004;
    } else {
      busy = this.spring("flap", 0, 160, 25, dt, 0.004);
      busy = this.spring("phi", this.goal, 160, 25, dt, 0.002) || busy;
      busy = this.spring("ease", 0, 120, 14, dt, 0.05) || busy;
      const len = g.from - this.along(g.px, g.py);
      const over = len - this.full;
      p.len = over > 0 ? this.full + 5 * (1 - Math.exp(-over / 30)) : Math.max(this.lift, len);
    }
    if (g.kind !== "wait") {
      // a page that is behind draws a good way at once, and that took the hand as long as it took
      const clock = this.clock!;
      const took = clock.late ? Math.max(dt, this.moved / 1000) : dt;
      this.v.len = mix(this.v.len, (p.len - was.len) / took, clock.weight(0.45, this.moved));
      if (g.kind === "tip") this.v.phi = mix(this.v.phi, (p.phi - was.phi) / took, clock.weight(0.3, this.moved));
    }
    this.moved = 0;
    return busy;
  }

  /** Let go: gum, the curl in the paper, and its weight. */
  private fall(dt: number) {
    const p = this.pose;
    const u = p.len / this.full;
    const before = this.v.len;
    let busy: boolean;
    if (this.open) {
      busy = this.spring("len", this.full - (this.near ? 5 : 0), 25, 9, dt, 0.12);
      // it starts from the corner and squares up as the whole width comes away
      const m = Math.min(this.w, this.h);
      busy = this.spring("phi", mix(Math.PI / 4, this.goal, smooth(0.2 * m, Math.min(1.15 * m, 0.72 * this.full), p.len)), 90, 18, dt, 0.002) || busy;
      busy = this.spring("flap", 1 - smooth(0.36, 0.9, u), 70, 16, dt, 0.003) || busy;
    } else if (this.astray) {
      // one corner lies down, quickly, and the other comes up
      this.spring("len", 0, 300, 32, dt, 0.5);
      if (p.len < 1) this.turnTo(...this.want);
      busy = true;
    } else {
      const handed = p.flap > 0.5;
      busy = this.spring("len", this.lift, handed ? 40 : 19, handed ? 11.6 : 8, dt, 0.08);
      busy = this.spring("phi", mix(Math.PI / 4, handed ? p.phi : this.goal, smooth(0.12, 0.6, u)), 80, 17, dt, 0.002) || busy;
      if (!handed && u < 0.2) p.flap = Math.min(1, p.flap + dt * 2);
      p.len = Math.max(p.len, 0);
    }
    // the roll loosens as it slows, and is the last thing to be still
    this.v.ease += clamp((before - this.v.len) * 0.011, -6, 6);
    return this.spring("ease", 0, 74, 7.6, dt, 0.03) || busy;
  }

  private spring(key: keyof Speed, to: number, k: number, c: number, dt: number, eps: number) {
    const p = this.pose;
    const n = Math.ceil(dt / 0.004);
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v[key] += ((to - p[key]) * k - this.v[key] * c) * h;
      p[key] += this.v[key] * h;
    }
    if (Math.abs(to - p[key]) < eps && Math.abs(this.v[key]) < eps * 12) {
      p[key] = to;
      this.v[key] = 0;
      return false;
    }
    return true;
  }

  /* -- drawing -- */

  /** Counts the printings, so that one overtaken by the next is given up. */
  private printing = 0;
  /** Measure, read the inks and print the plates again, a little at a time. False if it was overtaken. */
  async prepare(words: { maker: string; hint: string }) {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (!w || !h) return false;
    const turn = ++this.printing;
    const css = getComputedStyle(this.canvas);
    const v = (n: string) => css.getPropertyValue(n).trim();
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const ink = rgb(probe, v("--peel-ink"));
    const stock = rgb(probe, v("--peel-stock"));
    const inks = {
      stock: v("--peel-stock"),
      ink: v("--peel-ink"),
      gum: v("--peel-gum"),
      edge: v("--peel-edge"),
      shade: v("--peel-shade"),
      depth: parseFloat(v("--peel-depth")) || 0.5,
      trace: parseFloat(v("--peel-trace")) || 0,
      pale: ink[1] > stock[1],
      rgb: { ink, edge: rgb(probe, v("--peel-edge")), shade: rgb(probe, v("--peel-shade")) },
    };
    const art = await unhurried(print(w, h, this.scale, inks, { ...words, sans: v("--peel-sans"), serif: v("--peel-serif") }), () => turn === this.printing);
    if (!art) return false;
    const first = !this.w;
    this.w = w;
    this.h = h;
    this.inks = inks;
    this.art = art;
    this.free();
    if (!this.raf) {
      if (first || !this.grip) this.settle();
    }
    return true;
  }

  private get scale() {
    return clamp(window.devicePixelRatio || 1, 2, 3);
  }

  draw(still: boolean) {
    this.root.toggleAttribute("data-moving", !still);
    if (!this.art || !this.inks || !this.w) return;
    const machine = getPress();
    if (!machine) return this.drawFlat();
    if (!this.plates || this.platesOn !== machine) {
      this.plates = { front: machine.plate(this.art.front), back: machine.plate(this.art.back) };
      this.platesOn = machine;
    }
    const { w, h, pose: p, curve } = this;
    bend(curve, p.len, p.flap, Math.max(-3, p.ease), this.stock);
    const n: Pt = [p.sx * Math.cos(p.phi), p.sy * Math.sin(p.phi)];
    const far = this.reach(p.phi) / 2;
    const line = far - p.len;
    const wide = Math.hypot(w, h) / 2 + 3;

    // room around the seal for whatever is in the air, in steps so the canvas isn't resized every frame
    const over = [0, 0, 0, 0];
    for (const [mx, my] of [
      [w / 2, h / 2],
      [-w / 2, h / 2],
      [w / 2, -h / 2],
      [-w / 2, -h / 2],
    ]) {
      const a = mx * n[0] + my * n[1] - line;
      if (a <= 0) continue;
      const i = clamp(a / p.len, 0, 1) * STEPS;
      const j = Math.min(STEPS - 1, i | 0);
      const s = line + mix(curve.x[j], curve.x[j + 1], i - j) - (a + line);
      const X = mx + n[0] * s;
      const Y = my + n[1] * s - LEAN * mix(curve.z[j], curve.z[j + 1], i - j);
      over[0] = Math.max(over[0], -w / 2 - X);
      over[1] = Math.max(over[1], -h / 2 - Y);
      over[2] = Math.max(over[2], X - w / 2);
      over[3] = Math.max(over[3], Y - h / 2);
    }
    const pad = over.map((o) => 44 + Math.ceil(o / 48) * 48);
    // never wider than the page, or a seal near the edge would make it scroll sideways
    const right = document.documentElement.clientWidth - this.root.getBoundingClientRect().right;
    pad[2] = clamp(Math.floor(right), 0, pad[2]);

    const v = this.verts;
    let o = 0;
    const put = (s: number, x: number, z: number, t: number) => {
      for (const u of [-wide, wide]) {
        v[o++] = n[0] * x - n[1] * u;
        v[o++] = n[1] * x + n[0] * u;
        v[o++] = z;
        v[o++] = n[0] * s - n[1] * u;
        v[o++] = n[1] * s + n[0] * u;
        v[o++] = t;
      }
    };
    put(-far - 2, -far - 2, 0, 0);
    for (let i = 0; i <= STEPS; i++) put(line + (i / STEPS) * p.len, line + curve.x[i], curve.z[i], curve.t[i]);
    put(line + p.len + 2, line + curve.x[STEPS] + 2 * Math.cos(curve.t[STEPS]), curve.z[STEPS] + 2 * Math.sin(curve.t[STEPS]), curve.t[STEPS]);

    const box: Frame["box"] = [-w / 2 - pad[0], -h / 2 - pad[1], w + pad[0] + pad[2], h + pad[1] + pad[3]];
    const scale = !still && this.slow > 30 ? Math.max(1, this.scale * 0.6) : this.scale;
    machine.pull(this.canvas, { verts: v, count: o / 6, n, box, size: [w, h], teeth: h / Math.max(5, Math.round(h / 5.6)) }, this.plates, this.inks, scale);
    const s = this.canvas.style;
    s.left = `${-pad[0]}px`;
    s.top = `${-pad[1]}px`;
    s.width = `${box[2]}px`;
    s.height = `${box[3]}px`;
    if (still && !this.visible) attend(this, false);
  }

  /** On the screen or off it. The press is set up again as the seal comes near, not when a hand is already on it. */
  see(here: boolean) {
    this.visible = here;
    attend(this, here);
    if (here && this.platesOn && this.platesOn !== getPress() && !this.raf) this.draw(true);
  }

  /** Without WebGL: the print, lying flat, or nothing. */
  private drawFlat() {
    const { canvas, art, w, h } = this;
    canvas.width = art!.front.width;
    canvas.height = art!.front.height;
    Object.assign(canvas.style, { left: "0px", top: "0px", width: `${w}px`, height: `${h}px` });
    if (!this.open) canvas.getContext("2d")!.drawImage(art!.front, 0, 0);
  }

  private free() {
    if (this.plates) for (const t of Object.values(this.plates)) this.platesOn?.gl.deleteTexture(t);
    this.plates = this.platesOn = null;
  }

  dispose() {
    this.printing++;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.free();
    attend(this, false);
  }
}

/* -------------------------------------------------------------- component */

type Fetched = { state: "waiting" | "ready" | "failed"; node?: React.ReactNode };

/**
 * A gummed, printed seal over something private. Drag any corner to peel it,
 * press it (or Enter) to have it done for you; roll it back down to reseal.
 * The content joins the document only when the seal gives way.
 */
export function Peel({
  label,
  children,
  load,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  resealAfter,
  maker = "",
  hint = "Lift here",
  disabled,
  className,
  contentClassName,
  ...props
}: PeelProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const seal = useRef<Seal | null>(null);
  const dragged = useRef(false);

  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const [was, setWas] = useState(open);
  /** Closed, with the paper still on its way down over the content. */
  const [covering, setCovering] = useState(false);
  const [fetched, setFetched] = useState<Fetched>({ state: "waiting" });
  const [attempt, setAttempt] = useState(0);
  const [said, setSaid] = useState("");
  const [hinge, setHinge] = useState<"left" | "right" | "top" | "bottom">("left");
  if (was !== open) {
    setWas(open);
    setCovering(!open);
    if (open) setFetched({ state: "waiting" });
  }

  const latest = useRef({ open, load, onOpenChange, label });
  latest.current = { open, load, onOpenChange, label };

  const request = useCallback((next: boolean, reason: PeelReason) => {
    if (next !== latest.current.open) {
      setInner(next);
      latest.current.onOpenChange?.(next, reason);
    }
    // a parent that says no gets its seal back
    window.setTimeout(() => {
      const s = seal.current;
      if (s && !s.held && s.open !== latest.current.open) s.go(latest.current.open);
    });
  }, []);

  // the paper itself
  useLayoutEffect(() => {
    const el = root.current!;
    const s = new Seal(el, canvas.current!, {
      onGive: () => request(true, "drag"),
      onRest: (isOpen) => !isOpen && setCovering(false),
    });
    seal.current = s;
    s.open = latest.current.open;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => {
      s.reduced = still.matches;
    };
    motion();
    still.addEventListener("change", motion);
    const seen = new IntersectionObserver(([e]) => s.see(e.isIntersecting), { rootMargin: `${AHEAD}px 0px` });
    seen.observe(el);
    return () => {
      still.removeEventListener("change", motion);
      seen.disconnect();
      s.dispose();
      seal.current = null;
    };
  }, [request]);

  // print it: on mount, when the words, size, fonts or theme change
  useLayoutEffect(() => {
    const s = seal.current!;
    const face = canvas.current!;
    let gone = false;
    let due = false;
    const again = () => {
      if (gone) return;
      // far off the screen there is nothing to print for: it waits until it comes within a scroll of the window
      due = !close(root.current!);
      if (due) return;
      void s.prepare({ maker, hint }).then((done) => {
        if (!done || gone) return;
        const p = s.pose;
        setHinge(s.strip ? (p.sx > 0 ? "left" : "right") : p.sy > 0 ? "top" : "bottom");
        root.current!.dataset.ready = "";
        root.current!.toggleAttribute("data-flat", s.flat);
      });
    };
    again();
    const css = getComputedStyle(face);
    const faces = [`italic 500 16px ${css.getPropertyValue("--peel-serif")}`, `600 11px ${css.getPropertyValue("--peel-sans")}`];
    if (!faces.every((f) => document.fonts.check(f))) Promise.all(faces.map((f) => document.fonts.load(f))).then(again, () => {});
    // its size, and the room to its right: a narrower window can take that away and leave the seal as it was
    const measure = () => {
      const el = root.current;
      return el ? `${el.clientWidth}x${el.clientHeight}+${Math.min(140, Math.floor(document.documentElement.clientWidth - el.getBoundingClientRect().right))}` : "";
    };
    let size = measure();
    const ro = new ResizeObserver(() => {
      const now = measure();
      if (now !== size) again();
      size = now;
    });
    ro.observe(root.current!);
    ro.observe(document.documentElement);
    const coming = new IntersectionObserver(([e]) => e.isIntersecting && due && again(), { rootMargin: `${AHEAD}px 0px` });
    coming.observe(root.current!);
    // the canvas's own colour is the ink; a 1 ms transition on it tells us when any theme above changes it
    const reink = (e: TransitionEvent) => e.propertyName === "color" && again();
    face.addEventListener("transitionend", reink);
    return () => {
      gone = true;
      ro.disconnect();
      coming.disconnect();
      face.removeEventListener("transitionend", reink);
    };
  }, [maker, hint]);

  useEffect(() => {
    seal.current?.go(open);
  }, [open]);

  // fetch once the gum has given
  const loads = !!load;
  useEffect(() => {
    if (!open) return;
    if (!loads) {
      setSaid(`Opened: ${latest.current.label}`);
      return;
    }
    const stop = new AbortController();
    setFetched({ state: "waiting" });
    setSaid(`Fetching: ${latest.current.label}`);
    latest.current.load!(stop.signal).then(
      (node) => {
        if (stop.signal.aborted) return;
        setFetched({ state: "ready", node });
        setSaid(`Opened: ${latest.current.label}`);
      },
      () => {
        if (stop.signal.aborted) return;
        setFetched({ state: "failed" });
        setSaid(`Couldn't fetch ${latest.current.label}.`);
      },
    );
    return () => stop.abort();
  }, [open, loads, attempt]);

  useEffect(() => {
    if (!covering) return;
    setSaid(`Sealed: ${latest.current.label}`);
  }, [covering]);

  // close by itself, but never on someone reading, copying or typing in it
  const ready = !loads || fetched.state === "ready";
  useEffect(() => {
    if (!open || !resealAfter || !ready) return;
    let timer = 0;
    const due = () => {
      const el = body.current;
      const pick = document.getSelection();
      const busy =
        !document.hidden &&
        (seal.current?.held ||
          root.current?.matches(":hover") ||
          el?.contains(document.activeElement) ||
          (pick && !pick.isCollapsed && el?.contains(pick.anchorNode)));
      if (busy) timer = window.setTimeout(due, 1500);
      else request(false, "timer");
    };
    timer = window.setTimeout(due, resealAfter);
    const warn = window.setTimeout(() => !seal.current?.held && !seal.current?.reduced && seal.current?.stir(), Math.max(0, resealAfter - 1400));
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(warn);
    };
  }, [open, resealAfter, ready, request]);

  const at = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] as const;
  };
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);

  const letGo = (e: React.PointerEvent, cancelled: boolean) => {
    if (pointer.current?.id !== e.pointerId) return;
    pointer.current = null;
    const s = seal.current!;
    root.current!.removeAttribute("data-held");
    const next = s.drop(cancelled ? null : e);
    if (dragged.current && next !== latest.current.open) request(next, "drag");
    const p = s.pose;
    setHinge(s.strip ? (p.sx > 0 ? "left" : "right") : p.sy > 0 ? "top" : "bottom");
  };

  /** The same hand works the seal and, in flight, the paper. */
  const hand: React.DOMAttributes<HTMLElement> = {
    onClick: () => {
      if (dragged.current) {
        dragged.current = false;
        return;
      }
      request(!latest.current.open, "press");
    },
    onPointerDown: (e) => {
      if (disabled || pointer.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      dragged.current = false;
      e.currentTarget.setPointerCapture(e.pointerId);
      root.current!.dataset.held = "";
      seal.current!.grab(...at(e), e);
    },
    onPointerMove: (e) => {
      const p = pointer.current;
      if (!p) {
        if (e.pointerType === "mouse" && !disabled) {
          const [x, y] = at(e);
          seal.current!.approach({ x, y });
        }
        return;
      }
      if (p.id !== e.pointerId) return;
      if (!dragged.current && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 4) dragged.current = true;
      if (dragged.current) seal.current!.drag(...at(e), e);
    },
    onPointerUp: (e) => letGo(e, false),
    onPointerCancel: (e) => {
      letGo(e, true);
      dragged.current = false;
    },
    onLostPointerCapture: (e) => letGo(e, true),
    onPointerLeave: () => seal.current!.approach(null),
  };

  const present = open || covering;
  const node = loads ? fetched.node : children;
  const shown = present && (ready || fetched.state === "failed");

  return (
    <div
      {...props}
      ref={root}
      data-slot="moon-peel"
      data-open={open ? "" : undefined}
      data-hinge={hinge}
      data-disabled={disabled ? "" : undefined}
      className={cn("moon-peel", className)}
    >
      <button
        type="button"
        data-slot="moon-peel-seal"
        className="moon-peel-seal"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={`${id}-body`}
        aria-label={open ? `Seal ${label} again` : `Open the seal over ${label}`}
        {...hand}
        onKeyDown={(e) => {
          dragged.current = false;
          if (e.key === "Escape" && pointer.current) {
            e.preventDefault();
            pointer.current = null;
            dragged.current = true;
            root.current!.removeAttribute("data-held");
            seal.current!.drop(null);
          }
        }}
      >
        {/* the corners take a finger in any direction; between them a vertical swipe still scrolls the page */}
        {!open && ["tl", "tr", "bl", "br"].map((c) => <span key={c} data-corner={c} className="moon-peel-corner" />)}
      </button>

      <div aria-hidden className="moon-peel-catch" onMouseDown={(e) => e.preventDefault()} {...hand} />

      <div aria-hidden data-slot="moon-peel-tint" data-show={shown ? undefined : ""} className="moon-peel-tint" />

      <div
        ref={body}
        id={`${id}-body`}
        role="group"
        aria-label={label}
        aria-busy={open && loads && fetched.state === "waiting" ? true : undefined}
        inert={!open}
        data-slot="moon-peel-content"
        className={cn("moon-peel-content", contentClassName)}
      >
        {shown && (
          <div data-slot="moon-peel-ink" className="moon-peel-ink">
            {loads && fetched.state === "failed" ? (
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px]/[18px] text-muted-foreground">
                <span>Couldn’t fetch it.</span>
                <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </Button>
              </div>
            ) : (
              node
            )}
          </div>
        )}
      </div>

      <canvas ref={canvas} aria-hidden data-slot="moon-peel-paper" className="moon-peel-paper" />
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
