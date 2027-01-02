"use client";

import { along, chance, clamp, clear, corners, cover, edge, Engraved, fall, gapOf, level, mix, oval, profile, put, rod, shape, smooth, swell, swells, turned, type Draw, type Pen } from "./engraved";
import { cn } from "@/lib/utils";

/*
 * Ten things to stand beside an answer: a door for "yes, you can leave", eight coins for a price, a diary with a lock on
 * it for "never". Engraved, in true proportion, with the light from the left. In each there is one thing in colour, and
 * that is the answer. They stand on the same line, on a field 240 square.
 *
 * A thing that moves as it arrives is drawn in layers, and the one that moves is marked with data-moves. What it does
 * is in the stylesheet of whatever uses it.
 */

type C = CanvasRenderingContext2D;
type Pts = (readonly [number, number])[];
const FLOOR = 226;
/** The shade something throws on the floor, to the right of it: a few level lines. */
function shade(c: C, pen: Pen, from: number, to: number, y = FLOOR) {
  c.fillStyle = pen.ink;
  const gap = gapOf(pen, 2);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [from + i * 2, mix(to, from, i * 0.16)];
    level(c, Array.from({ length: 17 }, (_, k) => [mix(a, b, k / 16), y + i * gap, fall(pen, pen.dark ? 0.72 + (k / 16) * 0.28 : 0.62 * (1 - k / 16), gap) * (pen.dark && k > 14 ? 0 : 1)]).flat());
  }
}
/** Level lines inside a shape, as wide as it's dark there. */
function shaded(c: C, pen: Pen, path: Path2D, [x, y, w, h]: readonly [number, number, number, number], dark: (x: number, y: number) => number, { ink = pen.ink, gap: want = 1.9 } = {}) {
  const gap = gapOf(pen, want);
  c.save();
  c.clip(path);
  c.fillStyle = ink;
  for (let yy = Math.ceil(y / pen.px) * pen.px; yy < y + h; yy += gap) level(c, Array.from({ length: Math.ceil(w) + 1 }, (_, i) => [x + i, yy, fall(pen, dark(x + i, yy), gap)]).flat());
  c.restore();
}
/** Lines from one edge of a four-cornered piece to the other, so that it's seen which way it faces. */
function hatched(c: C, pen: Pen, [a, b, d, e]: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], n: number, dark: (u: number, v: number) => number, ink = pen.ink) {
  c.fillStyle = ink;
  const at = (u: number, v: number) => [mix(mix(a[0], b[0], u), mix(e[0], d[0], u), v), mix(mix(a[1], b[1], u), mix(e[1], d[1], u), v)] as const;
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1]) / n;
  swells(c, Array.from({ length: n }, (_, i) => Array.from({ length: 41 }, (_, j) => [...at((i + 0.5) / n, j / 40), pen.dark ? wide * (0.14 + 0.74 * clamp(1 - dark((i + 0.5) / n, j / 40))) : dark((i + 0.5) / n, j / 40) < 0.04 ? 0 : wide * (0.12 + 0.78 * clamp(dark((i + 0.5) / n, j / 40)))]).flat()));
}
const metal = (v: number) => clamp(0.62 - 0.9 * Math.exp(-(((v + 0.5) / 0.3) ** 2)) + 0.42 * smooth(-0.2, 0.6, v) - 0.3 * smooth(0.82, 1, v));

/* ------------------------------------------------------------------ the door */

const DOOR = { x: 118, y: 30, w: 82, h: 194 };
const outside: Draw = (c, pen) => {
  const { x, y, w, h } = DOOR;
  const out = corners([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const [sea, sx, r] = [y + h * 0.63, x + w * 0.6, w * 0.13];
  const sy = sea - w * 0.16;
  const gap = gapOf(pen, 1.9);
  c.save();
  c.clip(out);
  c.fillStyle = pen.live;
  for (let yy = Math.round(y / pen.px) * pen.px, i = 0; yy < y + h; yy += gap, i++) {
    const k = (yy - sea) / (y + h - sea);
    const pts: number[] = [];
    for (let xx = x; xx <= x + w; xx += 0.5) {
      const far = Math.hypot(xx - sx, yy + gap / 2 - sy);
      if (k < 0) pts.push(xx, yy, far < r + 1.6 ? 0 : fall(pen, 0.16 + 0.76 * smooth(0, 1, (far - r) / (w * 1.15)), gap));
      else {
        const near = Math.abs(xx - sx - (chance(i) - 0.5) * r * 0.5) / (r * (0.75 + k * 1.35));
        const at = chance(i * 3) * 6.3;
        pts.push(xx, yy, fall(pen, mix(0.98, 0.8, k) - (near < 1 ? clamp(Math.sin(xx * (0.8 - k * 0.42) * 0.86 + at) * 0.9 + 0.5) * (1 - near ** 3) * 1.1 : 0.2 * clamp(Math.sin(xx * 0.1 + at) * 2 - 1)), gap));
      }
    }
    level(c, pts);
  }
  c.restore();
  c.fillStyle = pen.warm;
  c.fill(oval(sx, sy, r));
  // the frame, and how thick the wall is
  const J = 6;
  c.fillStyle = pen.ink;
  for (let yy = y; yy < y + h; yy += gap) c.fillRect(x + w, yy, J - 1, pen.dark ? pen.px : gap - pen.px * 1.2);
  edge(c, out, pen.ink, 0.8 * pen.unit);
  edge(c, shape(`M${x - J} ${y + h}V${y - J}H${x + w + J}V${y + h}M${x - J} ${y - J}L${x} ${y}M${x + w + J} ${y - J}L${x + w} ${y}M${x + w + J} ${y + h}h16`), pen.ink, 0.85 * pen.unit);
  c.fillStyle = pen.live;
  for (let i = 0; i < 6; i++) c.fillRect(mix(x + 3, x - w * 0.02, i / 6), y + h + gap * (i + 0.8), w * mix(0.96, 1.2, i / 6), Math.max(pen.px * 0.5, gap * 0.5 * (1 - i / 6)));
};
const leaf: Draw = (c, pen) => {
  const { x, y, w, h } = DOOR;
  const [ox, t] = [x - w * 0.52, h * 0.082];
  const at = (u: number, v: number) => [mix(x, ox, u), mix(mix(y, y + h, v), mix(y - t, y + h + t * 0.86, v), u)] as const;
  const quad = (a: number, b: number, d: number, e: number) => corners([at(a, d), at(b, d), at(b, e), at(a, e)]);
  cover(c, pen, quad(0, 1, 0, 1));
  const panels = [[0.2, 0.83, 0.07, 0.46], [0.2, 0.83, 0.55, 0.93]] as const;
  hatched(c, pen, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], Math.round((x - ox) / gapOf(pen, 1.6)), (u, v) => {
    for (const [a, b, q, e] of panels) {
      if (u > a && u < b && v > q && v < e) return 0.1 + 0.26 * smooth(1, 0, u);
      if (u > a - 0.06 && u < b + 0.06 && v > q - 0.018 && v < e + 0.018) return u < a || v < q ? 0.95 : 0;
    }
    return 0.3 + 0.3 * smooth(1, 0, u);
  });
  edge(c, quad(0, 1, 0, 1), pen.ink, 0.9 * pen.unit);
  for (const [a, b, q, e] of panels) {
    edge(c, quad(a, b, q, e), pen.ink, 0.6 * pen.unit);
    edge(c, quad(a - 0.06, b + 0.06, q - 0.018, e + 0.018), pen.ink, 0.5 * pen.unit);
  }
  const [[x0, y0], [x1, y1]] = [at(1, 0), at(1, 1)];
  const side = corners([[x0, y0], [x0 - 3, y0 + 1.2], [x1 - 3, y1 - 1.6], [x1, y1]]);
  cover(c, pen, side);
  edge(c, side, pen.ink, 0.8 * pen.unit);
  const [kx, ky] = at(0.91, 0.52);
  cover(c, pen, oval(kx, ky, 3, 3.5));
  edge(c, oval(kx, ky, 3, 3.5), pen.ink, 0.9 * pen.unit);
  c.fillStyle = pen.ink;
  c.fill(oval(kx + 0.7, ky + 0.8, 1.6, 1.9));
};

/* ------------------------------------------------------------------ eight coins */

const COIN = { r: 50, tip: 0.24, thick: 12 };
/** One lying down, its edge milled. */
function coin(c: C, pen: Pen, x: number, y: number, face: boolean) {
  const { r, tip, thick } = COIN;
  const arc = (rr: number, yy: number, n = 40) => Array.from({ length: n + 1 }, (_, i) => [x + rr * Math.cos(Math.PI * (1 - i / n)), yy + tip * rr * Math.sin(Math.PI * (1 - i / n))] as const);
  const body = corners([[x - r, y], ...arc(r, y + thick), [x + r, y]]);
  clear(c, body);
  clear(c, oval(x, y, r, r * tip));
  c.fillStyle = pen.ink;
  const n = 74;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 - (i + 0.5) / n);
    const [v, px, py] = [Math.cos(a), x + r * Math.cos(a), y + r * tip * Math.sin(a)];
    const wide = ((Math.PI * r) / n) * Math.sin(a);
    swell(c, [px, py + 1.6, wide, px, py + thick - 1.4, wide].map((q, k) => (k % 3 === 2 ? Math.max(pen.px * 0.4, q * (pen.dark ? 0.14 + 0.7 * (1 - metal(v)) : 0.1 + 0.8 * metal(v))) : q)));
  }
  edge(c, corners(arc(r, y + thick)), pen.ink, 0.001);
  const line = new Path2D();
  arc(r, y + thick).forEach(([a, b], i) => (i ? line.lineTo(a, b) : line.moveTo(a, b)));
  line.moveTo(x - r, y);
  line.lineTo(x - r, y + thick);
  line.moveTo(x + r, y);
  line.lineTo(x + r, y + thick);
  edge(c, line, pen.ink, 0.8 * pen.unit);
  edge(c, oval(x, y, r, r * tip), pen.ink, 0.8 * pen.unit);
  if (!face) return;
  shaded(c, pen, oval(x, y, r * 0.8, r * 0.8 * tip), [x - r, y - r * tip, r * 2, r * 2 * tip], (xx) => 0.1 + 0.5 * smooth(-0.2, 1, (xx - x) / r));
  edge(c, oval(x, y, r * 0.8, r * 0.8 * tip), pen.ink, 0.7 * pen.unit);
}
const stack: Draw = (c, pen) => {
  shade(c, pen, 130, 232);
  [0, 2.5, -1.5, 1, -2, 2, 0].forEach((off, i) => coin(c, pen, 84 + off, FLOOR - 12 - COIN.thick - i * COIN.thick, i === 6));
};
/** And one that leans on them, to be read. */
const leans: Draw = (c, pen) => {
  const [x, y, r] = [178, 186, 42];
  // as thick as the others
  const back = oval(x + 5, y + 0.6, r - 0.6);
  cover(c, pen, back);
  edge(c, back, pen.ink, 0.8 * pen.unit);
  shaded(c, pen, back, [x, y - r, r + 8, r * 2], () => 0.9);
  cover(c, pen, oval(x, y, r));
  shaded(c, pen, oval(x, y, r * 0.84), [x - r, y - r, r * 2, r * 2], (xx, yy) => 0.14 + 0.46 * smooth(-0.5, 1, ((xx - x) * 0.7 + (yy - y) * 0.7) / r));
  edge(c, oval(x, y, r), pen.ink, 0.9 * pen.unit);
  edge(c, oval(x, y, r * 0.84), pen.ink, 0.8 * pen.unit);
  // a pound, struck in the middle of it
  const pound = shape("M164 207H194M170 207C177 201 176.500 193 174.500 186C170.500 173 176 163.500 185 163.500C190.500 163.500 194 167 195.500 172M166 187H188");
  c.save();
  c.lineCap = "round";
  edge(c, pound, pen.paper, 10.5);
  edge(c, pound, pen.live, 5.6);
  c.restore();
};

/* ------------------------------------------------------------------ a diary, and the lock on it */

const diary: Draw = (c, pen) => {
  shade(c, pen, 184, 236);
  const [x, y, w, h] = [50, 46, 128, 180];
  // its pages are seen at the foot and the side
  const pages = corners([[x + 6, y + 6], [x + w + 9, y + 6], [x + w + 9, y + h - 1], [x + 6, y + h - 1]]);
  clear(c, pages);
  edge(c, pages, pen.ink, 0.8 * pen.unit);
  c.fillStyle = pen.ink;
  for (let i = 0; i < 4; i++) c.fillRect(x + w + 1.4 + i * 2, y + 8, pen.px * (pen.px < 0.6 ? 1 : 0.7), h - 12);
  const front = shape(`M${x + 5} ${y}H${x + w - 4}Q${x + w} ${y} ${x + w} ${y + 4}V${y + h - 9}Q${x + w} ${y + h - 5} ${x + w - 4} ${y + h - 5}H${x + 5}Q${x} ${y + h - 5} ${x} ${y + h - 10}V${y + 5}Q${x} ${y} ${x + 5} ${y}Z`);
  clear(c, front);
  const plate = corners([[x + 36, y + 30], [x + 104, y + 30], [x + 104, y + 62], [x + 36, y + 62]]);
  const inPlate = (xx: number, yy: number) => xx > x + 33 && xx < x + 107 && yy > y + 27 && yy < y + 65;
  shaded(c, pen, front, [x, y, w, h], (xx, yy) => (inPlate(xx, yy) ? (pen.dark ? 1 : 0) : xx < x + 17 ? (xx > x + 14.4 ? 0.98 : 0.5 + 0.3 * Math.abs((xx - x) / 7 - 1)) : 0.66 + 0.22 * smooth(x, x + w, xx) - 0.3 * Math.exp(-(((xx - x - 44 + (yy - y) * 0.24) / 16) ** 2))));
  edge(c, front, pen.ink, 0.9 * pen.unit);
  clear(c, plate);
  edge(c, plate, pen.ink, 0.8 * pen.unit);
  c.fillStyle = pen.ink;
  for (const [yy, l] of [[42, 46], [50, 28]] as const) c.fillRect(x + 47, y + yy, l, 1.5 * pen.unit);
  // the strap
  const strap = corners([[x + 74, y + 92], [x + w + 9.500, y + 92], [x + w + 9.500, y + 114], [x + 74, y + 114]]);
  clear(c, strap);
  shaded(c, pen, strap, [x + 74, y + 92, w, 22], (_, yy) => 0.12 + 0.3 * smooth(y + 92, y + 114, yy));
  edge(c, strap, pen.ink, 0.8 * pen.unit);
};
const LOCK = { x: 142, y: 136, w: 48, h: 40 };
const shackle: Draw = (c, pen) => {
  const { x, y, w } = LOCK;
  const r = w / 2 - 8;
  rod(c, pen, [[x + 8, y + 8], [x + 8, y - 12], ...Array.from({ length: 15 }, (_, i) => [x + w / 2 - r * Math.cos((Math.PI * i) / 14), y - 12 - r * Math.sin((Math.PI * i) / 14)] as const), [x + w - 8, y - 12], [x + w - 8, y + 8]], 6.4);
};
const lock: Draw = (c, pen) => {
  const { x, y, w, h } = LOCK;
  const body = shape(`M${x + 6} ${y}H${x + w - 6}Q${x + w} ${y} ${x + w} ${y + 6}V${y + h - 9}Q${x + w} ${y + h} ${x + w - 9} ${y + h}H${x + 9}Q${x} ${y + h} ${x} ${y + h - 9}V${y + 6}Q${x} ${y} ${x + 6} ${y}Z`);
  cover(c, pen, body);
  shaded(c, pen, body, [x, y, w, h], (xx, yy) => metal((2 * (xx - x)) / w - 1) * 0.9 + 0.1 * smooth(y, y + h, yy), { ink: pen.live });
  edge(c, body, pen.live, pen.unit);
  const hole = shape(`M${x + w / 2 - 2} ${y + 21}L${x + w / 2 - 4} ${y + 31}H${x + w / 2 + 4}L${x + w / 2 + 2} ${y + 21}Z`);
  cover(c, pen, oval(x + w / 2, y + 17, 8.500));
  cover(c, pen, shape(`M${x + w / 2 - 6} ${y + 17}V${y + 34}H${x + w / 2 + 6}V${y + 17}Z`));
  c.fillStyle = pen.live;
  c.fill(oval(x + w / 2, y + 17, 5));
  c.fill(hole);
};

/* ------------------------------------------------------------------ a kettle, coming to the boil */

const kettle: Draw = (c, pen) => {
  shade(c, pen, 168, 236);
  const x = 104;
  // the spout, under the body
  const spout: Pts = [[150, 176], [172, 164], [184, 142], [194, 116], [208, 104]];
  const wide = [34, 25, 18, 13.500, 12];
  const side = (q: number) => spout.map(([a, b], i) => {
    const [p, n] = [spout[Math.max(0, i - 1)]!, spout[Math.min(4, i + 1)]!];
    const l = Math.hypot(n[0] - p[0], n[1] - p[1]);
    return [a - ((n[1] - p[1]) / l) * (wide[i]! / 2) * q, b + ((n[0] - p[0]) / l) * (wide[i]! / 2) * q] as const;
  });
  const soft = (pts: Pts) => pts.slice(1, -1).map(([a, b], i) => { const [n, m] = pts[i + 2]!; return i === pts.length - 3 ? `Q${a} ${b} ${n} ${m}` : `Q${a} ${b} ${(a + n) / 2} ${(b + m) / 2}`; }).join("");
  const [up, low] = [side(-1), side(1)];
  const pipe = shape(`M${up[0]![0]} ${up[0]![1]}${soft(up)}L${low[4]![0]} ${low[4]![1]}${soft([...low].reverse())}Z`);
  clear(c, pipe);
  shaded(c, pen, pipe, [146, 92, 76, 104], (xx, yy) => clamp(0.1 + ((xx - 146) * 0.62 + (yy - 176) * 0.9 + 12) / 30));
  edge(c, pipe, pen.ink, 0.85 * pen.unit);
  // the handle
  rod(c, pen, [[59, 121], ...Array.from({ length: 19 }, (_, i) => [x - 44 * Math.cos((Math.PI * i) / 18), 82 - 44 * Math.sin((Math.PI * i) / 18)] as const), [149, 121]], 5);
  rod(c, pen, Array.from({ length: 11 }, (_, i) => [x - 44 * Math.cos(Math.PI * (0.27 + 0.046 * i)), 82 - 44 * Math.sin(Math.PI * (0.27 + 0.046 * i))] as const), 10.500, { dark: 0.6 });
  put(c, x, 110, 0, () => turned(c, pen, 108, profile([[0, 36], [0.04, 44], [0.16, 56], [0.34, 64], [0.6, 68], [0.86, 69], [0.94, 68], [0.94, 65], [1, 65]]), { tip: 0.13, gap: 1.9 }));
  put(c, x, 97, 0, () => turned(c, pen, 13, profile([[0, 6], [0.2, 20], [0.6, 32], [0.85, 37], [0.85, 38.500], [1, 38.500]]), { tip: 0.13, gap: 1.9 }));
  put(c, x, 84, 0, () => turned(c, pen, 14, profile([[0, 3], [0.1, 6.500], [0.34, 8], [0.6, 6.500], [0.8, 4], [1, 5]]), { made: "black", tip: 0.13 }));
};
const steam: Draw = (c, pen) => {
  c.fillStyle = pen.live;
  for (const [x, y, tall, wide] of [[213, 88, 62, 2.6], [222, 94, 46, 2], [204, 86, 38, 1.6]] as const)
    swell(c, Array.from({ length: 41 }, (_, i) => [x + Math.sin((i / 40) * 7.4 + x) * mix(1.5, 6, i / 40), y - (i / 40) * tall, wide * pen.unit * Math.sin(Math.PI * (i / 40)) ** 0.7]).flat());
};

/* ------------------------------------------------------------------ a glass, half full */

const GLASS = { x: 112, top: 62, foot: 220, a: 50, b: 38 };
const inGlass = (y: number) => mix(GLASS.a, GLASS.b, (y - GLASS.top) / (GLASS.foot - GLASS.top)) - 3.500;
const water: Draw = (c, pen) => {
  const { x } = GLASS;
  const [top, foot] = [141, 211];
  const body = corners([...Array.from({ length: 25 }, (_, i) => [x - inGlass(top) * Math.cos((Math.PI * i) / 24), top + inGlass(top) * 0.14 * Math.sin((Math.PI * i) / 24)] as const), ...Array.from({ length: 25 }, (_, i) => [x + inGlass(foot) * Math.cos((Math.PI * i) / 24), foot + inGlass(foot) * 0.14 * Math.sin((Math.PI * i) / 24)] as const)]);
  shaded(c, pen, body, [x - 50, top - 2, 100, 84], (xx, yy) => { const v = (xx - x) / inGlass(yy); return clamp(0.34 + 0.46 * smooth(-0.1, 0.8, v) - 0.34 * Math.exp(-(((v + 0.6) / 0.14) ** 2)) + 0.14 * smooth(top, foot, yy) - 0.3 * Math.exp(-(((v - 0.86) / 0.07) ** 2))); }, { ink: pen.live });
  shaded(c, pen, oval(x, top, inGlass(top), inGlass(top) * 0.14), [x - 50, top - 8, 100, 16], (xx) => 0.1 + 0.3 * smooth(-0.4, 1, (xx - x) / 50), { ink: pen.live });
  edge(c, oval(x, top, inGlass(top), inGlass(top) * 0.14), pen.live, pen.unit);
};
const glass: Draw = (c, pen) => {
  const { x, top, foot, a, b } = GLASS;
  shade(c, pen, 152, 226);
  const arc = (r: number, y: number, tip: number) => Array.from({ length: 31 }, (_, i) => [x - r * Math.cos((Math.PI * i) / 30), y + r * tip * Math.sin((Math.PI * i) / 30)] as const);
  const line = (pts: Pts) => { const p = new Path2D(); pts.forEach(([u, v], i) => (i ? p.lineTo(u, v) : p.moveTo(u, v))); return p; };
  edge(c, line([[x - a, top], [x - b, foot], ...arc(b, foot, 0.14).slice(1), [x + a, top]]), pen.ink, 1.05 * pen.unit);
  edge(c, line(arc(b - 2, foot - 6, 0.14)), pen.ink, 0.7 * pen.unit);
  edge(c, oval(x, top, a, a * 0.14), pen.ink, pen.unit);
  edge(c, oval(x, top, a - 2.6, (a - 2.6) * 0.14), pen.ink, 0.6 * pen.unit);
  c.fillStyle = pen.ink;
  // what shines in it
  for (const [v, from, to, wide] of [[-0.8, 12, 120, 1.5], [-0.68, 16, 60, 0.8], [0.84, 14, 130, 1.2], [0.74, 20, 74, 0.7]] as const) swell(c, Array.from({ length: 21 }, (_, i) => { const y = top + mix(from, to, i / 20); return [x + v * (inGlass(y) + 3.500), y, wide * pen.unit * Math.sin((Math.PI * i) / 20) ** 0.5]; }).flat());
};

/* ------------------------------------------------------------------ something small, in a pot */

const pot: Draw = (c, pen) => {
  shade(c, pen, 160, 228);
  put(c, 116, 138, 0, () => {
    turned(c, pen, 80, profile([[0, 42], [0.2, 42], [1, 31]]), { made: "wood", tip: 0.16, gap: 1.9 });
    turned(c, pen, 20, () => 48, { made: "wood", tip: 0.16, gap: 1.9 });
    // the earth in it
    clear(c, oval(0, 1, 44, 7));
    c.fillStyle = pen.ink;
    for (let i = 0; i < 190; i++) { const [a, r] = [chance(i * 3) * 6.3, Math.sqrt(chance(i * 7))]; c.fill(oval(Math.cos(a) * r * 42, 1.4 + Math.sin(a) * r * 6, (0.5 + chance(i) * 0.7) * pen.unit)); }
    edge(c, oval(0, 1, 44, 7), pen.ink, 0.8 * pen.unit);
  });
};
const plant: Draw = (c, pen) => {
  rod(c, pen, [[116, 140], [115, 124], [115.500, 108], [118, 92]], 3, { ink: pen.live });
  /** A leaf, from its stalk to its point, with its veins. */
  const blade = (turn: number, k: number) =>
    put(c, 118, 93, turn, () => {
      c.scale(k, k);
      const out = shape("M0 0C14 -22 42 -26 62 -8C46 10 16 14 0 0Z");
      cover(c, pen, out);
      c.save();
      c.clip(out);
      c.fillStyle = pen.live;
      for (let i = 0; i < 24; i++) for (const q of [-1, 1]) { const x = 1 + i * 2.8; swell(c, Array.from({ length: 9 }, (_, j) => [x + j * 1.7, -1 - j * 0.35 + q * j * 2.3, (q > 0 ? 1.35 : 0.5) * pen.unit * (1 - j * 0.06)]).flat()); }
      c.restore();
      edge(c, out, pen.live, pen.unit);
      edge(c, shape("M0 0C20 -2 42 -5 62 -8"), pen.live, 0.9 * pen.unit);
    });
  blade(-0.5, 0.92);
  c.save();
  c.translate(236, 0);
  c.scale(-1, 1);
  blade(-0.28, 0.76);
  c.restore();
};

/* ------------------------------------------------------------------ everything you own, in a suitcase */

const suitcase: Draw = (c, pen) => {
  const [x, y, w, h] = [22, 86, 186, 140];
  shade(c, pen, x + w - 2, 238);
  // the handle
  rod(c, pen, along(`M90 ${y + 2}V${y - 7}Q90 ${y - 17} 100 ${y - 17}H130Q140 ${y - 17} 140 ${y - 7}V${y + 2}`, 60), 6);
  // and what would not quite go in
  const sheet = corners([[40, y + 3], [49, y - 21], [86, y - 9], [81, y + 3]]);
  clear(c, sheet);
  edge(c, sheet, pen.live, pen.unit);
  c.fillStyle = pen.live;
  for (const i of [0, 1, 2, 3]) swell(c, [52.500 - i * 1.5, y - 14.500 + i * 4.4, 1.5 * pen.unit, (i % 2 ? 72 : 79) - i, y - (i % 2 ? 8.2 : 6) + i * 4.4, 1.5 * pen.unit]);
  const body = shape(`M${x + 9} ${y}H${x + w - 9}Q${x + w} ${y} ${x + w} ${y + 9}V${y + h - 9}Q${x + w} ${y + h} ${x + w - 9} ${y + h}H${x + 9}Q${x} ${y + h} ${x} ${y + h - 9}V${y + 9}Q${x} ${y} ${x + 9} ${y}Z`);
  clear(c, body);
  const straps = [x + 38, x + w - 54];
  shaded(c, pen, body, [x, y, w, h], (xx, yy) => {
    if (Math.abs(yy - y - 33) < 1.2) return 1;
    if (straps.some((s) => xx > s && xx < s + 16)) return 0.9;
    const [u, v] = [(xx - x) / w, (yy - y) / h];
    return clamp(0.16 + 0.34 * smooth(0.3, 1, u) + 0.3 * smooth(0.55, 1, v) - 0.14 * smooth(0.1, 0, v) + (v > 0.24 && v < 0.28 ? 0.2 : 0));
  });
  for (const s of straps) edge(c, corners([[s, y], [s + 16, y], [s + 16, y + h], [s, y + h]]), pen.ink, 0.8 * pen.unit);
  edge(c, body, pen.ink, pen.unit);
  for (const s of straps) {
    const buckle = shape(`M${s - 4} ${y + 42}H${s + 20}V${y + 62}H${s - 4}Z`);
    clear(c, buckle);
    edge(c, buckle, pen.ink, 1.5 * pen.unit);
    edge(c, shape(`M${s + 1} ${y + 47}H${s + 15}V${y + 57}H${s + 1}ZM${s + 8} ${y + 42}V${y + 56}`), pen.ink, pen.unit);
  }
  // the corners, where it gets knocked
  for (const [px, py, qx, qy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) {
    const cap = shape(`M${px + qx * 0.4} ${py + qy * 22}V${py + qy * 9}Q${px + qx * 0.4} ${py + qy * 0.4} ${px + qx * 9} ${py + qy * 0.4}H${px + qx * 22}Q${px + qx * 20} ${py + qy * 20} ${px + qx * 0.4} ${py + qy * 22}Z`);
    clear(c, cap);
    shaded(c, pen, cap, [Math.min(px, px + qx * 22), Math.min(py, py + qy * 22), 22, 22], (xx) => 0.14 + 0.4 * smooth(x, x + w, xx));
    edge(c, cap, pen.ink, 0.8 * pen.unit);
  }
};

/* ------------------------------------------------------------------ chairs, for whoever comes */

const chairs: Draw = (c, pen) => {
  [42, 112, 182].forEach((x, i) => {
    const ink = i === 2 ? pen.live : pen.ink;
    const cut = { ink };
    // its back legs go up and are its back
    for (const q of [-1, 1]) rod(c, pen, [[x + q * 19, FLOOR - 6], [x + q * 20, 150], [x + q * 21, 84]], 4, cut);
    for (const y of [92, 108, 124]) {
      const slat = shape(`M${x - 20} ${y - 4}Q${x} ${y - 9} ${x + 20} ${y - 4}V${y + 3}Q${x} ${y - 2} ${x - 20} ${y + 3}Z`);
      clear(c, slat);
      shaded(c, pen, slat, [x - 21, y - 9, 42, 13], (xx, yy) => clamp(0.1 + 0.4 * smooth(-20, 20, xx - x) + 0.3 * smooth(y - 6, y + 3, yy)), { ink });
      edge(c, slat, ink, 0.85 * pen.unit);
    }
    for (const q of [-1, 1]) rod(c, pen, [[x + q * 24, FLOOR + 2], [x + q * 23, 168]], 4.4, cut);
    rod(c, pen, [[x - 23, 200], [x + 23, 200]], 2.6, cut);
    const seat = corners([[x - 22, 154], [x + 22, 154], [x + 28, 166], [x - 28, 166]]);
    clear(c, seat);
    // rush, laid from the four sides to the middle
    c.save();
    c.clip(seat);
    c.fillStyle = ink;
    for (let k = 0; k < 7; k++) swell(c, Array.from({ length: 21 }, (_, j) => [x - 28 + (56 * j) / 20, 155 + k * 1.7, pen.unit * (0.36 + 0.5 * Math.abs(j / 10 - 1))]).flat());
    c.restore();
    edge(c, seat, ink, 0.9 * pen.unit);
    const front = corners([[x - 28, 166], [x + 28, 166], [x + 28, 171], [x - 28, 171]]);
    clear(c, front);
    shaded(c, pen, front, [x - 28, 166, 56, 5], () => 0.7, { ink });
    edge(c, front, ink, 0.85 * pen.unit);
  });
};

/* ------------------------------------------------------------------ the first of the month */

const calendar: Draw = (c, pen) => {
  const [x, y, w, h] = [46, 40, 142, 174];
  shade(c, pen, x + w - 4, 234, FLOOR - 8);
  // the sheets under it, for the days to come
  for (const i of [4, 3, 2, 1]) {
    const under = corners([[x + i * 1.8, y + i * 1.8], [x + w + i * 1.8, y + i * 1.8], [x + w + i * 1.8, y + h + i * 1.8], [x + i * 1.8, y + h + i * 1.8]]);
    clear(c, under);
    edge(c, under, pen.ink, 0.7 * pen.unit);
  }
  const front = corners([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  clear(c, front);
  const head = corners([[x, y], [x + w, y], [x + w, y + 34], [x, y + 34]]);
  shaded(c, pen, head, [x, y, w, 34], (xx) => 0.62 + 0.3 * smooth(x, x + w, xx));
  edge(c, head, pen.ink, 0.8 * pen.unit);
  edge(c, front, pen.ink, 0.95 * pen.unit);
  for (const px of [x + 34, x + w - 34]) {
    clear(c, oval(px, y + 11, 5.500));
    edge(c, oval(px, y + 11, 5.500), pen.ink, 0.9 * pen.unit);
    rod(c, pen, [[px, y + 11], [px, y - 9]], 4);
  }
  // one
  const one = shape(`M${x + 50} ${y + 76}L${x + 74} ${y + 56}H${x + 84}V${y + 138}H${x + 100}V${y + 148}H${x + 50}V${y + 138}H${x + 70}V${y + 74}L${x + 54} ${y + 86}Z`);
  shaded(c, pen, one, [x + 48, y + 54, 56, 96], (xx) => 0.66 + 0.3 * smooth(x + 50, x + 100, xx), { ink: pen.live });
  edge(c, one, pen.live, 1.1 * pen.unit);
};
const page: Draw = (c, pen) => {
  const [x, y] = [188, 214];
  // the last of the sheet before it, turning up at its corner
  const gone = corners([[x - 42, y + 1], [x + 1, y - 46], [x + 1, y + 1]]);
  cover(c, pen, gone);
  shaded(c, pen, gone, [x - 42, y - 46, 44, 48], (xx, yy) => 0.24 + 0.5 * smooth(30, 0, (xx - x + 42) * 0.7 + (yy - y + 46) * 0.7 - 30));
  edge(c, gone, pen.ink, 0.7 * pen.unit);
  const curl = shape(`M${x - 42} ${y}C${x - 26} ${y - 5} ${x - 22} ${y - 15} ${x - 24} ${y - 29}C${x - 14} ${y - 27} ${x - 5} ${y - 32} ${x} ${y - 46}C${x - 3} ${y - 20} ${x - 18} ${y - 3} ${x - 42} ${y}Z`);
  cover(c, pen, curl);
  shaded(c, pen, curl, [x - 42, y - 46, 44, 48], (xx, yy) => clamp(0.7 - ((xx - x + 42) + (yy - y + 46)) / 60));
  edge(c, curl, pen.ink, 0.9 * pen.unit);
};

/* ------------------------------------------------------------------ a pencil of your own */

const pencil: Draw = (c, pen) =>
  put(c, 84, 200, -0.72, () => {
    // six sides, and three of them are seen
    const [from, to, r] = [26, 190, 9.500];
    const faces = [[-r, -r * 0.42, 0.06], [-r * 0.42, r * 0.5, 0.4], [r * 0.5, r, 0.86]] as const;
    const body = corners([[from, -r], [to, -r], [to, r], [from, r]]);
    cover(c, pen, body);
    for (const [a, b, dark] of faces) {
      hatched(c, pen, [[from, a], [from, b], [to, b], [to, a]], Math.max(2, Math.round((b - a) / gapOf(pen, 1.7))), (_, v) => dark + 0.1 * Math.sin(v * 9));
      edge(c, corners([[from, a], [to, a], [to, b], [from, b]]), pen.ink, 0.75 * pen.unit);
    }
    // where it's sharpened
    const wood = shape(`M0 0L${from} ${-r}Q${from + 7} ${-r * 0.7} ${from} ${-r * 0.42}Q${from + 8} ${r * 0.04} ${from} ${r * 0.5}Q${from + 7} ${r * 0.75} ${from} ${r}Z`);
    cover(c, pen, wood);
    hatched(c, pen, [[3, -1], [3, 1], [from + 3, r], [from + 3, -r]], 6, (u) => 0.06 + 0.62 * u ** 1.4);
    edge(c, wood, pen.ink, 0.85 * pen.unit);
    const lead = corners([[0, 0], [9, -3.3], [10, 0], [9, 3.3]]);
    c.fillStyle = pen.ink;
    c.fill(lead);
    // and dipped at the other end
    const dip = corners([[to - 16, -r], [to, -r], [to, r], [to - 16, r]]);
    c.fill(dip);
    edge(c, shape(`M${to - 19} ${-r}V${r}`), pen.ink, pen.unit);
  });
const written: Draw = (c, pen) => {
  c.fillStyle = pen.live;
  const pts = Array.from({ length: 121 }, (_, i) => { const t = i / 120; return [14 + t * 70, 200 + Math.sin(t * 19) * 9 * (1 - t) - Math.sin(t * 7) * 5, (1.3 + 0.9 * Math.sin(t * 19 + 1)) * pen.unit] as const; });
  swell(c, pts.flat());
};

/* ------------------------------------------------------------------ all of them */

const THINGS = {
  /** An open door, and the morning outside. */
  door: [{ draw: outside }, { draw: leaf, moves: "leaf" }],
  coins: [{ draw: stack, moves: "stack" }, { draw: leans, moves: "lean" }],
  diary: [{ draw: diary }, { draw: shackle, moves: "shackle" }, { draw: lock }],
  kettle: [{ draw: kettle }, { draw: steam, moves: "steam" }],
  glass: [{ draw: water, moves: "water" }, { draw: glass }],
  sprout: [{ draw: plant, moves: "grow" }, { draw: pot }],
  suitcase: [{ draw: suitcase }],
  chairs: [{ draw: chairs, moves: "chairs" }],
  calendar: [{ draw: calendar }, { draw: page, moves: "page" }],
  pencil: [{ draw: written, moves: "line" }, { draw: pencil, moves: "pencil" }],
} satisfies Record<string, { draw: Draw; moves?: string }[]>;
export type ThingName = keyof typeof THINGS;
export const isThing = (name: unknown): name is ThingName => typeof name === "string" && name in THINGS;

const FIELD = [240, 240] as const;
/** One of them. */
export function Thing({ name, className, ...props }: Omit<React.ComponentProps<"span">, "children"> & { name: ThingName }) {
  const layers: { draw: Draw; moves?: string }[] = THINGS[name];
  return (
    <span aria-hidden className={cn("moon-thing", className)} {...props}>
      {layers.map((l, i) => (
        <Engraved key={i} view={FIELD} draw={l.draw} data-moves={l.moves} className={i ? "!absolute inset-0" : undefined} />
      ))}
    </span>
  );
}
