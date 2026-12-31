/* The hare's run, drawn for this disc: twelve moments of one bound. Set down as six poses and carried between them, made of
   limbs that are grown together into one outline, and then engraved: level lines that bend over her and swell where she is in shadow.
   Everything is in hare heights, y down, the ground at 0. */
type P = [number, number];
type Pose = { hip: P; sho: P; arch: number; head: P; nod: number; ear: number; hind: [P, P]; hock: [number, number]; fore: [P, P]; paw: [number, number]; tail: number };
const D = Math.PI / 180;
/* flat out · forefeet down · over them · gathered · hind feet down · off again */
const POSES: Pose[] = [
  { hip: [-0.42, 0.47], sho: [0.35, 0.46], arch: 0.0, head: [0.69, 0.585], nod: 4, ear: 152, hind: [[-0.99, 0.33], [-0.9, 0.24]], hock: [22, 26], fore: [[0.93, 0.285], [0.83, 0.2]], paw: [-8, -4], tail: 158 },
  { hip: [-0.4, 0.52], sho: [0.34, 0.41], arch: 0.045, head: [0.67, 0.5], nod: -4, ear: 146, hind: [[-0.8, 0.47], [-0.7, 0.4]], hock: [38, 44], fore: [[0.66, 0.02], [0.5, 0.03]], paw: [-52, -66], tail: 150 },
  { hip: [-0.29, 0.56], sho: [0.31, 0.385], arch: 0.125, head: [0.63, 0.475], nod: -8, ear: 136, hind: [[-0.33, 0.21], [-0.22, 0.17]], hock: [92, 98], fore: [[0.26, 0.015], [0.1, 0.03]], paw: [-88, -104], tail: 140 },
  { hip: [-0.2, 0.52], sho: [0.27, 0.45], arch: 0.17, head: [0.57, 0.585], nod: 2, ear: 128, hind: [[0.33, 0.1], [0.45, 0.13]], hock: [150, 154], fore: [[-0.1, 0.17], [0.0, 0.22]], paw: [-150, -146], tail: 138 },
  { hip: [-0.25, 0.42], sho: [0.29, 0.52], arch: 0.11, head: [0.59, 0.68], nod: 10, ear: 126, hind: [[0.16, 0.015], [0.28, 0.025]], hock: [158, 156], fore: [[0.29, 0.27], [0.39, 0.3]], paw: [-118, -100], tail: 148 },
  { hip: [-0.34, 0.42], sho: [0.33, 0.52], arch: 0.03, head: [0.655, 0.665], nod: 9, ear: 140, hind: [[-0.44, 0.02], [-0.32, 0.02]], hock: [66, 74], fore: [[0.71, 0.36], [0.63, 0.27]], paw: [-42, -46], tail: 160 },
];
const N6 = POSES.length;
/** Carried smoothly round the six. */
function between(t: number): Pose {
  const f = (((t % 1) + 1) % 1) * N6, i = Math.floor(f), u = f - i, at = (k: number) => POSES[(((i + k) % N6) + N6) % N6];
  const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
  const walk = (get: (p: Pose) => number) => c(get(at(-1)), get(at(0)), get(at(1)), get(at(2)));
  const two = (get: (p: Pose) => P): P => [walk((p) => get(p)[0]), walk((p) => get(p)[1])];
  // angles go the short way round
  const turn = (get: (p: Pose) => number) => { const b = get(at(0)); const near = (v: number) => b + ((((v - b + 180) % 360) + 360) % 360) - 180; return c(near(get(at(-1))), b, near(get(at(1))), near(get(at(2)))); };
  return { hip: two((p) => p.hip), sho: two((p) => p.sho), arch: walk((p) => p.arch), head: two((p) => p.head), nod: turn((p) => p.nod), ear: turn((p) => p.ear), hind: [two((p) => p.hind[0]), two((p) => p.hind[1])], hock: [turn((p) => p.hock[0]), turn((p) => p.hock[1])], fore: [two((p) => p.fore[0]), two((p) => p.fore[1])], paw: [turn((p) => p.paw[0]), turn((p) => p.paw[1])], tail: turn((p) => p.tail) };
}
type G = CanvasRenderingContext2D;
const dot = (g: G, [x, y]: P, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const egg = (g: G, [x, y]: P, rx: number, ry: number, a: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
/** A limb through some joints, each with its own thickness. */
function limb(g: G, joints: P[], r: number[]) {
  const n = joints.length - 1, steps = 60;
  for (let s = 0; s <= steps; s++) {
    const f = (s / steps) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, p = (k: number) => joints[Math.min(n, Math.max(0, i + k))];
    const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
    const k = u * u * (3 - 2 * u); dot(g, [c(p(-1)[0], p(0)[0], p(1)[0], p(2)[0]), c(p(-1)[1], p(0)[1], p(1)[1], p(2)[1])], r[i] + (r[i + 1] - r[i]) * k);
  }
}
/** Two bones from a to b, bending to one side. */
function bend(a: P, b: P, l1: number, l2: number, side: number): P {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.995), k = Math.hypot(dx, dy) || 1, m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  return [a[0] + (dx / k) * m - (dy / k) * h * side, a[1] + (dy / k) * m + (dx / k) * h * side];
}
const up = ([x, y]: P): P => [x, -y];
function hindLeg(g: G, q: Pose, i: 0 | 1) {
  const hip: P = [q.hip[0] + 0.015 + i * 0.03, -q.hip[1] + 0.02], toe = up(q.hind[i]), a = q.hock[i] * D, hock: P = [toe[0] + Math.cos(a) * 0.205, toe[1] - Math.sin(a) * 0.205], knee = bend(hip, hock, 0.225, 0.25, -1);
  limb(g, [hip, [hip[0] * 0.45 + knee[0] * 0.55, hip[1] * 0.45 + knee[1] * 0.55], knee], [0.15, 0.118, 0.07]);
  limb(g, [knee, [(knee[0] + hock[0]) / 2, (knee[1] + hock[1]) / 2], hock], [0.072, 0.05, 0.029]); limb(g, [hock, toe], [0.03, 0.025]);
  const t = a + Math.PI; limb(g, [toe, [toe[0] + Math.cos(t) * 0.055, toe[1] - Math.sin(t) * 0.055 * 0.55]], [0.027, 0.019]);
}
function foreLeg(g: G, q: Pose, i: 0 | 1) {
  const s: P = [q.sho[0] + 0.03 + i * 0.03, -q.sho[1] + 0.07], end = up(q.fore[i]), a = q.paw[i] * D, wrist: P = [end[0] - Math.cos(a) * 0.075, end[1] + Math.sin(a) * 0.075], elbow = bend(s, wrist, 0.165, 0.2, 1);
  limb(g, [s, elbow], [0.085, 0.044]); limb(g, [elbow, wrist], [0.044, 0.026]); limb(g, [wrist, end], [0.027, 0.024]); dot(g, [end[0] + Math.cos(a) * 0.012, end[1] - Math.sin(a) * 0.012], 0.026);
}
function ear(g: G, at: P, a: number, long: number, wide: number, curl: number) {
  g.save(); g.translate(at[0], at[1]); g.rotate(-a); g.beginPath(); g.moveTo(-0.02, wide * 0.42); g.bezierCurveTo(long * 0.3, wide * 1.15 + curl, long * 0.8, wide * 0.95 + curl, long, curl * 1.5); g.bezierCurveTo(long * 0.78, -wide * 0.75 + curl, long * 0.32, -wide * 0.95 + curl * 0.6, -0.02, -wide * 0.42); g.closePath(); g.fill(); g.restore();
}
function trunk(g: G, q: Pose) {
  const h = up(q.hip), s = up(q.sho), mid: P = [(h[0] + s[0]) / 2 - 0.02, (h[1] + s[1]) / 2 - q.arch], a: P = [h[0] * 0.72 + s[0] * 0.28 - 0.02, h[1] * 0.72 + s[1] * 0.28 - q.arch * 0.8], b: P = [h[0] * 0.25 + s[0] * 0.75, h[1] * 0.25 + s[1] * 0.75 - q.arch * 0.62];
  limb(g, [[h[0] - 0.02, h[1]], a, mid, b, s], [0.16, 0.15, 0.128, 0.142, 0.13]);
  egg(g, [s[0] + 0.055, s[1] + 0.035], 0.125, 0.115, 0.3);
  // tail: a tuft, held up
  const t = q.tail * D; egg(g, [h[0] - 0.12 + Math.cos(t) * 0.075, h[1] - 0.075 - Math.sin(t) * 0.075], 0.072, 0.04, -t);
}
const NECK = (q: Pose): P => { const e = q.nod * D, c = up(q.head); return [c[0] - Math.cos(e) * 0.06, c[1] + 0.012]; };
function headOf(g: G, q: Pose) {
  const c = up(q.head), s = up(q.sho), e = q.nod * D, n = NECK(q); limb(g, [[s[0] + 0.0, s[1] - 0.03], [(s[0] + n[0]) / 2 - 0.005, (s[1] + n[1]) / 2 - 0.012], n], [0.135, 0.1, 0.078]);
  g.save(); g.translate(c[0], c[1]); g.rotate(-e); egg(g, [0, 0], 0.112, 0.082, 0.1); egg(g, [0.088, 0.024], 0.07, 0.05, 0.16); egg(g, [0.03, 0.036], 0.08, 0.052, 0); g.restore();
}
const earRoot = (q: Pose): P => { const c = up(q.head), e = q.nod * D; return [c[0] - Math.cos(e) * 0.052 - Math.sin(e) * 0.05, c[1] - 0.052 + Math.sin(e) * 0.05]; };

/** Grows shapes into one another and gives back how solid each place is, 0 to 1. */
function grown(w: number, h: number, k: number, ox: number, oy: number, round: number, paint: (g: G) => void) {
  const c = new OffscreenCanvas(w, h), g = c.getContext("2d", { willReadFrequently: true })! as unknown as G; g.fillStyle = "#fff"; g.translate(ox, oy); g.scale(k, k); paint(g);
  const soft = (from: OffscreenCanvas, r: number) => { const o = new OffscreenCanvas(w, h), q = o.getContext("2d", { willReadFrequently: true })!; q.filter = `blur(${r}px)`; q.drawImage(from, 0, 0); return q.getImageData(0, 0, w, h).data; };
  return { ramp: (0.62 * 255) / (round * k * 2.507), edge: soft(c, round * k), body: soft(c, 0.05 * k), deep: soft(c, 0.115 * k) };
}
/** One moment of the run, white on nothing, `k` pixels to a hare's height. `lines`: from one engraved line to the next, in hare heights. */
export function hareAt(t: number, k: number, lines = 0.0305) {
  const w = Math.round(2.3 * k), h = Math.round(1.22 * k), ox = 1.17 * k, oy = 1.12 * k, q = between(t), out = new OffscreenCanvas(w, h), g = out.getContext("2d")!, im = g.createImageData(w, h), px = im.data, pitch = lines * k, soft = 1.3 / pitch;
  const root = earRoot(q), lay = [
    { far: 1, m: grown(w, h, k, ox, oy, 0.011, (c) => { hindLeg(c, q, 1); foreLeg(c, q, 1); }) },
    { far: 0.5, m: grown(w, h, k, ox, oy, 0.008, (c) => ear(c, [root[0] + 0.028, root[1] + 0.004], (q.ear - 13) * D, 0.37, 0.05, 0.02)) },
    { far: 0, m: grown(w, h, k, ox, oy, 0.02, (c) => { trunk(c, q); headOf(c, q); }) },
    { far: 0, m: grown(w, h, k, ox, oy, 0.008, (c) => ear(c, root, q.ear * D, 0.39, 0.056, 0.026)) },
    { far: 0, m: grown(w, h, k, ox, oy, 0.012, (c) => { hindLeg(c, q, 0); foreLeg(c, q, 0); }) },
  ];
  const S = (a: number, b: number, v: number) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); }, d = Math.round(0.03 * k), hip = [ox + (q.hip[0] + 0.02) * k, oy - q.hip[1] * k], sho = [ox + (q.sho[0] + 0.02) * k, oy - q.sho[1] * k];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4 + 3; let a = 0;
    for (let n = 0; n < lay.length; n++) {
      const { far, m } = lay[n], solid = Math.min(1, Math.max(0, 0.5 + (m.edge[i] - 127) / (2 * m.ramp)));
      if (n === 4 && m.edge[i] > 6 && a > 0) {
        // where a near leg lies over her side there is a line of shadow round it, but not up where it joins
        const away = Math.min(Math.hypot(x - hip[0], y - hip[1]), Math.hypot(x - sho[0], y - sho[1])) / k; a *= 1 - S(20, 90, m.edge[i]) * (1 - solid) * S(0.13, 0.23, away);
      }
      if (solid <= 0) continue;
      const X = Math.min(w - 1 - d, Math.max(d, x)), Y = Math.min(h - 1 - d, Math.max(d, y)), at = (dx: number, dy: number) => m.body[((Y + dy) * w + X + dx) * 4 + 3];
      // lit from above and a little ahead: how much this place looks away from it
      const slope = (at(-(d >> 1), d) - at(d >> 1, -d)) / 255, dark = Math.min(0.86, Math.max(0, 0.1 + 0.32 * far - slope * 1.05 + 0.16 * S(0.1, 0.5, 1 - m.deep[i] / 255) * (1 - far)));
      const v = (y - (m.deep[i] / 255) * 0.085 * k) / pitch, f = Math.abs(v - Math.floor(v) - 0.5) * 2, cut = S(-soft, soft, dark - (1 - f)) * (dark > 0.02 ? 1 : 0);
      const ink = solid * (1 - (n === 3 || n === 1 ? cut * 0.9 : cut)); a = a * (1 - solid) + ink;
    }
    px[i - 3] = px[i - 2] = px[i - 1] = 255; px[i] = Math.round(a * 255);
  }
  g.putImageData(im, 0, 0);
  // her eye, and the inside of the near ear
  g.globalCompositeOperation = "destination-out"; g.translate(ox, oy); g.scale(k, k); const c = up(q.head), e = q.nod * D;
  g.save(); g.translate(c[0], c[1]); g.rotate(-e); g.beginPath(); g.ellipse(0.032, -0.022, 0.0185, 0.0165, 0.2, 0, 7); g.fill(); g.restore();
  g.save(); g.globalAlpha = 0.85; ear(g as unknown as G, [root[0] + Math.cos(q.ear * D) * 0.085, root[1] - Math.sin(q.ear * D) * 0.085], q.ear * D, 0.23, 0.02, 0.024); g.restore();
  g.globalCompositeOperation = "source-over"; g.fillStyle = "#fff"; g.save(); g.translate(c[0], c[1]); g.rotate(-e); g.beginPath(); g.arc(0.0375, -0.0275, 0.0052, 0, 7); g.fill(); g.restore();
  return { canvas: out, ox, oy, k };
}
