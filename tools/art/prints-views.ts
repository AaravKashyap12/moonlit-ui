/*
 * One night at Ferrow: six small views, drawn in code and printed in one ink.
 *
 * The six are one place, walked from left to right, with a strip of it hidden
 * behind each white border. The ground, the wires and one set of tracks carry on
 * from print to print, which shows only when they are laid out in order.
 */

import { clamp, fbm, mix, noise, Plate, seeded, smooth, type Pen, type Tone } from "./prints-ink";

export type View = "gate" | "pines" | "mere" | "house" | "fog" | "morning";
export const VIEWS: View[] = ["gate", "pines", "mere", "house", "fog", "morning"];

/** The strip of country hidden between one picture and the next, as a part of its width. */
const GAP = 0.13;
/** Where this view starts in the walk. */
const x0 = (p: Plate) => p.i * (1 + GAP);
/** Eye level, the same in all six. */
const EYE = 0.6;

/* --------------------------------------------------------------- the place */

/** Keys along the walk, joined smoothly. */
const along = (keys: [number, number][]) => (x: number) => {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (x < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], x));
  return keys[keys.length - 1][1];
};
/** The hour, as the light overhead and the light low down. */
const overhead = along([[0, 0.7], [1, 0.52], [1.6, 0.34], [2.13, 0.16], [2.8, 0.05], [3.6, 0.06], [4.3, 0.17], [4.9, 0.6], [5.5, 0.74], [6.6, 0.8]]);
const low = along([[0, 0.92], [1, 0.8], [1.6, 0.7], [2.13, 0.42], [2.8, 0.2], [3.6, 0.2], [4.3, 0.42], [4.9, 0.82], [5.5, 0.93], [6.6, 0.98]]);

/** Snow lying in the perspective of someone walking through it. Returns its slope to the light, about -1 to 1. */
function drift(X: number, v: number, sun: number, scale = 1) {
  const r = 0.09 / Math.max(0.012, v - EYE + 0.02);
  const a = (X - 3) * 0.8;
  const wx = r * Math.sin(a) * 5.2 * scale + X * 1.1;
  const wz = r * Math.cos(a) * 9 * scale;
  const h = (x: number, z: number) => fbm(x, z * 0.55, 4, 0.46);
  const e = 0.16;
  return (h(wx, wz) - h(wx + e * Math.cos(sun), wz + e * Math.sin(sun))) * 3.4;
}

/** The hare's way through all six: where it crossed, along the walk. */
const WAY: [number, number][] = [
  [-0.06, 0.985], [0.18, 0.915], [0.36, 0.835], [0.47, 0.775], [0.62, 0.765], [0.82, 0.8], [1.02, 0.835],
  [1.24, 0.86], [1.42, 0.845], [1.6, 0.78], [1.78, 0.755], [1.98, 0.795], [2.13, 0.85],
  [2.36, 0.915], [2.62, 0.945], [2.9, 0.93], [3.13, 0.905], [3.36, 0.9], [3.6, 0.915], [3.86, 0.9], [4.12, 0.87], [4.32, 0.855],
  [4.56, 0.865], [4.8, 0.845], [5.0, 0.79], [5.2, 0.765], [5.42, 0.79], [5.7, 0.86], [5.9, 0.845], [6.07, 0.8], [6.17, 0.735], [6.165, 0.67], [6.09, 0.62], [6.01, 0.585], [5.99, 0.55], [6.03, 0.522],
];
function way(s: number): [number, number] {
  const n = WAY.length - 1;
  const f = clamp(s, 0, 0.99999) * n;
  const i = Math.floor(f);
  const t = f - i;
  const p = (k: number) => WAY[clamp(k, 0, n)];
  const c = (k: 0 | 1) => {
    const [a, b, d, e] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
    return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  };
  return [c(0), c(1)];
}
/** Hare: two long hind feet side by side, landing ahead of the two small front feet. */
function tracks(p: Plate, strength: number, { from = -1, to = 9, rim = 1 }: { from?: number; to?: number; rim?: number } = {}) {
  const rnd = seeded(40 + p.i);
  let last = way(0);
  let gone = 0;
  let next = 0;
  const size = (v: number) => Math.max(0.2, (v - EYE) / 0.38);
  for (let s = 0; s <= 1; s += 1 / 6000) {
    const at = way(s);
    const k = size(at[1]);
    // steps are even over the ground, so up the picture they bunch
    gone += Math.hypot((at[0] - last[0]) / k, (at[1] - last[1]) / (k * Math.max(k, 0.42) * 0.5));
    if (gone < next) {
      last = at;
      continue;
    }
    next = gone + 0.105 + rnd() * 0.03;
    const u = at[0] - x0(p);
    const ang = Math.atan2((at[1] - last[1]) / 0.42, at[0] - last[0]);
    last = at;
    if (u < -0.05 || u > 1.05 || at[0] < from || at[0] > to) continue;
    const c = Math.cos(ang);
    const n = Math.sin(ang);
    const foot = (f: number, side: number, l: number, w: number) => {
      const x = u + (f * c - side * n) * k;
      const y = at[1] + (f * n + side * c) * k * 0.42;
      const oval = (g: Pen, dx: number, dy: number, m: number) => {
        g.beginPath();
        g.save();
        g.translate(x + dx * k, y + dy * k);
        g.scale(1, 0.46);
        g.rotate(ang);
        g.ellipse(0, 0, l * k * m, w * k * m, 0, 0, 7);
        g.restore();
        g.fill();
      };
      const box: [number, number, number, number] = [x - 0.03 * k, y - 0.02 * k, x + 0.03 * k, y + 0.02 * k];
      if (rim) p.shape((g) => oval(g, 0.0014, 0.0022, 1.35), 1, { alpha: 0.7 * rim, box });
      p.ink((g) => oval(g, 0, 0, 1), strength);
    };
    foot(0.0175, 0.0095, 0.0128, 0.0048);
    foot(0.0155, -0.0095, 0.0128, 0.0048);
    foot(-0.013, 0.0026, 0.0062, 0.0041);
    foot(-0.028, -0.0024, 0.0062, 0.0041);
  }
}

/** The sky over this stretch of the walk. */
function sky(p: Plate, { cloud = 0.05, to = EYE + 0.06, add }: { cloud?: number; to?: number; add?: (u: number, v: number) => number } = {}) {
  p.wash((u, v) => {
    const X = x0(p) + u;
    const k = smooth(0, 1, v / EYE);
    const c = fbm(X * 2.1, v * 6.5 + X * 0.4, 4, 0.55);
    return clamp(mix(overhead(X), low(X), k) + c * cloud * (1.2 - k * 0.6) + (add?.(u, v) ?? 0));
  }, 0, to, 4);
}

/** A rough bank of snow across the foreground: `top` is its edge. */
function snow(p: Plate, top: (u: number) => number, light: (u: number, v: number) => number, { sun = 2.4, relief = 0.2, scale = 1, blur = 0.0012 }: { sun?: number; relief?: number; scale?: number; blur?: number } = {}) {
  const M = 320;
  const f = new Float32Array((M + 1) * (M + 1));
  for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) f[j * (M + 1) + i] = drift(x0(p) + i / M, j / M, sun, scale);
  const at = (u: number, v: number) => {
    const x = clamp(u) * (M - 0.001);
    const y = clamp(v) * (M - 0.001);
    const i = x | 0;
    const j = y | 0;
    const fx = x - i;
    const fy = y - j;
    const o = j * (M + 1) + i;
    return mix(mix(f[o], f[o + 1], fx), mix(f[o + M + 1], f[o + M + 2], fx), fy);
  };
  p.shape(
    (g) => {
      g.beginPath();
      g.moveTo(-0.01, 1.01);
      for (let u = -0.01; u <= 1.011; u += 0.01) g.lineTo(u, top(u));
      g.lineTo(1.01, 1.01);
      g.fill();
    },
    (u, v) => {
      const s = at(u, v);
      return clamp(light(u, v) - Math.max(0, s) * relief + Math.max(0, -s) * relief * 0.35);
    },
    { blur },
  );
}

/** Dry stems standing out of the snow. */
function stems(p: Plate, seed: number, list: [u: number, v: number, h: number, n: number][], weight = 0.0016, seedHead = true) {
  const rnd = seeded(seed);
  p.over((g) => {
    for (const [u, v, h, n] of list)
      for (let i = 0; i < n; i++) {
        const x = u + (rnd() - 0.5) * h * 0.55;
        const y = v + (rnd() - 0.5) * h * 0.08;
        const l = h * (0.55 + rnd() * 0.5);
        const lean = (rnd() - 0.42) * 0.5;
        const [mx, my, ex, ey] = [x + l * lean * 0.3, y - l * 0.6, x + l * lean, y - l];
        g.lineWidth = weight * (0.7 + rnd() * 0.6);
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(mx, my, ex, ey);
        g.stroke();
        if (seedHead && rnd() > 0.35) {
          const kind = rnd();
          for (let k = 0; k < 7; k++) {
            const t = k / 7;
            g.lineWidth = weight * 0.75;
            const [bx, by] = [ex - (ex - mx) * t * 0.34, ey - (ey - my) * t * 0.34];
            const s = (k % 2 ? 1 : -1) * h * (0.03 + 0.05 * t) * (kind > 0.5 ? 1 : 0.5);
            g.beginPath();
            g.moveTo(bx, by);
            g.lineTo(bx + s, by - h * 0.05);
            g.stroke();
          }
        } else if (rnd() > 0.5) {
          // one dead leaf hanging
          g.lineWidth = weight * 0.8;
          g.beginPath();
          g.moveTo(mx, my);
          g.quadraticCurveTo(mx + h * 0.1, my - h * 0.03, mx + h * 0.17, my + h * 0.09);
          g.stroke();
        }
      }
  });
}

/** Flakes in the air. */
function falling(p: Plate, seed: number, n: number, big: number, strength = 1) {
  const rnd = seeded(seed);
  p.lift((g) => {
    for (let i = 0; i < n; i++) {
      const z = rnd() ** 3;
      const r = big * (0.22 + z);
      const x = rnd();
      const y = rnd();
      g.beginPath();
      g.ellipse(x, y, r * 0.9, r * (1.1 + z * 0.4), 0.3, 0, 7);
      g.fill();
    }
  }, strength);
}

type Px = [number, number];
/** A rail, post or pole: four corners with a slightly uneven edge. */
function plank(g: Pen, a: Px, b: Px, wa: number, wb: number, seed: number, rough = 0.0012) {
  const rnd = seeded(seed);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / l;
  const ny = (b[0] - a[0]) / l;
  const n = Math.max(3, Math.round(l / 0.035));
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = mix(wa, wb, t) / 2 + (rnd() - 0.5) * rough;
    g.lineTo(mix(a[0], b[0], t) + nx * w, mix(a[1], b[1], t) + ny * w);
  }
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const w = mix(wa, wb, t) / 2 + (rnd() - 0.5) * rough;
    g.lineTo(mix(a[0], b[0], t) - nx * w, mix(a[1], b[1], t) - ny * w);
  }
  g.closePath();
  g.fill();
}
/** Snow lying along the top of something, heaped and broken off in places. */
function cap(g: Pen, a: Px, b: Px, h: number, seed: number, gaps = 0.12) {
  const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.012));
  g.beginPath();
  g.moveTo(a[0], a[1] + h * 0.14);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const end = Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 9));
    const m = noise(t * n * 0.33 + seed * 7.7, seed * 3.1);
    const k = m < -1 + gaps * 2 ? 0.1 : 0.72 + 0.34 * noise(t * n * 0.21 + seed, 5.5);
    g.lineTo(mix(a[0], b[0], t), mix(a[1], b[1], t) - h * end * k);
  }
  g.lineTo(b[0], b[1] + h * 0.14);
  g.closePath();
  g.fill();
}

/** A far wood: a soft row of rounded and pointed tops. */
function wood(p: Plate, top: (u: number) => number, foot: (u: number) => number, tone: Tone, { blur = 0.002, tooth = 0.012, seed = 1, pointed = 0.5 }: { blur?: number; tooth?: number; seed?: number; pointed?: number } = {}) {
  p.shape((g) => {
    g.beginPath();
    g.moveTo(-0.02, foot(-0.02));
    for (let u = -0.02; u <= 1.02; u += 0.0022) {
      const X = x0(p) + u;
      const round = Math.abs(noise(X * 26 + seed, seed)) * tooth * 1.2;
      const spike = (1 - Math.abs(((X * 58 + noise(X * 9, seed) * 2) % 1) * 2 - 1)) * tooth * (0.6 + 0.6 * noise(X * 21, seed + 4));
      g.lineTo(u, top(u) - mix(round, spike, pointed) - noise(X * 5.1, seed + 9) * tooth);
    }
    for (let u = 1.02; u >= -0.02; u -= 0.02) g.lineTo(u, foot(u));
    g.fill();
  }, tone, { blur });
}

/** One fir, drawn as its outline: tiers that droop, never two sides the same. */
function fir(g: Pen, x: number, y: number, h: number, rnd: () => number, w = 0.21) {
  const n = 7 + Math.floor(rnd() * 5);
  const lean = (rnd() - 0.5) * 0.06 * h;
  const side = (s: number) => {
    const out: Px[] = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const reach = h * w * (0.12 + 0.88 * t ** 0.85) * (0.72 + rnd() * 0.5);
      const vy = y - h * (1 - t * 0.93);
      out.push([x + lean * (1 - t) + s * reach * 0.36, vy - (h / n) * 0.42], [x + lean * (1 - t) + s * reach, vy + h * 0.018]);
    }
    return out;
  };
  g.beginPath();
  g.moveTo(x + lean, y - h);
  for (const q of side(1)) g.lineTo(...q);
  g.lineTo(x + h * 0.018, y - h * 0.06);
  g.lineTo(x + h * 0.018, y);
  g.lineTo(x - h * 0.018, y);
  g.lineTo(x - h * 0.018, y - h * 0.06);
  for (const q of side(-1).reverse()) g.lineTo(...q);
  g.closePath();
  g.fill();
}

/* -------------------------------------------------------------- six views */

/** First snow. A field gate left ajar, and the first of the tracks going through. */
function gate(p: Plate) {
  sky(p, { cloud: 0.09 });
  wood(p, (u) => 0.535 - 0.035 * smooth(0.1, 0.9, u) + 0.012 * Math.sin(u * 5), () => 0.63, (u, v) => mix(0.6, 0.5, u) + smooth(0.52, 0.62, v) * 0.22, { blur: 0.0035, tooth: 0.016, seed: 3, pointed: 0.25 });
  wood(p, (u) => 0.566 - 0.01 * Math.sin(u * 4 + 1) - 0.05 * smooth(0.72, 1.1, u), () => 0.64, (u, v) => mix(0.46, 0.34, u) + smooth(0.56, 0.625, v) * 0.36, { blur: 0.002, tooth: 0.014, seed: 8, pointed: 0.3 });
  const top = (u: number) => 0.607 + 0.006 * Math.sin(u * 7 + 1) - 0.01 * u;
  snow(p, top, (u, v) => 0.985 - 0.05 * smooth(0.66, 1, v) * u, { relief: 0.26, sun: 2.5 });
  // two ruts, made before the snow, bending in at the gate
  const rut = (off: number, lo: number, hi: number, tone: number, blur: number, alpha: number) =>
    p.shape((g) => {
      g.beginPath();
      const c = (t: number): Px => {
        const y = mix(1.02, 0.625, 1 - (1 - t) ** 1.7);
        const k = (y - EYE) / 0.42;
        return [mix(0.52, 0.35, smooth(0, 0.8, t)) + 0.13 * t * t + off * k, y];
      };
      for (let i = 0; i <= 30; i++) g.lineTo(c(i / 30)[0] + lo * ((c(i / 30)[1] - EYE) / 0.42), c(i / 30)[1]);
      for (let i = 30; i >= 0; i--) g.lineTo(c(i / 30)[0] + hi * ((c(i / 30)[1] - EYE) / 0.42), c(i / 30)[1]);
      g.fill();
    }, tone, { blur, alpha });
  for (const o of [-0.17, 0.2]) {
    rut(o, 0, 0.07, 0.62, 0.006, 0.5);
    rut(o, 0.045, 0.075, 0.4, 0.004, 0.45);
  }
  tracks(p, 0.85);

  // fence, going off to the right and into the next print
  const posts: [number, number, number, number][] = [[0.79, 0.485, 0.735, 0.021], [0.885, 0.5, 0.708, 0.0165], [0.955, 0.512, 0.688, 0.0135], [1.01, 0.522, 0.672, 0.011]];
  const hang: Px[] = [[0.155, 0.428], [0.155, 0.792]];
  const slam: Px[] = [[0.69, 0.452], [0.69, 0.768]];
  const shadow = (u: number, v: number, w: number, l: number) =>
    p.shape((g) => {
      g.beginPath();
      g.moveTo(u - w / 2, v);
      g.lineTo(u + w / 2, v);
      g.lineTo(u + w / 2 + l, v + l * 0.34);
      g.lineTo(u - w / 2 + l, v + l * 0.36);
      g.fill();
    }, 0.62, { blur: 0.004, alpha: 0.6 });
  shadow(0.155, 0.79, 0.034, 0.22);
  shadow(0.69, 0.766, 0.03, 0.2);
  for (const [u, , f, w] of posts) shadow(u, f, w, w * 6);
  p.over((g) => posts.forEach(([u, t, f, w], i) => plank(g, [u, t], [u + 0.001, f], w * 0.94, w, 60 + i)));
  const strand = (g: Pen, dy: number, w: number) => {
    g.lineWidth = w;
    for (const k of [0.16, 0.46, 0.76]) {
      let prev: Px = [0.69, mix(slam[0][1], slam[1][1], k * 0.9)];
      for (const [u, t, f] of posts) {
        const at: Px = [u, mix(t, f, k * 0.9)];
        g.beginPath();
        g.moveTo(prev[0], prev[1] + dy);
        g.quadraticCurveTo((prev[0] + at[0]) / 2, (prev[1] + at[1]) / 2 + 0.007 + dy, at[0], at[1] + dy);
        g.stroke();
        prev = at;
      }
    }
  };
  // rime along the top of the wire
  p.lift((g) => strand(g, -0.0014, 0.0022));
  p.over((g) => strand(g, 0.0006, 0.0016));

  // the gate: hung on the left, its near end swung a little towards us
  const L = 0.178;
  const R = 0.655;
  const bar = (k: number): [Px, Px] => [[L, mix(0.494, 0.722, k)], [R, mix(0.47, 0.79, k)]];
  const rails = [0, 0.27, 0.5, 0.71, 0.92];
  p.over((g) => {
    plank(g, hang[0], hang[1], 0.034, 0.037, 21, 0.003);
    plank(g, slam[0], slam[1], 0.03, 0.033, 22, 0.003);
    rails.forEach((k, i) => plank(g, ...bar(k), i ? 0.0125 : 0.017, i ? 0.0165 : 0.022, 30 + i, 0.0018));
    plank(g, [L + 0.008, 0.484], [L + 0.008, 0.724], 0.017, 0.017, 40);
    plank(g, [R - 0.006, 0.458], [R - 0.006, 0.802], 0.022, 0.022, 41);
    plank(g, [L + 0.02, 0.712], [mix(L, R, 0.52), 0.486], 0.012, 0.0125, 42);
    plank(g, [mix(L, R, 0.52), 0.478], [mix(L, R, 0.52), 0.758], 0.0135, 0.0135, 43);
  });
  // grain, a knot or two, and the lit edge of each post
  const rnd = seeded(5);
  p.lift((g) => {
    g.lineWidth = 0.0011;
    for (const [q, w] of [[hang, 0.03], [slam, 0.026]] as const)
      for (let i = 0; i < 26; i++) {
        const x = q[0][0] - w / 2 + w * rnd() ** 1.7;
        const y = mix(q[0][1] + 0.02, q[1][1] - 0.02, rnd());
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 0.001, y + 0.015, x + (rnd() - 0.5) * 0.002, y + 0.02 + rnd() * 0.03);
        g.stroke();
      }
    for (const k of rails) {
      const [a, b] = bar(k);
      for (let i = 0; i < 7; i++) {
        const t = rnd() * 0.86;
        const e = t + 0.04 + rnd() * 0.1;
        const o = (rnd() - 0.35) * 0.007;
        g.beginPath();
        g.moveTo(mix(a[0], b[0], t), mix(a[1], b[1], t) + o);
        g.lineTo(mix(a[0], b[0], e), mix(a[1], b[1], e) + o);
        g.stroke();
      }
    }
  }, 0.8);
  // snow on every ledge
  p.lift((g) => {
    rails.forEach((k, i) => {
      const [a, b] = bar(k);
      const [ha, hb] = i ? [0.0062, 0.0082] : [0.0085, 0.011];
      cap(g, [a[0] + 0.018, a[1] - ha + 0.001], [b[0] - 0.018, b[1] - hb + 0.001], i ? 0.009 : 0.019, 3 + i, i ? 0.2 : 0.02);
    });
    cap(g, [0.136, 0.4295], [0.174, 0.4295], 0.026, 12, 0);
    cap(g, [0.673, 0.4535], [0.707, 0.4535], 0.024, 13, 0);
    cap(g, [R - 0.02, 0.4595], [R + 0.007, 0.4595], 0.014, 15, 0);
    posts.forEach(([u, t, , w], i) => cap(g, [u - w * 0.55, t + 0.001], [u + w * 0.55, t + 0.001], w * 0.85, 16 + i, 0));
    // drifted against the feet
    for (const [u, v, w] of [[0.155, 0.795, 0.05], [0.69, 0.771, 0.045], ...posts.map(([u, , f, w]) => [u, f + 0.002, w * 1.5])]) {
      g.beginPath();
      g.ellipse(u, v, w, w * 0.22, 0, Math.PI, 0);
      g.fill();
    }
  });
  stems(p, 9, [[0.06, 0.9, 0.17, 9], [0.115, 0.86, 0.1, 5], [0.9, 0.965, 0.2, 10], [0.985, 0.92, 0.13, 6]], 0.0014);
  falling(p, 4, 380, 0.0036);
}

/** Dusk under the pines, the last light between the trunks. */
function pines(p: Plate) {
  sky(p, { cloud: 0.05, add: (u, v) => 0.27 * Math.exp(-(((u - 0.53) / 0.22) ** 2)) * smooth(-0.05, 0.6, v) - 0.05 });
  const rnd = seeded(23);
  // far rows, each a little darker
  for (const [n, w, tone, foot, blur] of [[34, 0.006, 0.66, 0.605, 0.003], [22, 0.011, 0.53, 0.622, 0.002], [13, 0.018, 0.36, 0.652, 0.0012]] as const) {
    for (let i = 0; i < n; i++) {
      const u = (i + rnd() * 0.9) / n;
      const open = Math.exp(-(((u - 0.55) / 0.12) ** 2));
      if (rnd() < open * 0.55) continue;
      const lean = (rnd() - 0.5) * 0.02;
      const ww = w * (0.7 + rnd() * 0.6);
      const f = foot + rnd() * 0.012;
      p.shape((g) => plank(g, [u + lean, -0.02], [u, f], ww * 0.72, ww, 100 + i), (_, v) => mix(tone, 0.86, smooth(0.4, foot, v) * 0.62), { blur, box: [u - 0.04, 0, u + 0.04, f + 0.01] });
    }
  }
  const floor = (u: number) => 0.622 + 0.008 * Math.sin(u * 9 + 2) + 0.012 * Math.sin(u * 3.4);
  snow(p, floor, (u, v) => mix(0.9, 0.74, smooth(0.62, 1, v)) + 0.1 * Math.exp(-(((u - 0.52) / 0.2) ** 2)), { relief: 0.34, sun: 2.2, blur: 0.005 });
  tracks(p, 0.9);

  // near trunks, snow driven on to their left sides
  const trunks: [u: number, w: number, foot: number, lean: number, seed: number][] = [[0.945, 0.03, 0.705, 0.012, 3], [0.42, 0.034, 0.715, -0.01, 4], [0.655, 0.047, 0.752, 0.014, 5], [0.03, 0.06, 0.8, -0.012, 6], [0.225, 0.115, 0.905, 0.03, 7], [0.845, 0.092, 0.862, -0.022, 8]];
  for (const [u, w, foot, lean, seed] of trunks) {
    // its shadow, away to the right
    p.shape((g) => {
      g.beginPath();
      g.moveTo(u - w * 0.42, foot - 0.006);
      g.lineTo(u + w * 0.5, foot - 0.01);
      g.lineTo(u + w * 0.5 + 0.5, foot + 0.13);
      g.lineTo(u - w * 0.5 + 0.5, foot + 0.17);
      g.fill();
    }, 0.42, { blur: 0.007, alpha: 0.42 });
    const at = (v: number) => u + lean * (1 - v / foot);
    const half = (v: number) => (w / 2) * mix(0.8, 1, v / foot) + (w * 0.2) * smooth(foot - w * 0.9, foot, v) ** 2;
    const body = (g: Pen) => {
      g.beginPath();
      for (let v = -0.02; v <= foot; v += 0.012) g.lineTo(at(v) - half(v) + noise(v * 34, seed) * w * 0.035, v);
      g.quadraticCurveTo(u, foot + w * 0.12, at(foot) + half(foot), foot - 0.004);
      for (let v = foot - 0.012; v >= -0.02; v -= 0.012) g.lineTo(at(v) + half(v) + noise(v * 31 + 9, seed) * w * 0.035, v);
      g.fill();
    };
    p.shape(body, (x, v) => {
      const a = (x - at(v)) / half(v);
      const plates = noise(x / w * 6.5, v / w * 1.05 + seed * 5) + 0.6 * noise(x / w * 15, v / w * 2.6 + seed);
      const crack = smooth(0.1, 0.55, Math.abs(plates));
      const round = 0.07 + 0.36 * Math.exp(-(((a + 0.42) / 0.42) ** 2)) + 0.16 * Math.exp(-(((a - 0.96) / 0.14) ** 2));
      return clamp(round * mix(0.25, 1.3, crack));
    }, { box: [u - w * 1.3 - 0.03, 0, u + w * 1.3 + 0.03, foot + 0.03] });
    // the driven snow
    p.shape((g) => {
      g.beginPath();
      for (let v = -0.02; v <= foot; v += 0.004) g.lineTo(at(v) - half(v) - w * 0.03, v);
      for (let v = foot; v >= -0.02; v -= 0.004) {
        const k = 0.13 + 0.17 * noise(v / w * 1.5, seed * 3) + 0.13 * noise(v / w * 5.2, seed + 2) + 0.28 * smooth(foot - w * 1.1, foot, v);
        g.lineTo(at(v) - half(v) + Math.max(-0.05, k) * w, v);
      }
      g.fill();
    }, (_, v) => 0.97 - 0.12 * smooth(0.5, 0, v), { box: [u - w * 1.3 - 0.03, 0, u + w, foot + 0.02] });
    // snow heaped at the foot
    p.shape((g) => {
      g.beginPath();
      g.ellipse(u - w * 0.18, foot + w * 0.1, w * 1.15, w * 0.24, 0, Math.PI, 0);
      g.ellipse(u - w * 0.18, foot + w * 0.1, w * 1.15, w * 0.1, 0, 0, Math.PI);
      g.fill();
    }, (x) => 0.99 - 0.3 * smooth(u, u + w * 1.1, x), { blur: 0.003 });
  }
  // dead lower branches, and one bough let down by its load
  p.over((g) => {
    const twig = (x: number, y: number, a: number, l: number, w: number, d: number) => {
      const [ex, ey] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 + l * 0.06, ex, ey);
      g.stroke();
      if (!d) return;
      twig(ex, ey, a + 0.2 + rnd() * 0.35, l * 0.62, w * 0.6, d - 1);
      if (rnd() > 0.25) twig(mix(x, ex, 0.6), mix(y, ey, 0.6), a - 0.35 - rnd() * 0.5, l * 0.5, w * 0.5, d - 1);
    };
    twig(0.29, 0.325, -0.12, 0.085, 0.0058, 3);
    twig(0.275, 0.17, -0.3, 0.06, 0.005, 3);
    twig(0.17, 0.42, Math.PI + 0.25, 0.05, 0.0045, 2);
    twig(0.795, 0.24, Math.PI + 0.12, 0.075, 0.005, 3);
    twig(0.8, 0.43, Math.PI - 0.2, 0.04, 0.0044, 2);
    twig(0.68, 0.3, -0.25, 0.04, 0.003, 2);
    twig(0.41, 0.24, Math.PI + 0.35, 0.035, 0.0026, 2);
  });
  falling(p, 12, 130, 0.0028, 0.9);
}

const MOON = { u: 0.64, v: 0.235, r: 0.062 };

/** Moonlight on the mere: open water, a boat put up for the winter, reeds. */
function mere(p: Plate) {
  const glow = (u: number, v: number) => {
    const d = Math.hypot(u - MOON.u, v - MOON.v);
    return 0.4 * Math.exp(-((d / 0.13) ** 1.3)) + 0.2 * Math.exp(-((d / 0.34) ** 1.6));
  };
  sky(p, { cloud: 0.03, to: 0.62, add: (u, v) => glow(u, v) * (1 + 0.8 * fbm(u * 3 + 3, v * 13 + u * 2, 4)) });
  p.shape((g) => {
    g.beginPath();
    g.arc(MOON.u, MOON.v, MOON.r, 0, 7);
    g.fill();
  }, (u, v) => 0.995 - 0.3 * smooth(0.12, 0.6, fbm(u * 21 + 4, v * 21 + 2, 3)) , { blur: 0.0006 });
  // a thin cloud drawn across it
  p.shape((g) => {
    g.beginPath();
    for (let u = 0.4; u <= 0.92; u += 0.01) g.lineTo(u, 0.262 - 0.05 * (u - 0.4) + 0.006 * noise(u * 22, 3) - 0.007 * Math.sin((u - 0.4) * 6));
    for (let u = 0.92; u >= 0.4; u -= 0.01) g.lineTo(u, 0.262 - 0.05 * (u - 0.4) + 0.006 * noise(u * 19, 7) + 0.008 * Math.sin((u - 0.4) * 6));
    g.fill();
  }, 0.2, { blur: 0.003, alpha: 0.75 });
  const rnd = seeded(31);
  p.lift((g) => {
    for (let i = 0; i < 34; i++) {
      const [x, y, r] = [rnd(), rnd() * 0.44, 0.0013 + 0.0017 * rnd() ** 3];
      if (Math.hypot(x - MOON.u, y - MOON.v) < 0.2) continue;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  });
  // water: the sky the other way up, darker, and the moon broken over it
  const shore = 0.592;
  p.wash((u, v) => {
    const k = (v - shore) / 0.3;
    const path = Math.exp(-(((u - MOON.u) / (0.05 + 0.1 * k)) ** 2));
    return clamp(mix(0.24, 0.1, smooth(0, 0.7, k)) + 0.1 * path + 0.04 * fbm(u * 5, v * 60, 3));
  }, shore, 0.98, 3);
  p.shape((g) => {
    g.fillRect(-0.01, shore - 0.012, 1.02, 0.014);
    for (let i = 0; i < 150; i++) {
      const u = i / 149 + (rnd() - 0.5) * 0.02;
      fir(g, u, shore + 0.001, (0.034 + 0.044 * smooth(0.5, 0, u) + 0.03 * smooth(0.74, 1, u)) * (0.55 + rnd() * 0.75), rnd, 0.17);
    }
  }, 0.03, { blur: 0.0004, box: [0, 0.42, 1, 0.6] });
  // its reflection, and a line of mist lying between
  p.shape((g) => {
    g.beginPath();
    g.moveTo(-0.01, shore);
    for (let u = -0.01; u <= 1.01; u += 0.004) g.lineTo(u, shore + 0.05 + 0.03 * smooth(0.55, 0, u) + 0.024 * smooth(0.72, 1, u) + 0.014 * noise((x0(p) + u) * 70, 2));
    g.lineTo(1.01, shore);
    g.fill();
  }, 0.045, { blur: 0.004, alpha: 0.9 });
  p.shape((g) => g.fillRect(-0.01, shore - 0.003, 1.02, 0.0055), (u) => 0.5 + 0.32 * Math.exp(-(((u - MOON.u) / 0.2) ** 2)), { blur: 0.0022, alpha: 0.85 });
  p.shape((g) => {
    for (let i = 0; i < 620; i++) {
      const k = rnd() ** 1.25;
      const y = shore + 0.008 + k * 0.31;
      const spread = 0.018 + 0.085 * k;
      const x = MOON.u + (rnd() + rnd() + rnd() - 1.5) * spread * 1.5;
      const l = (0.006 + 0.03 * k) * (0.5 + rnd()) * Math.exp(-(((x - MOON.u) / (spread * 1.1)) ** 2));
      g.beginPath();
      g.ellipse(x, y, l, 0.0009 + 0.0022 * k, (rnd() - 0.5) * 0.04, 0, 7);
      g.fill();
    }
  }, 0.98, { alpha: 0.95 });
  // wind on the water, away from the light
  p.shape((g) => {
    for (let i = 0; i < 150; i++) {
      const k = rnd();
      g.beginPath();
      g.ellipse(rnd(), shore + 0.03 + k * 0.27, (0.01 + 0.05 * k) * rnd(), 0.0006 + 0.0008 * k, 0, 0, 7);
      g.fill();
    }
  }, 0.4, { alpha: 0.6 });

  // the near bank
  const bank = (u: number) => 0.862 - 0.052 * smooth(0.5, 0, u) + 0.018 * Math.sin(u * 6 + 0.6) - 0.012 * smooth(0.8, 1, u);
  snow(p, bank, (u, v) => mix(0.72, 0.4, smooth(0, 0.16, v - bank(u))) + 0.12 * Math.exp(-(((u - 0.64) / 0.25) ** 2)), { relief: 0.42, sun: 1.2, scale: 1.2 });
  tracks(p, 1, { rim: 0.6 });

  // a boat nobody brought in
  const bx = 0.215;
  const by = 0.772;
  p.over((g) => {
    g.beginPath();
    g.moveTo(bx - 0.172, by - 0.052);
    g.quadraticCurveTo(bx - 0.05, by - 0.014, bx + 0.172, by - 0.034);
    g.lineTo(bx + 0.163, by + 0.008);
    g.quadraticCurveTo(bx + 0.06, by + 0.05, bx - 0.075, by + 0.044);
    g.quadraticCurveTo(bx - 0.15, by + 0.028, bx - 0.172, by - 0.052);
    g.fill();
  });
  // snow filling it to the gunwale
  p.lift((g) => {
    g.beginPath();
    g.moveTo(bx - 0.169, by - 0.052);
    g.bezierCurveTo(bx - 0.11, by - 0.052, bx - 0.06, by - 0.047, bx - 0.02, by - 0.043);
    g.bezierCurveTo(bx + 0.05, by - 0.05, bx + 0.12, by - 0.043, bx + 0.17, by - 0.035);
    g.bezierCurveTo(bx + 0.08, by - 0.018, bx - 0.06, by - 0.012, bx - 0.169, by - 0.052);
    g.fill();
  }, 0.94);
  p.over((g) => {
    // a thwart and the near rowlock under the snow
    g.lineWidth = 0.0022;
    g.beginPath();
    g.moveTo(bx - 0.03, by - 0.0425);
    g.lineTo(bx - 0.012, by - 0.0235);
    g.moveTo(bx + 0.075, by - 0.044);
    g.lineTo(bx + 0.088, by - 0.0255);
    g.stroke();
  }, 0.75);
  p.lift((g) => {
    // planks
    g.lineWidth = 0.0013;
    for (const k of [0.3, 0.55, 0.8]) {
      g.beginPath();
      g.moveTo(bx - 0.168 + k * 0.045, by - 0.05 + k * 0.074);
      g.quadraticCurveTo(bx - 0.04, by - 0.012 + k * 0.058, bx + 0.168, by - 0.032 + k * 0.04);
      g.stroke();
    }
  }, 0.55);
  // its snow, broken up in the water under it
  p.shape((g) => {
    for (let i = 0; i < 44; i++) {
      const k = rnd();
      g.beginPath();
      g.ellipse(bx + (rnd() - 0.5) * 0.3, by + 0.058 + k * 0.03, (0.006 + 0.02 * rnd()) * (1 - k * 0.5), 0.0012, 0, 0, 7);
      g.fill();
    }
  }, 0.72, { alpha: 0.8 });
  stems(p, 14, [[0.845, 0.93, 0.36, 15], [0.945, 0.96, 0.42, 16], [0.75, 0.905, 0.16, 6]], 0.0024);
}

/** The boathouse, late. One window lit, and its light lying on the black water. */
function house(p: Plate) {
  const water = 0.612;
  sky(p, { cloud: 0.045, to: 0.64 });
  const rnd = seeded(61);
  p.lift((g) => {
    for (let i = 0; i < 64; i++) {
      const [x, y] = [rnd() ** 1.3, rnd() * 0.4];
      if (rnd() < x * 0.7) continue;
      g.beginPath();
      g.arc(x, y, 0.0013 + 0.0021 * rnd() ** 4, 0, 7);
      g.fill();
    }
  });
  // the hill behind, snowed over between the trees
  const hill = (u: number) => 0.52 - 0.1 * smooth(-0.15, 0.62, u) + 0.055 * smooth(0.62, 1.1, u);
  p.shape((g) => {
    g.beginPath();
    g.moveTo(-0.01, water + 0.01);
    for (let u = -0.01; u <= 1.01; u += 0.01) g.lineTo(u, hill(u));
    g.lineTo(1.01, water + 0.01);
    g.fill();
  }, (u, v) => clamp(0.4 - 0.16 * smooth(0, 0.16, v - hill(u)) + 0.09 * fbm(u * 9, v * 14, 3)), { blur: 0.0015 });
  // firs, thickest behind the house
  const firs = Array.from({ length: 170 }, () => [rnd() * 1.08 - 0.04, rnd()] as const).sort((a, b) => a[1] - b[1]);
  for (const [from, to, tone] of [[0, 60, 0.12], [60, 120, 0.075], [120, 170, 0.03]] as const)
    p.shape((g) => {
      for (const [u, k] of firs.slice(from, to)) {
        if (noise(u * 5 + 3, k * 2.2) < -0.22 && k < 0.8) continue;
        fir(g, u, mix(hill(u) + 0.012, water + 0.003, k), (0.04 + 0.045 * k) * (0.6 + rnd() * 0.75), rnd);
      }
    }, tone, { blur: 0.0004 });

  // water
  p.wash((u, v) => {
    const k = (v - water) / 0.3;
    const X = x0(p) + u;
    return clamp(mix(low(X) * 0.5, overhead(X) * 0.9, smooth(0, 0.8, k)) + 0.035 * fbm(u * 5, v * 55, 3));
  }, water, 0.98, 3);
  p.shape((g) => {
    g.beginPath();
    g.moveTo(-0.01, water);
    for (let u = -0.01; u <= 1.01; u += 0.004) g.lineTo(u, water + (water - hill(u)) * 0.62 + 0.012 * noise(u * 50, 4));
    g.lineTo(1.01, water);
    g.fill();
  }, 0.05, { blur: 0.006, alpha: 0.85 });

  // the boathouse, end on to us and going away to the right
  const [L, C, R] = [0.448, 0.562, 0.79];
  const [eaveL, eaveC, eaveR] = [0.5, 0.505, 0.498];
  const apex: Px = [0.503, 0.412];
  const far: Px = [0.752, 0.42];
  const base = 0.604;
  p.over((g) => {
    g.beginPath();
    for (const q of [[L, base], [L, eaveL], apex, far, [R, eaveR], [R, base - 0.006]] as Px[]) g.lineTo(...q);
    g.fill();
    // chimney, piles, and the jetty with its rail
    g.fillRect(0.668, 0.372, 0.0235, 0.06);
    for (const u of [L + 0.004, 0.505, C - 0.005, 0.64, 0.716, R - 0.012]) g.fillRect(u, base - 0.004, 0.0072, 0.03);
    g.fillRect(0.232, 0.5975, 0.225, 0.0075);
    for (const u of [0.24, 0.292, 0.344, 0.396]) g.fillRect(u, 0.57, 0.005, 0.062);
    g.lineWidth = 0.0032;
    g.beginPath();
    g.moveTo(0.24, 0.5755);
    g.lineTo(L, 0.574);
    g.stroke();
  });
  // boards, upright on the end, lapped along the side; a pair of doors down to the water
  p.lift((g) => {
    g.lineWidth = 0.00095;
    for (let u = L + 0.009; u < C - 0.004; u += 0.0092) {
      const t = u < apex[0] ? mix(eaveL, apex[1], (u - L) / (apex[0] - L)) : mix(apex[1], eaveC, (u - apex[0]) / (C - apex[0]));
      g.beginPath();
      g.moveTo(u + (rnd() - 0.5) * 0.001, t + 0.022);
      g.lineTo(u, base - 0.004 - rnd() * 0.01);
      g.stroke();
    }
  }, 0.62);
  p.lift((g) => {
    g.lineWidth = 0.00085;
    for (let k = 0.2; k < 0.97; k += 0.095) {
      g.beginPath();
      g.moveTo(C + 0.006, mix(eaveC, base, k));
      g.lineTo(R - 0.004, mix(eaveR, base - 0.006, k) + (rnd() - 0.5) * 0.001);
      g.stroke();
    }
  }, 0.34);
  p.over((g) => {
    g.beginPath();
    g.moveTo(0.474, base);
    g.lineTo(0.474, 0.54);
    g.quadraticCurveTo(0.506, 0.522, 0.538, 0.541);
    g.lineTo(0.538, base);
    g.fill();
  });
  p.lift((g) => {
    g.lineWidth = 0.0014;
    g.beginPath();
    g.moveTo(0.474, base - 0.004);
    g.lineTo(0.474, 0.54);
    g.quadraticCurveTo(0.506, 0.522, 0.538, 0.541);
    g.lineTo(0.538, base - 0.004);
    g.moveTo(0.506, 0.534);
    g.lineTo(0.506, base - 0.004);
    g.stroke();
  }, 0.7);

  // the roof: one long slope under a foot of snow, rounded where it hangs over
  const slope = (g: Pen) => {
    g.beginPath();
    g.moveTo(C + 0.004, eaveC + 0.0125);
    g.lineTo(apex[0] - 0.003, apex[1] + 0.004);
    g.bezierCurveTo(apex[0] - 0.012, apex[1] - 0.014, apex[0], apex[1] - 0.02, apex[0] + 0.014, apex[1] - 0.019);
    g.bezierCurveTo(0.59, apex[1] - 0.009, 0.66, apex[1] - 0.011, far[0] - 0.006, far[1] - 0.019);
    g.quadraticCurveTo(far[0] + 0.007, far[1] - 0.018, far[0] + 0.012, far[1] - 0.006);
    g.lineTo(R + 0.018, eaveR - 0.012);
    g.quadraticCurveTo(R + 0.024, eaveR + 0.004, R + 0.012, eaveR + 0.009);
    for (let u = R + 0.01; u > C + 0.006; u -= 0.009) g.lineTo(u, mix(eaveC, eaveR, (u - C) / (R - C)) + 0.0125 + 0.0035 * noise(u * 70, 8));
    g.fill();
  };
  p.lift(slope, 0);
  p.shape(slope, (u, v) => {
    const t = (v - apex[1]) / (eaveC - apex[1]);
    return clamp(mix(0.93, 0.7, smooth(-0.1, 1.05, t)) - 0.12 * smooth(0.55, 0.82, u) + 0.09 * fbm(u * 14, v * 24, 3) - 0.2 * Math.exp(-(((u - 0.69 - (v - 0.42) * 0.3) / 0.012) ** 2)) * smooth(0.47, 0.425, v));
  }, { blur: 0.0005 });
  // the near edge of the snow, where it shows its thickness, and the far barge
  p.lift((g) => {
    g.beginPath();
    g.moveTo(L - 0.017, eaveL + 0.014);
    g.quadraticCurveTo(L - 0.022, eaveL + 0.001, L - 0.013, eaveL - 0.008);
    g.lineTo(apex[0] - 0.006, apex[1] - 0.014);
    g.quadraticCurveTo(apex[0] + 0.004, apex[1] - 0.021, apex[0] + 0.012, apex[1] - 0.012);
    g.lineTo(C + 0.014, eaveC - 0.001);
    g.quadraticCurveTo(C + 0.017, eaveC + 0.012, C + 0.006, eaveC + 0.0155);
    g.lineTo(apex[0], apex[1] + 0.007);
    g.closePath();
    g.fill();
  });
  p.over((g) => {
    g.lineWidth = 0.0011;
    g.beginPath();
    g.moveTo(apex[0] + 0.012, apex[1] - 0.012);
    g.lineTo(C + 0.014, eaveC - 0.001);
    g.stroke();
    g.fillRect(0.668, 0.372, 0.0235, 0.04);
  });
  p.lift((g) => {
    g.beginPath();
    g.ellipse(0.68, 0.3725, 0.0145, 0.0095, 0, Math.PI, 0);
    g.fill();
    cap(g, [0.23, 0.598], [0.452, 0.598], 0.0075, 9, 0.05);
    for (const u of [0.2425, 0.2945, 0.3465, 0.3985]) cap(g, [u - 0.0045, 0.5705], [u + 0.0045, 0.5705], 0.0062, u * 90, 0);
    g.lineWidth = 0.0018;
    g.beginPath();
    g.moveTo(0.246, 0.5735);
    g.lineTo(L - 0.004, 0.5718);
    g.stroke();
    // icicles
    for (let i = 0; i < 17; i++) {
      const u = C + 0.014 + rnd() * (R - C);
      const l = 0.004 + 0.011 * rnd() ** 2;
      const y = mix(eaveC, eaveR, (u - C) / (R - C)) + 0.012;
      g.beginPath();
      g.moveTo(u - 0.0011, y);
      g.lineTo(u, y + l);
      g.lineTo(u + 0.0011, y);
      g.fill();
    }
  }, 0.9);

  // the window
  const win = { l: 0.645, r: 0.692, t: 0.53, b: 0.577 };
  const wu = (win.l + win.r) / 2;
  p.lift((g) => g.fillRect(win.l, win.t, win.r - win.l, win.b - win.t));
  p.over((g) => {
    g.fillRect(wu - 0.0015, win.t, 0.003, win.b - win.t);
    g.fillRect(win.l, mix(win.t, win.b, 0.46) - 0.0012, win.r - win.l, 0.0024);
    // a jug on the sill
    g.beginPath();
    g.ellipse(0.6815, 0.571, 0.0042, 0.0056, 0, 0, 7);
    g.rect(0.6793, 0.562, 0.0044, 0.0065);
    g.fill();
  });
  p.lift((g) => cap(g, [win.l - 0.004, win.b + 0.0014], [win.r + 0.004, win.b + 0.0014], 0.0042, 2, 0), 0.9);
  // light on the water, and the roof's grey shape beside it
  p.shape((g) => {
    for (let i = 0; i < 130; i++) {
      const k = rnd();
      const y = water + 0.05 + k * 0.1;
      const x = 0.5 + rnd() * 0.3;
      g.beginPath();
      g.ellipse(x, y, 0.01 + 0.026 * rnd(), 0.0012, 0, 0, 7);
      g.fill();
    }
  }, 0.5, { blur: 0.0006, alpha: 0.5 });
  p.shape((g) => {
    for (let i = 0; i < 300; i++) {
      const k = rnd() ** 1.2;
      const y = water + 0.012 + k * 0.255;
      const s = 0.02 + 0.017 * k;
      const x = wu + (rnd() + rnd() - 1) * s * 1.25;
      g.beginPath();
      g.ellipse(x, y, (0.006 + 0.019 * k) * (0.5 + rnd() * 0.8), 0.001 + 0.002 * k, 0, 0, 7);
      g.fill();
    }
  }, 0.97);

  // smoke, straight up while it is warm, then away to the right
  p.shape((g) => {
    for (let i = 0; i <= 60; i++) {
      const k = i / 60;
      const x = 0.68 + 0.36 * k ** 2.3 + 0.007 * Math.sin(k * 17) * (1 - k);
      const y = 0.36 - 0.25 * (1 - (1 - k) ** 1.7);
      g.beginPath();
      g.arc(x + noise(k * 13, 2) * 0.012 * k, y + noise(k * 11, 6) * 0.012 * k, 0.0045 + 0.026 * k, 0, 7);
      g.fill();
    }
  }, (u) => mix(0.6, 0.46, smooth(0.7, 1, u)), { blur: 0.006, alpha: 0.6 });

  // the near bank, catching a little of the window
  const bank = (u: number) => 0.856 + 0.022 * Math.sin(u * 5.4 + 2.4) - 0.035 * smooth(0.7, 1.05, u);
  snow(p, bank, (u, v) => mix(0.6, 0.34, smooth(0, 0.15, v - bank(u))) + 0.3 * Math.exp(-(((u - wu) / 0.12) ** 2)) * smooth(0.12, 0, v - bank(u)) + 0.16 * smooth(0.6, 1, u), { relief: 0.4, sun: 1.4, scale: 1.2 });
  tracks(p, 1, { rim: 0.6 });
  stems(p, 27, [[0.045, 0.91, 0.26, 13], [0.115, 0.9, 0.15, 6], [0.93, 0.9, 0.12, 5]], 0.0019);
  // the first of the poles, and its wires
  p.over((g) => pole(g, 0.935, 0.3, 0.846, 0.0095, 0.05));
  wires(p, 0.55);
}

/** Telegraph poles go off through the last three; this is where they stand, along the walk. */
const POLES: [x: number, top: number, foot: number, w: number, arm: number][] = [
  [4.325, 0.3, 0.846, 0.0095, 0.05],
  [4.52 + 0.235, 0.085, 0.888, 0.019, 0.112],
  [4.52 + 0.565, 0.325, 0.742, 0.0098, 0.055],
  [4.52 + 0.735, 0.44, 0.678, 0.0058, 0.031],
  [4.52 + 0.835, 0.505, 0.646, 0.0035, 0.0185],
];
function pole(g: Pen, u: number, top: number, foot: number, w: number, arm: number) {
  plank(g, [u, top], [u + w * 0.2, foot], w * 0.8, w, 81 + Math.round(u * 50), w * 0.02);
  for (const [y, k] of [[0.055, 1], [0.105, 0.82]] as const) {
    const v = top + (foot - top) * y;
    plank(g, [u - arm * k, v + arm * 0.03], [u + arm * k, v - arm * 0.03], w * 0.42, w * 0.42, 90, 0);
    for (const s of [-0.92, -0.5, 0.5, 0.92]) {
      const x = u + s * arm * k;
      g.beginPath();
      g.ellipse(x, v - w * 0.42 - s * arm * 0.03, w * 0.12, w * 0.3, 0, 0, 7);
      g.fill();
    }
  }
}
function wires(p: Plate, strength: number) {
  const at = (i: number, s: number): Px => {
    const [x, top, foot, w, arm] = POLES[i];
    return [x - x0(p) + s * arm, top + (foot - top) * 0.055 - w * 0.7 - s * arm * 0.03];
  };
  p.ink((g) => {
    for (let i = 0; i < POLES.length - 1; i++)
      for (const s of [-0.92, -0.5, 0.5, 0.92]) {
        const [a, b] = [at(i, s), at(i + 1, s)];
        g.lineWidth = Math.max(0.0009, 0.0016 * Math.min(1, POLES[Math.max(i, 1)][3] / 0.012));
        g.globalAlpha = strength * (i > 1 ? 0.5 : i ? 0.75 : 1);
        g.beginPath();
        g.moveTo(...a);
        g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.035 * Math.abs(b[0] - a[0]) * 4, ...b);
        g.stroke();
      }
  });
}

/** Fog before dawn. The poles know the way. */
function fog(p: Plate) {
  const veil = (u: number, v: number) => {
    const X = x0(p) + u;
    return clamp(mix(overhead(X) + 0.04, 0.95, smooth(0.05, 0.72, v)) - 0.13 * smooth(0.25, -0.1, u) + 0.05 * fbm(u * 1.7 + 4, v * 5, 4));
  };
  p.wash((u, v) => veil(u, v), 0, 1, 4);
  // what is left of a hedge
  wood(p, (u) => 0.606 + 0.01 * Math.sin(u * 5) + 0.03 * smooth(0.55, 0.9, u), () => 0.66, (u, v) => veil(u, v) - 0.17 * smooth(0.7, 0.05, u), { blur: 0.008, tooth: 0.02, seed: 12, pointed: 0.2 });
  const top = (u: number) => 0.66 + 0.008 * Math.sin(u * 6);
  snow(p, top, (u, v) => mix(veil(u, 0.64), mix(0.88, 0.95, u), smooth(0.64, 0.8, v)) - 0.07 * smooth(0.85, 1, v), { relief: 0.16, sun: 2.0, blur: 0.02 });
  tracks(p, 0.72, { rim: 0.8 });
  POLES.slice(1).forEach(([x, top, foot, w, arm], i) => {
    const u = x - x0(p);
    const tone = [0.02, 0.46, 0.66, 0.77][i];
    p.shape((g) => pole(g, u, top, foot, w, arm), (_, v) => mix(tone, veil(u, v), smooth(foot - 0.16, foot, v) * [0.06, 0.3, 0.45, 0.6][i]), { blur: [0, 0.0008, 0.0014, 0.002][i] });
  });
  wires(p, 0.7);
  // rime on the near pole, and snow along its arms
  const [x, t, f, w, arm] = POLES[1];
  const u = x - x0(p);
  p.lift((g) => {
    for (const [y, k] of [[0.055, 1], [0.105, 0.82]] as const) {
      const v = t + (f - t) * y;
      cap(g, [u - arm * k, v + arm * 0.03 - w * 0.2], [u - w * 0.4, v - w * 0.2], 0.0075, 4 + y * 30, 0.1);
      cap(g, [u + w * 0.4, v - w * 0.2], [u + arm * k, v - arm * 0.03 - w * 0.2], 0.0075, 7 + y * 30, 0.1);
    }
    cap(g, [u - w * 0.42, t + 0.001], [u + w * 0.42, t + 0.001], 0.013, 3, 0);
    g.beginPath();
    for (let v = t; v < f - 0.02; v += 0.004) g.lineTo(u - w * 0.46, v);
    for (let v = f - 0.02; v > t; v -= 0.004) g.lineTo(u - w * 0.46 + w * Math.max(0.03, 0.17 + 0.16 * noise(v * 60, 5)), v);
    g.fill();
    g.beginPath();
    g.ellipse(u, f + 0.003, 0.04, 0.01, 0, Math.PI, 0);
    g.fill();
  }, 0.95);
  stems(p, 33, [[0.09, 0.955, 0.09, 5], [0.5, 0.99, 0.12, 6]], 0.0013);
}

/** Morning. The sun just up behind the rise, and somebody there to see it. */
function morning(p: Plate) {
  const SUN = { u: 0.655, v: 0.462, r: 0.05 };
  const rise = (u: number) => 0.655 - 0.17 * smooth(-0.05, 0.62, u) + 0.028 * smooth(0.7, 1.08, u) + 0.0035 * Math.sin(u * 24) * smooth(0, 0.4, u);
  p.wash((u, v) => {
    const d = Math.hypot(u - SUN.u, (v - SUN.v) * 1.1);
    const X = x0(p) + u;
    const band = 0.05 * fbm(X * 1.5, v * 17, 4);
    return clamp(mix(overhead(X) - 0.16, 0.8, smooth(-0.1, 0.5, v)) + band * (1 - Math.exp(-((d / 0.2) ** 2))) + 0.17 * Math.exp(-((d / 0.17) ** 1.5)));
  }, 0, 0.72, 4);
  // a wood a long way off, half gone in the light
  wood(p, (u) => 0.572 - 0.01 * Math.sin(u * 8), () => 0.68, (u) => mix(0.6, 0.86, smooth(0, 0.42, u)), { blur: 0.004, tooth: 0.014, seed: 21, pointed: 0.4 });
  p.lift((g) => {
    g.beginPath();
    g.arc(SUN.u, SUN.v, SUN.r, 0, 7);
    g.fill();
  });
  // the snow, lit from behind, so every fold throws a shadow towards us
  const M = 360;
  const h = (u: number, v: number) => {
    const q = 1 / (Math.max(0, v - rise(u)) + 0.085);
    const x = (u - 0.62) * (1.1 + 0.16 * q);
    return fbm(x + 0.5 * noise(u * 1.3, q * 0.5) + 20, q * 1.25 + u * 0.7, 4, 0.42);
  };
  const f = new Float32Array((M + 1) * (M + 1));
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= M; i++) {
      const [u, v] = [i / M, j / M];
      if (v < rise(u) - 0.01) continue;
      const e = 0.008 + 0.055 * (v - rise(u));
      f[j * (M + 1) + i] = (h(u, v) - h(u + (SUN.u - u) * e * 1.4, v - e)) * 2.5;
    }
  p.shape((g) => {
    g.beginPath();
    g.moveTo(-0.01, 1.01);
    for (let u = -0.01; u <= 1.011; u += 0.005) g.lineTo(u, rise(u));
    g.lineTo(1.01, 1.01);
    g.fill();
  }, (u, v) => {
    const x = clamp(u) * (M - 0.001);
    const y = clamp(v) * (M - 0.001);
    const [i, j] = [x | 0, y | 0];
    const o = j * (M + 1) + i;
    const s = mix(mix(f[o], f[o + 1], x - i), mix(f[o + M + 1], f[o + M + 2], x - i), y - j);
    const d = v - rise(u);
    const glare = Math.exp(-((Math.hypot((u - SUN.u) / 0.3, d / 0.22)) ** 1.4));
    // s > 0 slopes away from the sun, towards us
    const lit = 0.9 - 0.12 * smooth(0, 0.5, d) + 0.1 * glare;
    return clamp(lit - 0.62 * smooth(0.02, 0.62, s) * (1 - glare * 0.55) * smooth(0, 0.03, d) + 0.08 * smooth(0, -0.4, s));
  }, { blur: 0.0008 });
  // the rim where the light comes over
  p.shape((g) => {
    g.beginPath();
    for (let u = -0.01; u <= 1.01; u += 0.005) g.lineTo(u, rise(u) - 0.0005);
    for (let u = 1.01; u >= -0.01; u -= 0.005) g.lineTo(u, rise(u) + 0.004);
    g.fill();
  }, 1, { blur: 0.0015 });
  tracks(p, 0.85);
  hare(p, 0.4, rise(0.4) + 0.004, 0.034);
  stems(p, 51, [[0.955, 0.965, 0.17, 9], [0.9, 0.99, 0.1, 5]], 0.0016);
}

/** Sitting up, ears high, looking at the sun. Seven millimetres on the plate. */
function hare(p: Plate, u: number, v: number, s: number) {
  // its shadow comes a long way down the slope
  p.shape((g) => {
    g.beginPath();
    g.moveTo(u + s * 0.24, v - s * 0.02);
    g.bezierCurveTo(u - s * 0.5, v + s * 0.62, u - s * 2, v + s * 1.1, u - s * 4.4, v + s * 1.95);
    g.bezierCurveTo(u - s * 2.4, v + s * 0.95, u - s * 1.2, v + s * 0.42, u - s * 0.32, v - s * 0.02);
    g.fill();
  }, 0.42, { blur: 0.0016, alpha: 0.8 });
  p.over((g) => {
    g.translate(u, v);
    g.scale(s, s);
    // haunch, back, neck, face, chest, forelegs
    g.beginPath();
    g.moveTo(-0.34, 0.03);
    g.bezierCurveTo(-0.47, -0.12, -0.38, -0.4, -0.14, -0.56);
    g.bezierCurveTo(-0.06, -0.62, -0.03, -0.68, -0.01, -0.76);
    g.bezierCurveTo(0.03, -0.88, 0.15, -0.9, 0.24, -0.84);
    g.bezierCurveTo(0.31, -0.79, 0.36, -0.74, 0.34, -0.69);
    g.bezierCurveTo(0.31, -0.64, 0.24, -0.63, 0.19, -0.61);
    g.bezierCurveTo(0.21, -0.48, 0.18, -0.36, 0.18, -0.22);
    g.lineTo(0.2, 0.03);
    g.closePath();
    g.fill();
    // ears, long, one a little behind the other
    for (const [tip, up, w] of [[-0.1, -1.46, 0.06], [-0.24, -1.36, 0.055]] as const) {
      g.beginPath();
      g.moveTo(0.02, -0.8);
      g.bezierCurveTo(tip * 0.4 - w * 1.2, -1.0, tip - w, -1.2, tip, up);
      g.bezierCurveTo(tip + w * 1.7, -1.24, tip * 0.4 + w * 1.7, -1.0, 0.12, -0.84);
      g.closePath();
      g.fill();
    }
    // scut
    g.beginPath();
    g.arc(-0.33, -0.05, 0.075, 0, 7);
    g.fill();
  });
}

export const views: Record<View, (p: Plate) => void> = { gate, pines, mere, house, fog, morning };
