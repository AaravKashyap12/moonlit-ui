/*
 * Ink: the tools the prints' pictures are made with.
 *
 * A picture is first painted as light, 0 to 1, over a square plate. Then it is
 * stippled the way an engraver would: dots go down at random, never closer than
 * the tone allows. In the light they are ink on paper; in the dark the plate is
 * solid ink and the dots are paper. Twigs, wire and hair are drawn over the top
 * with a needle.
 */

/** Plate size in pixels: twice a print held up to look at. */
const N = 960;
/** A warm black, and the faint tone a wiped plate leaves on the paper. */
const INK = [36, 31, 28];
const PAPER = [246, 242, 234];
export type Tone = number | ((u: number, v: number) => number);
export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Draw = (g: Pen) => void;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ noise */

const LATTICE = (() => {
  const r = seeded(11);
  return Float32Array.from({ length: 65536 }, () => r() * 2 - 1);
})();
/** Smooth noise, about -1 to 1. */
export function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const x0 = xi & 255;
  const x1 = (xi + 1) & 255;
  const y0 = (yi & 255) << 8;
  const y1 = ((yi + 1) & 255) << 8;
  const a = LATTICE[y0 | x0];
  const b = LATTICE[y0 | x1];
  const c = LATTICE[y1 | x0];
  const d = LATTICE[y1 | x1];
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export function fbm(x: number, y: number, octaves: number, gain = 0.5) {
  let s = 0;
  let a = 1;
  let n = 0;
  for (let i = 0; i < octaves; i++) {
    s += a * noise(x, y);
    n += a;
    a *= gain;
    const t = x * 1.62 - y * 1.18 + 17.3;
    y = x * 1.18 + y * 1.62 + 9.1;
    x = t;
  }
  return s / n;
}

/* ------------------------------------------------------------------ plate */

const blank = () => (typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width: N, height: N }) : new OffscreenCanvas(N, N));

export class Plate {
  /** Light, 0 to 1. */
  t = new Float32Array(N * N).fill(1);
  private g: Pen;
  /** Needle work: dark lines, and lines left bare. */
  private dark: Pen;
  private bare: Pen;
  /** `i` seeds the dots, so no two plates share a pattern. */
  constructor(readonly i: number) {
    const sheet = () => {
      const g = blank().getContext("2d", { willReadFrequently: true }) as Pen;
      g.scale(N, N);
      g.lineCap = g.lineJoin = "round";
      g.fillStyle = g.strokeStyle = "#000";
      return g;
    };
    this.g = sheet();
    this.dark = sheet();
    this.bare = sheet();
  }
  /** Paint every point. Soft things (skies, snow) are worked out coarsely and smoothed up. */
  wash(tone: (u: number, v: number, was: number) => number, v0 = 0, v1 = 1, cell = 3) {
    const { t } = this;
    const a = Math.max(0, Math.floor(v0 * N));
    const b = Math.min(N, Math.ceil(v1 * N));
    const w = Math.ceil(N / cell) + 1;
    let up = new Float32Array(w);
    let lo = new Float32Array(w);
    const row = (y: number, out: Float32Array) => {
      const yy = Math.min(N - 1, y);
      for (let k = 0; k < w; k++) out[k] = tone((k * cell) / N, y / N, t[yy * N + Math.min(N - 1, k * cell)]);
    };
    row(a, lo);
    for (let y = a; y < b; y++) {
      const f = ((y - a) % cell) / cell;
      if ((y - a) % cell === 0) {
        [up, lo] = [lo, up];
        row(y + cell, lo);
      }
      for (let x = 0; x < N; x++) {
        const k = (x / cell) | 0;
        const e = x / cell - k;
        const p = up[k] + (up[k + 1] - up[k]) * e;
        const q = lo[k] + (lo[k + 1] - lo[k]) * e;
        t[y * N + x] = p + (q - p) * f;
      }
    }
  }

  /** Paint inside a shape. `blur` softens its edge, in parts of the width. */
  shape(draw: Draw, tone: Tone, { blur = 0, alpha = 1, box = [0, 0, 1, 1] }: { blur?: number; alpha?: number; box?: [number, number, number, number] } = {}) {
    const { g, t } = this;
    const pad = blur * 2.2 + 0.002;
    const x0 = Math.max(0, Math.floor((box[0] - pad) * N));
    const y0 = Math.max(0, Math.floor((box[1] - pad) * N));
    const x1 = Math.min(N, Math.ceil((box[2] + pad) * N));
    const y1 = Math.min(N, Math.ceil((box[3] + pad) * N));
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    g.clearRect(0, 0, 1, 1);
    g.save();
    draw(g);
    g.restore();
    const px = g.getImageData(x0, y0, w, h).data;
    let m = new Float32Array(w * h);
    for (let k = 0; k < m.length; k++) m[k] = px[k * 4 + 3] / 255;
    const r = Math.round(blur * N);
    if (r > 0) for (let k = 0; k < 2; k++) m = boxBlur(m, w, h, r);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = m[y * w + x] * alpha;
        if (a < 0.004) continue;
        const k = (y + y0) * N + x + x0;
        const v = typeof tone === "number" ? tone : tone((x + x0) / N, (y + y0) / N);
        t[k] += (v - t[k]) * a;
      }
  }

  /** Needle: crisp dark work over the stipple. */
  ink(draw: Draw, strength = 1) {
    this.dark.save();
    this.dark.globalAlpha = strength;
    draw(this.dark);
    this.dark.restore();
  }
  /** Lift the ink off again, back to bare paper: snow on a rail, a lit pane. */
  lift(draw: Draw, strength = 1) {
    this.dark.save();
    this.dark.globalCompositeOperation = "destination-out";
    draw(this.dark);
    this.dark.restore();
    this.bare.save();
    this.bare.globalAlpha = strength;
    draw(this.bare);
    this.bare.restore();
  }
  over(draw: Draw, strength = 1) {
    this.ink(draw, strength);
    this.bare.save();
    this.bare.globalCompositeOperation = "destination-out";
    draw(this.bare);
    this.bare.restore();
  }

  /** Stipple the light into dots and lay the needle work over them. */
  print() {
    const { t } = this;
    const n = N * N;
    // where the plate turns from ink on paper to paper on ink; wandering, so the change has no edge
    const deep = new Uint8Array(n);
    const inked = new Float32Array(n);
    const left = new Float32Array(n);
    for (let y = 0, k = 0; y < N; y++)
      for (let x = 0; x < N; x++, k++) {
        const d = 1 - t[k];
        if (d > 0.5 + 0.06 * LATTICE[((y >> 3) * 97 + (x >> 3)) & 65535]) {
          deep[k] = 1;
          left[k] = t[k];
        } else inked[k] = d;
      }
    const dots = stipple(inked, this.i + 1);
    const holes = stipple(left, this.i + 31);
    const dark = this.dark.getImageData(0, 0, N, N).data;
    const bare = this.bare.getImageData(0, 0, N, N).data;
    const c = blank();
    const g = c.getContext("2d") as Pen;
    const out = g.createImageData(N, N);
    const d = out.data;
    for (let k = 0, j = 0; k < n; k++, j += 4) {
      const tone = deep[k] ? Math.max(1 - holes[k] / 255, dots[k] / 255) : dots[k] / 255;
      const a = Math.max(tone, dark[j + 3] / 255) * (1 - bare[j + 3] / 255);
      d[j] = PAPER[0] + (INK[0] - PAPER[0]) * a;
      d[j + 1] = PAPER[1] + (INK[1] - PAPER[1]) * a;
      d[j + 2] = PAPER[2] + (INK[2] - PAPER[2]) * a;
      d[j + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    return c;
  }
}

function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const mid = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    const o = y * w;
    for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      mid[o + x] = s / n;
      s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += mid[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s / n;
      s += mid[Math.min(h - 1, y + r + 1) * w + x] - mid[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

/* ---------------------------------------------------------------- stipple */

/** Ink spreads: measured, a tone asked for prints this much darker, so ask for less. */
const GAIN: [got: number, ask: number][] = [[0, 0], [0.055, 0.05], [0.11, 0.1], [0.226, 0.2], [0.349, 0.3], [0.493, 0.4], [0.587, 0.5], [0.637, 0.55], [0.689, 0.6], [0.743, 0.65]];
function aim(d: number) {
  let i = 1;
  while (i < GAIN.length - 1 && GAIN[i][0] < d) i++;
  const [a, b] = [GAIN[i - 1], GAIN[i]];
  return a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}

/**
 * Dots dropped in random order until `want` of the surface is covered. Each keeps
 * a clear disc round itself sized to the tone there, so they never clump or line
 * up; the densest places go first, so edges stay crisp.
 */
function stipple(want: Float32Array, seed: number) {
  const LEVELS = 9;
  const ink = new Uint8ClampedArray(N * N);
  const taken = new Uint8Array(N * N);
  const jitter = seeded(seed * 97 + 5);
  const noiseOf = Float32Array.from({ length: 4096 }, () => jitter());
  // sort every point by tone, in a scrambled order within each
  const count = new Int32Array(LEVELS + 1);
  const order = new Int32Array(1 << 20);
  const level = new Uint8Array(1 << 20);
  const k1 = (seed * 7919) & 1023;
  let n = 0;
  const at = new Int32Array(1 << 20);
  for (let i = 0; i < 1 << 20; i++) {
    // a small Feistel shuffle: visits every pixel once, in no order the eye can find
    let a = i & 1023;
    let b = i >> 10;
    for (let r = 0; r < 4; r++) {
      const f = (Math.imul(b + k1 + r * 331, 0x9e3779b1) >>> 15) & 1023;
      const s = a ^ f;
      a = b;
      b = s;
    }
    if (a >= N || b >= N) continue;
    const p = b * N + a;
    const d = want[p];
    if (d < 0.018) continue;
    const l = clamp(Math.floor((1 - d) * LEVELS + (noiseOf[i & 4095] - 0.5) * 1.6), 0, LEVELS - 1);
    at[n] = p;
    level[n++] = l;
    count[l + 1]++;
  }
  for (let l = 0; l < LEVELS; l++) count[l + 1] += count[l];
  for (let i = 0; i < n; i++) order[count[level[i]]++] = at[i];
  for (let i = 0; i < n; i++) {
    const p = order[i];
    if (taken[p]) continue;
    const d = aim(Math.min(want[p], 0.7));
    const j = noiseOf[(i * 7) & 4095];
    const a = (1.02 + 0.95 * d) * (0.88 + 0.24 * j);
    const R = Math.max(1.5, a * Math.sqrt(2.05 / -Math.log(1 - d)));
    const y = (p / N) | 0;
    const x = p - y * N;
    const r = Math.min(Math.ceil(R), 26);
    const R2 = R * R;
    for (let yy = Math.max(0, y - r); yy <= Math.min(N - 1, y + r); yy++) {
      const s = R2 - (yy - y) * (yy - y);
      if (s < 0) continue;
      const w = Math.sqrt(s) | 0;
      taken.fill(1, yy * N + Math.max(0, x - w), yy * N + Math.min(N - 1, x + w) + 1);
    }
    const cx = x + noiseOf[(i * 13 + 5) & 4095] - 0.5;
    const cy = y + noiseOf[(i * 29 + 11) & 4095] - 0.5;
    const q = Math.ceil(a + 1);
    for (let yy = Math.max(0, y - q); yy <= Math.min(N - 1, y + q); yy++)
      for (let xx = Math.max(0, x - q); xx <= Math.min(N - 1, x + q); xx++) {
        const c = a + 0.5 - Math.hypot(xx - cx, yy - cy);
        if (c <= 0) continue;
        const o = yy * N + xx;
        const v = c >= 1 ? 255 : c * 255;
        if (v > ink[o]) ink[o] = v;
      }
  }
  return ink;
}
