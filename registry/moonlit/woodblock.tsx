"use client";

import { Eye, EyeOff, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { dropGl, GL_HEAD, type GlTexture, printGl } from "./shared-gl";
import { unhurried, type Work } from "./unhurried";
import "./moonlit.css";
import "./woodblock.css";

/*
 * Woodblock: a photograph, printed one ink at a time.
 *
 * The picture is separated the way a printer would separate it: flattened into shapes, reduced to a few
 * inks of its own, and cut as one block for each. Then it is printed in front of you, the palest first,
 * each laid a hair out of register and rubbed on from one corner.
 *
 * Because it is made of inks it can be taken apart. Point at an ink to see its block alone; lift one off;
 * change one for another and the whole picture is in new colours. The inks it finds are handed to you
 * too, which is a palette from a picture.
 *
 * Separating is done once, in the browser, a few milliseconds at a time, so the page goes on answering while
 * it is done. Printing is a shader in the context every small picture shares, and stops when the last ink is dry.
 */

export type WoodblockProps = Omit<React.ComponentProps<"figure">, "children"> & {
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  width: number;
  height: number;
  /** How many inks: 3 to 8. */
  count?: number;
  /** Your own inks, palest first. Its own when left out. */
  inks?: readonly string[];
  /** The inks found in the picture, palest first. */
  onInks?: (inks: string[]) => void;
  /** The inks underneath, to look through, lift and change. */
  controls?: boolean;
  /** Prints it ink by ink as it comes into view. Otherwise it is printed already. */
  reveal?: boolean;
  /** Lifts one ink and puts it back, once, when it is first seen, so people know that it comes apart. */
  hint?: boolean;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const MOST = 8;
const EACH = 700; // ms to rub one ink on
const NEXT = 400; // ms before the next begins

/* ------------------------------------------------------------------ separating */

type Lab = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** Red, green and blue to a space where near means alike, straight into the list. */
function toLab(px: Uint8ClampedArray, i: number, lab: Float32Array, o: number) {
  const [R, G, B] = [LIN[px[i]], LIN[px[i + 1]], LIN[px[i + 2]]];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  lab[o] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  lab[o + 1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  lab[o + 2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
}
function fromLab([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return `#${rgb.map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** A knife cuts a curve, not a stair: the blocks are softened here, and cut again halfway up as they are drawn. */
function* soften(data: Uint8Array, w: number, h: number): Work<void> {
  const mid = new Uint8Array(data.length);
  function* pass(from: Uint8Array, to: Uint8Array, step: number, long: number, side: number, lines: number): Work<void> {
    for (let line = 0; line < lines; line++) {
      for (let k = 0; k < long; k++) {
        const o = line * side + k * step;
        const a = o - Math.min(k, 1) * step;
        const b = o + Math.min(long - 1 - k, 1) * step;
        const aa = o - Math.min(k, 2) * step;
        const bb = o + Math.min(long - 1 - k, 2) * step;
        for (let c = 0; c < 4; c++) to[o + c] = (from[aa + c] + from[bb + c] + 4 * (from[a + c] + from[b + c]) + 6 * from[o + c] + 8) >> 4;
      }
      if (line % 16 === 15) yield;
    }
  }
  yield* pass(data, mid, 4, w, w * 4, h);
  yield* pass(mid, data, w * 4, h, 4, w);
}

type Blocks = { inks: string[]; textures: GlTexture[]; telling: number };

function* separate(img: HTMLImageElement, count: number): Work<Blocks> {
  const k = Math.min(1, 540 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(8, Math.round(img.naturalWidth * k));
  const h = Math.max(8, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  yield;
  const px = g.getImageData(0, 0, w, h).data; // throws if it is from another site that can't be read
  const n = w * h;
  yield;

  /* flatten it into shapes: each place takes the average of whichever quarter round it is most even */
  const lab = new Float32Array(n * 3);
  for (let y = 0; y < h; y++) {
    for (let i = y * w; i < (y + 1) * w; i++) toLab(px, i * 4, lab, i * 3);
    if (y % 16 === 15) yield;
  }
  // running sums from the top corner, so the average of any square is four look-ups however large it is
  const W = w + 1;
  const sum = new Float64Array(W * (h + 1) * 4);
  for (let y = 0; y < h; y++) {
    let [l, a, b, q] = [0, 0, 0, 0];
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 3;
      const L = lab[o];
      l += L;
      a += lab[o + 1];
      b += lab[o + 2];
      q += L * L;
      const at = ((y + 1) * W + x + 1) * 4;
      const up = at - W * 4;
      sum[at] = sum[up] + l;
      sum[at + 1] = sum[up + 1] + a;
      sum[at + 2] = sum[up + 2] + b;
      sum[at + 3] = sum[up + 3] + q;
    }
    if (y % 32 === 31) yield;
  }
  const flat = new Float32Array(n * 3);
  const R = 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = Infinity;
      const o = (y * w + x) * 3;
      for (let quarter = 0; quarter < 4; quarter++) {
        const x0 = quarter & 1 ? x : Math.max(0, x - R);
        const x1 = quarter & 1 ? Math.min(w, x + R + 1) : x + 1;
        const y0 = quarter & 2 ? y : Math.max(0, y - R);
        const y1 = quarter & 2 ? Math.min(h, y + R + 1) : y + 1;
        const m = (x1 - x0) * (y1 - y0);
        const A = (y0 * W + x0) * 4;
        const B = (y0 * W + x1) * 4;
        const C = (y1 * W + x0) * 4;
        const D = (y1 * W + x1) * 4;
        const l = (sum[D] - sum[B] - sum[C] + sum[A]) / m;
        const v = (sum[D + 3] - sum[B + 3] - sum[C + 3] + sum[A + 3]) / m - l * l;
        if (v >= best) continue;
        best = v;
        flat[o] = l;
        flat[o + 1] = (sum[D + 1] - sum[B + 1] - sum[C + 1] + sum[A + 1]) / m;
        flat[o + 2] = (sum[D + 2] - sum[B + 2] - sum[C + 2] + sum[A + 2]) / m;
      }
    }
    if (y % 8 === 7) yield;
  }

  /* the inks: start as far apart as possible, then settle each among what it stands for */
  const some: number[] = [];
  const every = Math.max(1, Math.floor(n / 3600));
  for (let i = 0; i < n; i += every) some.push(i * 3);
  const far = (o: number, ink: Lab) => (flat[o] - ink[0]) ** 2 * 1.1 + ((flat[o + 1] - ink[1]) ** 2 + (flat[o + 2] - ink[2]) ** 2) * 2.6;
  const inks: Lab[] = [];
  const mid = some.reduce((s, o) => [s[0] + flat[o] / some.length, s[1] + flat[o + 1] / some.length, s[2] + flat[o + 2] / some.length] as Lab, [0, 0, 0] as Lab);
  inks.push(mid);
  while (inks.length < count + 1) {
    let [at, most] = [0, -1];
    for (const o of some) {
      const d = Math.min(...inks.map((k) => far(o, k)));
      if (d > most) [at, most] = [o, d];
    }
    inks.push([flat[at], flat[at + 1], flat[at + 2]]);
    yield;
  }
  inks.shift();
  for (let round = 0; round < 12; round++) {
    const sums = inks.map(() => [0, 0, 0, 0]);
    for (const o of some) {
      let [b, d] = [0, Infinity];
      inks.forEach((k, i) => {
        const e = far(o, k);
        if (e < d) [b, d] = [i, e];
      });
      sums[b][0] += flat[o];
      sums[b][1] += flat[o + 1];
      sums[b][2] += flat[o + 2];
      sums[b][3]++;
    }
    sums.forEach((s, i) => s[3] && (inks[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]));
    yield;
  }
  inks.sort((a, b) => b[0] - a[0]);

  /* cut the blocks, and clear away crumbs too small to print */
  let which = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let [b, d] = [0, Infinity];
    for (let j = 0; j < inks.length; j++) {
      const e = far(i * 3, inks[j]);
      if (e < d) [b, d] = [j, e];
    }
    which[i] = b;
    if (i % 4096 === 4095) yield;
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = which.slice();
    const votes = new Uint8Array(MOST);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        votes.fill(0);
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) votes[which[(y + j) * w + x + i]]++;
        let b = which[y * w + x];
        for (let j = 0; j < inks.length; j++) if (votes[j] > votes[b] && votes[j] > 4) b = j;
        next[y * w + x] = b;
      }
      if (y % 8 === 7) yield;
    }
    which = next;
  }
  /* four blocks to a texture. A pale ink runs on under the dark ones beside it, so no paper shows between */
  const near = new Uint8Array(n); // which inks are within two places, a bit for each
  const across = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) for (let X = Math.max(0, x - 2); X <= Math.min(w - 1, x + 2); X++) across[y * w + x] |= 1 << which[y * w + X];
    if (y % 16 === 15) yield;
  }
  for (let y = 0; y < h; y++) {
    for (let Y = Math.max(0, y - 2); Y <= Math.min(h - 1, y + 2); Y++) for (let x = 0; x < w; x++) near[y * w + x] |= across[Y * w + x];
    if (y % 32 === 31) yield;
  }
  const textures: GlTexture[] = [];
  for (const first of [0, 4]) {
    const data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let j = first; j < Math.min(inks.length, first + 4); j++) if (which[i] === j || (which[i] > j && near[i] & (1 << j))) data[i * 4 + (j - first)] = 255;
      if (i % 8192 === 8191) yield;
    }
    if (inks.length > first) yield* soften(data, w, h);
    textures.push({ source: { width: w, height: h, data } });
  }
  // averages are muddy, and a printer mixes clean: more colour, and the full run from pale to dark
  const [pale, dark] = [inks[0][0], inks[inks.length - 1][0]];
  const clean = inks.map(([L, a, b], i): Lab => {
    const t = pale - dark > 0.05 ? (L - dark) / (pale - dark) : 1 - i / Math.max(1, inks.length - 1);
    const to = Math.min(dark, 0.3) + t * (Math.max(pale, 0.93) - Math.min(dark, 0.3));
    const more = 1 + 0.42 * Math.min(1, Math.hypot(a, b) / 0.06);
    const light = L * 0.35 + to * 0.65;
    // yellow made darker goes to olive in the sums, and to ochre in the pot
    const hue = Math.atan2(b, a);
    const warm = Math.max(0, 1 - Math.abs(hue - 1.8) / 0.4) * Math.min(1, Math.max(0, 0.86 - light) / 0.16) * 0.24;
    const strong = Math.hypot(a, b) * more;
    return [light + warm * 0.25, strong * Math.cos(hue - warm), strong * Math.sin(hue - warm)];
  });
  // the one to lift if only one is: a strong colour that covers a fair part, but not most of it
  const cover = inks.map(() => 0);
  for (let i = 0; i < n; i++) cover[which[i]] += 1 / n;
  const worth = inks.map(([, a, b], i) => Math.hypot(a, b) * Math.min(cover[i], 0.12));
  return { inks: clean.map(fromLab), textures, telling: worth.indexOf(Math.max(...worth)) };
}

/* ------------------------------------------------------------------ printing */

const SHADER = `${GL_HEAD}
uniform sampler2D front, rear; uniform vec2 size; uniform float count, solo, soloBy;
uniform float laid[8]; uniform float lift[8]; uniform float dyes[24];
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = at * size;                                   // in page pixels
  vec3 c = vec3(.985, .982, .972) - .018 * noise(q * .9) - .012 * noise(vec2(q.x * .09, q.y * .8));
  for (int i = 0; i < 8; i++) {
    if (float(i) >= count || laid[i] <= 0.) continue;
    float n = float(i);
    vec2 off = (vec2(hash(vec2(n, 3.)), hash(vec2(n, 8.))) - .5) * 2.6;      // never quite in register
    off = mix(off * 3.2, off, smoothstep(0., 1., laid[i])) + vec2(6., -10.) * lift[i];
    vec2 uv = (q + off) / size;
    vec4 t = i < 4 ? texture(front, uv) : texture(rear, uv);
    int k = i - (i / 4) * 4;
    float m = k == 0 ? t.r : k == 1 ? t.g : k == 2 ? t.b : t.a;
    float aa = max(fwidth(m) * .8, .10);
    float shape = smoothstep(.5 - aa, .5 + aa, m);
    // rubbed on across the sheet, from a different corner each time, with a ragged edge
    float turn = n * 2.4; vec2 way = normalize(vec2(cos(turn), sin(turn)) + vec2(.5, .3));
    float along = dot(at - .5, way) / (abs(way.x) + abs(way.y)) + .5;
    vec2 w = vec2(dot(q, vec2(-way.y, way.x)), dot(q, way));                    // across the stroke, and along it
    float reach = laid[i] * 1.34 - .17 + (noise(vec2(w.x * .02, n)) - .5) * .16 + (noise(vec2(w.x * .16, w.y * .012 + n)) - .5) * .13;
    float on = smoothstep(reach + .006, reach - .006, along - .05 * (noise(q * .5) - .5));
    // grain of the block, and thinner ink where the rubbing missed
    float grain = noise(vec2(q.x * .018 + n * 4., q.y * .55 + 2.5 * noise(vec2(q.x * .012, q.y * .03 + n))));
    float swirl = noise(q * .055 + n * 3.) * .6 + noise(q * .21) * .4;
    float thin = mix(.93, .99, smoothstep(.12, .62, grain)) * mix(.95, 1., smoothstep(.2, .6, swirl));
    vec3 dye = vec3(dyes[i * 3], dyes[i * 3 + 1], dyes[i * 3 + 2]);
    float wet = smoothstep(.36, .0, reach - along) * (1. - smoothstep(.86, 1., laid[i]));
    float pool = smoothstep(.5, .62, m) * smoothstep(.98, .7, m) * .10;        // ink gathers at the edge of a cut
    dye *= 1. - .16 * wet - pool;
    float only = mix(1., abs(n - solo) < .5 ? 1. : .07, soloBy);
    c = mix(c, dye, shape * on * thin * (1. - lift[i]) * only);
  }
  ink = vec4(c, 1.);
}`;

const three = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** Any CSS colour as #rrggbb. */
function hexOf(color: string) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  return `#${[...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function Woodblock({ src, alt, width, height, count = 6, inks: given, onInks, controls = true, reveal = false, hint = true, className, ...props }: WoodblockProps) {
  const many = Math.max(3, Math.min(MOST, Math.round(count)));
  const [found, setFound] = useState<string[] | null>(null);
  const [own, setOwn] = useState<Record<number, string>>({});
  const [off, setOff] = useState<ReadonlySet<number>>(new Set());
  const [chosen, setChosen] = useState(0);
  const [plain, setPlain] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const tell = useRef(onInks);
  tell.current = onInks;
  const id = useId();

  const inks = useMemo(() => (found ?? []).map((f, i) => own[i] ?? given?.[i] ?? f), [found, own, given]);
  // other inks from outside: anything changed by hand is let go of
  const key = given?.join(" ");
  const [was, setWas] = useState(key);
  if (was !== key) {
    setWas(key);
    setOwn({});
  }

  const m = useRef({ blocks: null as Blocks | null, begun: 0, printed: false, raf: 0, last: 0, laid: new Array(MOST).fill(0) as number[], lift: new Array(MOST).fill(0) as number[], dye: null as number[] | null, solo: -1, soloBy: 0, want: { inks: [] as string[], off: new Set() as ReadonlySet<number>, solo: -1 }, calm: false, touched: false });

  const paint = useCallback(() => {
    const s = m.current;
    const v = view.current;
    if (!s.blocks || !s.dye || !canvas.current || !v) return;
    const d = Math.min(2, devicePixelRatio || 1, 1600 / Math.max(1, v.clientWidth));
    const ok = printGl({
      out: canvas.current, width: Math.round(v.clientWidth * d), height: Math.round(v.clientHeight * d), shader: SHADER,
      pictures: { front: s.blocks.textures[0], rear: s.blocks.textures[1] },
      values: { size: [v.clientWidth, v.clientHeight], count: s.blocks.inks.length, solo: s.solo, soloBy: s.soloBy, laid: s.laid, lift: s.lift, dyes: s.dye },
    });
    if (!ok) setPlain(true);
  }, []);

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf || !s.blocks) return;
    s.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      let moving = false;
      const ease = s.calm ? 1 : 1 - Math.exp(-dt * 9);
      const go = (from: number, to: number) => {
        const v = from + (to - from) * ease;
        if (Math.abs(to - v) < 0.004) return to;
        moving = true;
        return v;
      };
      const n = s.blocks!.inks.length;
      for (let i = 0; i < n; i++) {
        const k = s.begun ? Math.min(1, Math.max(0, (now - s.begun - i * NEXT) / EACH)) : s.printed ? 1 : 0;
        s.laid[i] = s.calm && s.begun ? 1 : k * k * (3 - 2 * k) * 0.55 + k * 0.45;
        if (s.begun && s.laid[i] < 1) moving = true;
        s.lift[i] = go(s.lift[i], s.want.off.has(i) ? 1 : 0);
      }
      if (s.begun && !moving) {
        s.begun = 0;
        s.printed = true;
      }
      const dye = s.want.inks.flatMap(three);
      s.dye = dye.concat(new Array(24 - dye.length).fill(0)).map((v, i) => (s.dye ? go(s.dye[i], v) : v));
      if (s.want.solo >= 0) s.solo = s.want.solo;
      s.soloBy = go(s.soloBy, s.want.solo >= 0 ? 1 : 0);
      paint();
      s.raf = moving ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [paint]);

  const printIt = useCallback(() => {
    const s = m.current;
    s.printed = false;
    s.begun = performance.now();
    run();
  }, [run]);

  /* separate it, once it is here */
  useIsoLayout(() => {
    const s = m.current;
    const i = img.current!;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let live = true;
    let ready = false;
    let seen = false;
    let started = false;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const start = () => {
      if (!ready || !seen || started) return;
      started = true;
      if (reveal && !s.calm) printIt();
      if (!hint || s.calm || reveal || s.touched) return;
      const one = s.blocks!.telling;
      const only = new Set([one]);
      timers = [
        setTimeout(() => { if (!s.touched) { setChosen(one); setOff(only); } }, 900),
        setTimeout(() => setOff((o) => (o === only ? new Set() : o)), 2700),
      ];
    };
    const cut = async () => {
      let blocks: Blocks | null = null;
      try {
        blocks = await unhurried(separate(i, many), () => live);
      } catch {
        return void (live && setPlain(true));
      }
      if (!blocks) return;
      s.blocks = blocks;
      ready = true;
      s.dye = null;
      s.printed = !reveal || s.calm;
      s.laid.fill(0);
      setFound(blocks.inks);
      tell.current?.(blocks.inks);
      start();
    };
    const wait = () => void i.decode().then(cut, () => live && setPlain(true));
    if (i.complete && i.naturalWidth) wait();
    else if (i.complete && i.src) setPlain(true);
    else i.addEventListener("load", wait, { once: true });
    const gone = () => setPlain(true);
    i.addEventListener("error", gone);
    const eye = new IntersectionObserver(([e]) => {
      seen ||= e.isIntersecting;
      start();
    }, { threshold: 0.25 });
    eye.observe(view.current!);
    const size = new ResizeObserver(() => !s.raf && paint());
    size.observe(view.current!);
    return () => {
      live = false;
      timers.forEach(clearTimeout);
      i.removeEventListener("load", wait);
      i.removeEventListener("error", gone);
      eye.disconnect();
      size.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.blocks?.textures.forEach(dropGl);
      s.blocks = null;
    };
  }, [src, many, reveal, hint, paint, printIt, run]);

  useIsoLayout(() => {
    const s = m.current;
    if (inks.length) s.want.inks = inks.map(hexOf);
    s.want.off = off;
    run();
  }, [inks, off, run]);

  const alone = (i: number) => {
    m.current.want.solo = i;
    run();
  };
  const changed = Object.keys(own).length > 0 || off.size > 0;
  const now = inks[chosen];

  return (
    <figure data-slot="moon-woodblock" className={cn("moon-woodblock", className)} data-bare={!controls || undefined} onPointerDownCapture={() => (m.current.touched = true)} onKeyDownCapture={() => (m.current.touched = true)} {...props}>
      <div ref={view} className="moon-woodblock-view" data-plain={plain || undefined} style={{ aspectRatio: `${width} / ${height}` }}>
        <img ref={img} src={src} alt={alt} width={width} height={height} decoding="async" />
        <canvas ref={canvas} aria-hidden />
      </div>
      {controls && !plain && (
        <figcaption className="moon-woodblock-foot">
          <div role="radiogroup" aria-label="Inks" className="moon-woodblock-inks" onPointerLeave={() => alone(-1)}>
            {Array.from({ length: many }, (_, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={chosen === i}
                aria-label={`Ink ${i + 1}${inks[i] ? `, ${inks[i]}` : ""}${off.has(i) ? ", lifted" : ""}`}
                tabIndex={chosen === i ? 0 : -1}
                disabled={!found}
                data-off={off.has(i) || undefined}
                style={{ "--moon-woodblock-ink": inks[i] ?? "var(--border)" } as React.CSSProperties}
                onClick={() => setChosen(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && alone(i)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && alone(i)}
                onBlur={() => alone(-1)}
                onKeyDown={(e) => {
                  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                  if (!by) return;
                  e.preventDefault();
                  const to = (i + by + many) % many;
                  setChosen(to);
                  (e.currentTarget.parentElement!.children[to] as HTMLElement).focus();
                }}
              />
            ))}
          </div>
          <div className="moon-woodblock-acts">
            <label className="moon-woodblock-change" htmlFor={id}>
              <input id={id} type="color" value={now ? hexOfSafe(now) : "#000000"} disabled={!found} onChange={(e) => setOwn((o) => ({ ...o, [chosen]: e.target.value }))} />
              <span>Change</span>
            </label>
            <button
              type="button"
              disabled={!found}
              aria-pressed={off.has(chosen)}
              onClick={() => setOff((o) => { const n = new Set(o); if (!n.delete(chosen)) n.add(chosen); return n; })}
            >
              {off.has(chosen) ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
              {off.has(chosen) ? "Put back" : "Lift"}
            </button>
            <button
              type="button"
              disabled={!found}
              onClick={() => {
                setOwn({});
                setOff(new Set());
                printIt();
              }}
            >
              <RotateCcw aria-hidden />
              {changed ? "Undo" : "Print"}
            </button>
          </div>
        </figcaption>
      )}
    </figure>
  );
}
/** For the colour field, which only takes #rrggbb. */
const hexOfSafe = (c: string) => (typeof document === "undefined" ? "#000000" : hexOf(c));
