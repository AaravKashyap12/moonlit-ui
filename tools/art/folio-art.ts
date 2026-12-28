/*
 * The pictures in the Ferrow winter catalogue, drawn in code as engravings.
 *
 * Nothing here is a photograph or a trace. Each scene is a field of light and
 * dark; rules are laid across it, following the form, and swell where it is
 * dark. By day the ink is dark, so it draws the shadows. At night the paper is
 * black and the ink pale, so it draws the light instead: the same picture under
 * the same lamp, not its negative.
 */

export type Plate = "cover" | "back" | "lantern" | "table-left" | "table-right" | "blanket" | "candle" | Goods;
/** The same objects, one to a wide plate, for the carousel. */
export type Goods = "shop-lantern" | "shop-jug" | "shop-bowl" | "shop-candle" | "shop-blanket";

type Pt = readonly [number, number];
type Pen = { g: CanvasRenderingContext2D; night: boolean; W: number; H: number };

/** Page size the plates are drawn at: twice a 400 px page, 0.72 wide. */
export const PLATE_W = 800;
export const PLATE_H = 1111;

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Steady noise: the same hand every time. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const wander = (t: number, seed: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const k = f * f * (3 - 2 * f);
  return (hash(i + seed * 57) * (1 - k) + hash(i + 1 + seed * 57) * k) * 2 - 1;
};

/** Lay one swelling rule along a path. `dark(i)` is how dark the picture is there, 0–1. */
function rule({ g, night }: Pen, pts: Pt[], pitch: number, dark: (i: number) => number, seed: number, full = 0.94) {
  const n = pts.length;
  let up: Pt[] = [];
  let lo: Pt[] = [];
  const flush = () => {
    if (up.length > 1) {
      g.beginPath();
      up.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (let i = lo.length - 1; i >= 0; i--) g.lineTo(lo[i][0], lo[i][1]);
      g.closePath();
      g.fill();
    }
    up = [];
    lo = [];
  };
  for (let i = 0; i < n; i++) {
    const d = clamp(dark(i));
    const c = night ? 1 - d : d;
    let w = pitch * c * full * (1 + 0.07 * wander(i * 0.23, seed));
    if (w < 0.34) w = 0;
    if (!w) {
      flush();
      continue;
    }
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const off = 0.5 * wander(i * 0.09 + 9, seed + 3);
    const [x, y] = pts[i];
    up.push([x + nx * (off - w / 2), y + ny * (off - w / 2)]);
    lo.push([x + nx * (off + w / 2), y + ny * (off + w / 2)]);
  }
  flush();
}

/** Rules cut into a light ground: dark lines, whichever way the ink runs. */
function shade(pen: Pen, pts: Pt[], pitch: number, dark: (i: number) => number, seed: number) {
  const { g, night } = pen;
  g.save();
  if (night) g.globalCompositeOperation = "destination-out";
  rule({ ...pen, night: false }, pts, pitch, dark, seed);
  g.restore();
}

/** Solid tone: full dark or bare light, whichever the ink has to do. */
function solid({ g, night }: Pen, dark: boolean, path: () => void) {
  g.save();
  if (dark === night) g.globalCompositeOperation = "destination-out";
  g.beginPath();
  path();
  g.fill();
  g.restore();
}

/** Lift everything off inside a path, back to bare paper. */
function bare({ g }: Pen, path: () => void) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  path();
  g.fill();
  g.restore();
}

/** Rules straight across a field. */
function field(pen: Pen, x0: number, x1: number, y0: number, y1: number, pitch: number, dark: (x: number, y: number) => number, bend: (x: number, y: number) => number = () => 0, seed = 1) {
  const step = 6;
  let n = 0;
  for (let y = y0; y <= y1; y += pitch) {
    const pts: Pt[] = [];
    for (let x = x0; x <= x1 + step; x += step) pts.push([x, y + bend(x, y)]);
    rule(pen, pts, pitch, (i) => dark(pts[i][0], pts[i][1]), seed + n++);
  }
}

/* ---------------------------------------------------------------- outside */

const MOON = { x: 0.37, y: 0.325, r: 0.165 };

/** The land runs round the back: x is measured across both covers, the spine at 0. */
const ridge = (x: number) => 736 - 34 * Math.sin(x / 330 + 0.4) - 15 * Math.sin(x / 121 + 2) + x * 0.02;
const near = (x: number) => 800 + 24 * Math.sin(x / 390 + 2.5) + 7 * Math.sin(x / 97);

function tree(pen: Pen, x: number, y: number, h: number, lean: number, seed: number) {
  const { g } = pen;
  let n = seed * 100;
  const limbs: { a: Pt; b: Pt; c: Pt; w0: number; w1: number }[] = [];
  const grow = (px: number, py: number, ang: number, len: number, w: number, depth: number) => {
    const bend = (hash(n++) - 0.5) * 0.35;
    const ex = px + Math.cos(ang + bend) * len;
    const ey = py + Math.sin(ang + bend) * len;
    limbs.push({ a: [px, py], b: [px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5], c: [ex, ey], w0: w, w1: w * 0.66 });
    if (depth === 0 || w < 0.5) return;
    const kids = depth > 4 ? 2 : 2 + (hash(n++) > 0.55 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const side = k % 2 ? 1 : -1;
      const spread = 0.24 + hash(n++) * 0.42;
      grow(ex, ey, ang + bend + side * spread - (ang + Math.PI / 2) * 0.12, len * (0.68 + hash(n++) * 0.18), w * 0.64, depth - 1);
    }
  };
  grow(x, y, -Math.PI / 2 + lean, h * 0.27, h * 0.032, 7);
  g.save();
  if (pen.night) g.globalCompositeOperation = "destination-out";
  g.strokeStyle = g.fillStyle;
  g.lineCap = "round";
  for (const l of limbs) {
    g.lineWidth = Math.max(0.8, (l.w0 + l.w1) / 2);
    g.beginPath();
    g.moveTo(l.a[0], l.a[1]);
    g.quadraticCurveTo(l.b[0], l.b[1], l.c[0], l.c[1]);
    g.stroke();
  }
  g.restore();
}

/** Night over snow. `at` is where this cover starts, measured from the spine. */
function outside(pen: Pen, at: number, front: boolean) {
  const { g, W, H } = pen;
  const mx = MOON.x * W;
  const my = MOON.y * H;
  const mr = MOON.r * W;
  // the sky: darkest away from the moon and the snow
  field(
    pen, 0, W, 2, 860, 6.4,
    (x, y) => {
      const d = Math.hypot(x + at - mx, y - my) - mr;
      const halo = 0.5 * Math.exp(-Math.max(0, d) / 74) + 0.22 * Math.exp(-Math.max(0, d) / 240);
      const low = 0.34 * smooth(330, 0, ridge(x + at) - y);
      return clamp((pen.night ? 0.945 : 1.02) - halo - low, 0.16, 1);
    },
    (x) => 1.4 * Math.sin((x + at) / 160),
    3,
  );
  // flakes: bare in the sky, all sizes, thinning towards the moon
  for (let i = 0; i < 150; i++) {
    const x = hash(i + (front ? 11 : 811)) * W;
    const y = hash(i * 3.1 + (front ? 5 : 505)) * 800;
    const r = 0.8 + 2.6 * hash(i * 7.7) ** 3;
    if (front && Math.hypot(x - mx, y - my) < mr + 26) continue;
    solid(pen, false, () => g.arc(x, y, r, 0, 7));
  }
  const land = (f: (x: number) => number) => () => {
    g.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 8) g.lineTo(x, f(x + at));
    g.lineTo(W + 10, H + 10);
    g.closePath();
  };
  // far woods along the ridge
  for (let i = 0; i < 64; i++) {
    const x = -20 + (i / 63) * (W + 40);
    const u = x + at;
    const thick = smooth(-0.2, 0.7, Math.sin(u / 210 + 1.1));
    if (thick < 0.08) continue;
    const h = (20 + 34 * hash(i * 5.3 + at)) * thick;
    const y = ridge(u) + 5;
    solid(pen, true, () => {
      g.moveTo(x - h * 0.17, y);
      for (let k = 0; k <= 4; k++) {
        const t = k / 4;
        g.lineTo(x - h * 0.17 * (1 - t) - (k < 4 ? h * 0.05 * (k % 2) : 0), y - h * t);
      }
      for (let k = 4; k >= 0; k--) g.lineTo(x + h * 0.17 * (1 - k / 4) + (k < 4 ? h * 0.05 * (k % 2) : 0), y - h * (k / 4));
      g.closePath();
    });
  }
  // far snow, shaded where it turns from the moon
  solid(pen, false, land(ridge));
  g.save();
  g.beginPath();
  land(ridge)();
  g.clip();
  for (let k = 0; k < 30; k++) {
    const pts: Pt[] = [];
    for (let x = -10; x <= W + 10; x += 7) pts.push([x, ridge(x + at) + 5 + k * 6.6 + k * k * 0.05]);
    shade(pen, pts, 6.4, (i) => {
      const u = pts[i][0] + at;
      const slope = (ridge(u + 10) - ridge(u - 10)) / 20;
      return clamp(0.12 + slope * 2.3 + 0.2 * smooth(90, 0, near(u) - pts[i][1]) - k * 0.004, 0, 0.62) * (k ? 1 : 0.6);
    }, 200 + k);
  }
  g.restore();

  if (front) {
    // the house, with a lamp on in it
    const x = 604;
    const y = ridge(x) + 16;
    solid(pen, true, () => {
      g.moveTo(x - 38, y);
      g.lineTo(x - 38, y - 34);
      g.lineTo(x - 8, y - 62);
      g.lineTo(x + 22, y - 34);
      g.lineTo(x + 58, y - 34);
      g.lineTo(x + 58, y);
      g.closePath();
    });
    solid(pen, false, () => {
      // snow on the roof
      g.moveTo(x - 45, y - 32);
      g.lineTo(x - 8, y - 68);
      g.lineTo(x + 50, y - 68);
      g.lineTo(x + 66, y - 32);
      g.lineTo(x + 22, y - 34);
      g.lineTo(x - 8, y - 61);
      g.lineTo(x - 41, y - 29);
      g.closePath();
    });
    solid(pen, true, () => g.rect(x + 30, y - 84, 9, 19));
    solid(pen, false, () => g.rect(x + 28.5, y - 86, 12, 4));
    solid(pen, false, () => {
      g.rect(x - 16, y - 30, 7, 9);
      g.rect(x - 7, y - 30, 7, 9);
      g.rect(x - 16, y - 19, 7, 9);
      g.rect(x - 7, y - 19, 7, 9);
    });
    tree(pen, x + 104, ridge(x + 104) + 14, 250, 0.05, 4);
    tree(pen, x - 92, ridge(x - 92) + 12, 104, -0.06, 9);
  } else {
    tree(pen, 250, ridge(250 + at) + 14, 210, -0.05, 12);
    tree(pen, 318, ridge(318 + at) + 12, 120, 0.08, 15);
  }

  // near snow: left almost bare, for the title
  solid(pen, false, land(near));
  g.save();
  g.beginPath();
  land(near)();
  g.clip();
  for (let k = 0; k < 4; k++) {
    const pts: Pt[] = [];
    for (let x = -10; x <= W + 10; x += 7) pts.push([x, near(x + at) + 3 + k * 6.8]);
    shade(pen, pts, 6.4, (i) => {
      const u = pts[i][0] + at;
      const slope = (near(u + 10) - near(u - 10)) / 20;
      return clamp(0.2 + slope * 2.4 - k * 0.1, 0, 0.6);
    }, 300 + k);
  }
  g.restore();
  // tracks up to the door
  if (front)
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const x = 742 - 150 * Math.pow(t, 0.8) + 34 * Math.sin(t * 4.2) + (i % 2 ? 5 : -5) * (1.1 - t);
      const y = 1092 - 338 * Math.pow(t, 0.72);
      const s = 5.4 * (1.12 - t);
      if (y < near(x) && y > near(x) - 14) continue;
      solid(pen, true, () => g.ellipse(x, y, s, s * 0.42, -0.35, 0, 7));
    }
}

/* ----------------------------------------------------------------- inside */

/** The lantern hangs exactly behind the window in the cover. */
function lantern(pen: Pen, { cx = MOON.x * pen.W, cy = MOON.y * pen.H, R = 0.262 * pen.W, base = 770 } = {}) {
  const { g, W } = pen;
  const glow = (x: number, y: number) => {
    const d = Math.hypot(x - cx, (y - cy) * 1.02) - R;
    return 0.46 * Math.exp(-Math.max(0, d) / 60) + 0.34 * Math.exp(-Math.max(0, d) / 210);
  };
  // the room
  field(pen, 0, W, 2, base, 6.4, (x, y) => clamp((pen.night ? 0.95 : 1.0) - glow(x, y) - 0.1 * smooth(500, 760, y), 0.1, 1), (x, y) => 1.2 * Math.sin(x / 140 + y / 90), 40);
  // the cord, from the top of the page
  solid(pen, false, () => g.rect(cx - 3.4, -2, 6.8, cy - R + 6));
  solid(pen, true, () => g.rect(cx - 1.5, -2, 3, cy - R + 4));
  // the globe: paper over wire hoops
  const e = 0.13;
  bare(pen, () => g.arc(cx, cy, R, 0, 7));
  if (pen.night) solid(pen, false, () => g.arc(cx, cy, R, 0, 7));
  const hoops = 27;
  for (let k = 0; k < hoops; k++) {
    const t = (k + 0.5) / hoops;
    const a = Math.PI * t;
    const y0 = cy - Math.cos(a) * R * 0.985;
    const r = Math.sin(a) * R * 0.992;
    const wob = 1 + 0.004 * wander(k * 1.7, 8);
    const pts: Pt[] = [];
    for (let i = 0; i <= 80; i++) {
      const q = -Math.PI / 2 + (i / 80) * Math.PI;
      pts.push([cx + Math.sin(q) * r * wob, y0 + Math.cos(q) * r * e]);
    }
    const pitch = (Math.PI * R * Math.sin(a)) / hoops;
    const dark = (i: number, below: number) => {
      const q = -Math.PI / 2 + (i / 80) * Math.PI;
      const nx = Math.sin(q) * Math.sin(a);
      const ny = -Math.cos(a);
      const rimlight = Math.pow(Math.abs(nx * nx + ny * ny), 2.4); // paper seen edge on is dimmer
      return clamp(0.05 + below + 0.2 * rimlight + 0.26 * smooth(0.1, 1.1, nx * 0.7 + ny * 0.75));
    };
    // wire: a firm line; the paper sags away under it, so each bay is shaded at its top
    shade(pen, pts, 7.4, (i) => clamp(dark(i, 0.16)), 500 + k);
    for (const [f, below] of [[0.32, 0.0], [0.64, -0.04]] as const) {
      const pp = pts.map(([x, y]) => [cx + (x - cx) * (1 + (Math.cos(a) * f * 3.1) / hoops / Math.max(0.2, Math.sin(a))), y + pitch * f] as Pt);
      shade(pen, pp, 5, (i) => clamp(dark(i, below) - 0.16), 540 + k);
    }
  }
  // collars
  for (const s of [-1, 1]) {
    const y = cy + s * R * 0.985;
    solid(pen, true, () => g.ellipse(cx, y, R * 0.19, R * 0.04, 0, 0, 7));
    solid(pen, false, () => g.ellipse(cx, y - 2, R * 0.15, R * 0.022, 0, 0, 7));
  }
}

type Profile = Pt[]; // [height 0–1 from the top, radius], in object units

/** Smooth a hand-set profile. */
function profile(p: Profile, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * p[p.length - 1][0];
    let k = 0;
    while (k < p.length - 2 && p[k + 1][0] < t) k++;
    const [t0, r0] = p[k];
    const [t1, r1] = p[k + 1];
    const m = (j: number) => {
      const a = p[Math.max(0, j - 1)];
      const b = p[Math.min(p.length - 1, j + 1)];
      return (b[1] - a[1]) / (b[0] - a[0] || 1);
    };
    const h = t1 - t0 || 1;
    const u = (t - t0) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    out.push([t, (2 * u3 - 3 * u2 + 1) * r0 + (u3 - 2 * u2 + u) * h * m(k) + (-2 * u3 + 3 * u2) * r1 + (u3 - u2) * h * m(k + 1)]);
  }
  return out;
}

/** A thing turned on a wheel or a lathe, lit from high on the left. */
function turned(pen: Pen, cx: number, foot: number, size: number, shape: Profile, o: { open?: boolean; glaze?: number; pitch?: number; e?: number } = {}) {
  const { g } = pen;
  const { open = true, glaze = 0, pitch = 6, e = 0.17 } = o;
  const tall = shape[shape.length - 1][0] * size;
  const n = Math.max(6, Math.round(tall / pitch));
  const p = profile(shape, n);
  const top = foot - tall;
  const out = () => {
    g.moveTo(cx - p[0][1] * size, top);
    p.forEach(([t, r]) => g.lineTo(cx - r * size, top + t * size));
    const rb = p[n - 1][1] * size;
    g.ellipse(cx, foot, rb, rb * e, 0, Math.PI, 0, true);
    for (let i = n - 1; i >= 0; i--) g.lineTo(cx + p[i][1] * size, top + p[i][0] * size);
    const rt = p[0][1] * size;
    g.ellipse(cx, top, rt, rt * e, 0, 0, Math.PI, true);
    g.closePath();
  };
  // the cast shadow, along the table to the right
  bare(pen, out);
  g.save();
  g.beginPath();
  out();
  g.clip();
  for (let k = 0; k < n + 6; k++) {
    const i0 = Math.min(k, n - 1);
    const [t, r] = p[i0];
    const [ta, ra] = p[Math.max(0, i0 - 1)];
    const [tb, rb] = p[Math.min(n - 1, i0 + 1)];
    const slope = (rb - ra) / (tb - ta || 1);
    const l = Math.hypot(1, slope);
    const nr = 1 / l;
    const ny = -slope / l;
    const pts: Pt[] = [];
    const M = 56;
    for (let i = 0; i <= M; i++) {
      const q = -Math.PI / 2 + (i / M) * Math.PI;
      pts.push([cx + Math.sin(q) * r * size, top + t * size + Math.max(0, k - n + 1) * pitch + Math.cos(q) * r * size * e]);
    }
    rule(pen, pts, pitch, (i) => {
      const q = -Math.PI / 2 + (i / M) * Math.PI;
      const nx = Math.sin(q) * nr;
      const nz = Math.cos(q) * nr;
      const lit = clamp(-0.56 * nx - 0.5 * ny + 0.66 * nz);
      const bounce = 0.2 * smooth(0.55, 1, nx); // light back off the table
      const shine = glaze * Math.exp(-(((nx + 0.42) / 0.09) ** 2)) * smooth(0.02, 0.2, t / shape[shape.length - 1][0]);
      return clamp(1.02 - 1.14 * lit - bounce - shine, 0.0, 0.96);
    }, k * 7 + cx);
  }
  g.restore();
  // edges: a firm line where it turns from the light, a hair where it meets it
  const side = (s: number) => p.map(([t, r]) => [cx + s * r * size, top + t * size] as Pt);
  const base: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const q = -Math.PI / 2 + (i / 40) * Math.PI;
    base.push([cx + Math.sin(q) * p[n - 1][1] * size, foot + Math.cos(q) * p[n - 1][1] * size * e]);
  }
  const day = { ...pen, night: false };
  rule(day, side(-1), 2, () => 0.75, 1);
  rule(day, side(1), 2.4, () => 1, 2);
  if (!pen.night) rule(day, base, 3, (i) => 0.5 + 0.5 * (i / 40), 3);
  const rt = p[0][1] * size;
  if (open) {
    const mouth = () => g.ellipse(cx, top, rt, rt * e, 0, 0, 7);
    bare(pen, mouth);
    g.save();
    g.beginPath();
    mouth();
    g.clip();
    // inside: the far wall takes the light on the right
    for (let y = top - rt * e; y < top + rt * e; y += pitch * 0.72) {
      const pts: Pt[] = [];
      for (let x = cx - rt; x <= cx + rt; x += 5) pts.push([x, y + 0.02 * (x - cx)]);
      rule(pen, pts, pitch * 0.72, (i) => clamp(0.9 - 0.62 * smooth(-0.3, 1, (pts[i][0] - cx) / rt) - 0.22 * smooth(-1, 1, (y - top) / (rt * e))), y);
    }
    g.restore();
    g.save();
    g.lineWidth = 3.6;
    // the lip catches light
    if (pen.night) g.strokeStyle = g.fillStyle;
    else g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.ellipse(cx, top, rt - 2, rt * e - 1.4, 0, 0, 7);
    g.stroke();
    g.restore();
    if (!pen.night) {
      g.save();
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 1.3;
      g.beginPath();
      g.ellipse(cx, top, rt, rt * e, 0, 0, 7);
      g.stroke();
      g.restore();
    }
  }
}

type Thing = { x: number; foot: number; r: number; len: number };

/** How deep in its shade a point of the table is. */
const inShade = (o: Thing, x: number, y: number) => {
  const dx = x - o.x - o.r * 0.12;
  const u = dx > 0 ? dx / (o.r * 0.95 + o.len) : dx / (o.r * 1.02);
  const v = (y - o.foot - o.r * 0.02) / (o.r * 0.24);
  return smooth(1, 0.35, Math.hypot(u, v)) * (1 - 0.5 * clamp(u));
};

/** The table top: by day, only the shade on it; by night, only the light. */
function ground(pen: Pen, things: Thing[], y0: number, y1: number, lit: (x: number, y: number) => number) {
  field(
    pen, 0, pen.W, y0, y1, 6,
    (x, y) => {
      let s = 0;
      for (const t of things) s = Math.max(s, inShade(t, x, y));
      return pen.night ? 1 - lit(x, y) * (1 - s) : 0.74 * s;
    },
    undefined,
    700,
  );
}

const JUG: Profile = [[0, 0.16], [0.06, 0.145], [0.2, 0.135], [0.36, 0.19], [0.56, 0.295], [0.74, 0.32], [0.9, 0.27], [1, 0.2]];
const BOWL: Profile = [[0, 0.98], [0.12, 0.965], [0.34, 0.87], [0.56, 0.66], [0.72, 0.42], [0.79, 0.32], [0.86, 0.31]];
const STICK: Profile = [[0, 0.17], [0.05, 0.18], [0.1, 0.1], [0.16, 0.062], [0.34, 0.058], [0.42, 0.105], [0.47, 0.11], [0.53, 0.06], [0.74, 0.066], [0.86, 0.12], [0.94, 0.3], [1, 0.33]];
const TAPER: Profile = [[0, 0.05], [0.04, 0.066], [0.5, 0.07], [1, 0.074]];
const BEAKER: Profile = [[0, 0.36], [0.1, 0.345], [0.5, 0.325], [0.86, 0.3], [0.96, 0.27], [1, 0.25]];
const BOTTLE: Profile = [[0, 0.072], [0.03, 0.076], [0.07, 0.056], [0.3, 0.054], [0.42, 0.085], [0.52, 0.17], [0.62, 0.2], [0.8, 0.2], [0.95, 0.19], [1, 0.165]];
const PLATE: Profile = [[0, 0.99], [0.03, 0.97], [0.1, 0.78], [0.15, 0.5], [0.19, 0.46]];

function flame(pen: Pen, x: number, y: number, s: number) {
  const { g } = pen;
  const shape = (k: number) => () => {
    g.moveTo(x, y - 62 * s * k);
    g.bezierCurveTo(x + 5 * s * k, y - 44 * s * k, x + 13 * s * k, y - 28 * s * k, x + 11 * s * k, y - 14 * s * k);
    g.bezierCurveTo(x + 9 * s * k, y - 2 * s, x - 9 * s * k, y - 2 * s, x - 11 * s * k, y - 14 * s * k);
    g.bezierCurveTo(x - 12 * s * k, y - 28 * s * k, x - 4 * s * k, y - 42 * s * k, x, y - 62 * s * k);
    g.closePath();
  };
  // rays: short rules thrown off all round
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + 0.08;
    const r0 = (54 + 8 * hash(i * 3)) * s;
    const r1 = r0 + (26 + 46 * hash(i * 9 + 2)) * s;
    const pts: Pt[] = [];
    for (let k = 0; k <= 8; k++) {
      const r = r0 + ((r1 - r0) * k) / 8;
      pts.push([x + Math.cos(a) * r, y - 30 * s + Math.sin(a) * r]);
    }
    if (Math.sin(a) > 0.72) continue;
    rule({ ...pen, night: false }, pts, 2.6 * s, (k) => Math.sin((k / 8) * Math.PI) * 0.8, i + 80);
  }
  if (pen.night) solid(pen, false, shape(1));
  else {
    bare(pen, shape(1.02));
    g.save();
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 1.8 * s;
    g.beginPath();
    shape(1)();
    g.stroke();
    g.restore();
  }
  solid(pen, true, () => g.ellipse(x, y - 8 * s, 3.4 * s, 7 * s, 0, 0, 7));
}

/** One long table across both middle pages. The bowl sits on the stitches. */
function table(pen: Pen, at: number) {
  const { W } = pen;
  const X = (x: number) => x - at; // measured across the spread: 0…1600, spine at 800
  const foot = 724;
  const things: Thing[] = [
    { x: X(170), foot: foot - 8, r: 78, len: 190 },
    { x: X(452), foot: foot + 16, r: 54, len: 110 },
    { x: X(800), foot: foot + 6, r: 74, len: 270 },
    { x: X(1176), foot: foot + 10, r: 84, len: 120 },
    { x: X(1420), foot: foot - 6, r: 68, len: 190 },
  ];
  const line: Pt[] = [];
  for (let x = -10; x <= W + 10; x += 8) line.push([x, 640]);
  rule({ ...pen, night: false }, line, 2.2, () => 0.8, 3);
  ground(pen, things, 646, 806, (x, y) => {
    const u = (x + at - 760) / 900;
    return 0.34 * smooth(1, 0.1, Math.hypot(u, (y - 700) / 108));
  });
  turned(pen, X(170), foot - 8, 380, JUG, { glaze: 0.5 });
  turned(pen, X(452), foot + 16, 210, BEAKER);
  turned(pen, X(800), foot + 6, 232, BOWL, { glaze: 0.35 });
  turned(pen, X(1176), foot + 10, 250, STICK, { open: false, glaze: 0.55, pitch: 5 });
  turned(pen, X(1176), foot + 10 - 250, 236, TAPER, { open: false, pitch: 6 });
  flame(pen, X(1176), foot + 10 - 250 - 240, 1.15);
  turned(pen, X(1420), foot - 6, 400, BOTTLE, { glaze: 0.6 });
}

/** A blanket, close to: knitted rows, each stitch a pair of leaning strokes, with a snow pattern worked in. */
function blanket(pen: Pen) {
  const { W, H } = pen;
  const sw = 20;
  const sh = 15;
  const cols = Math.round(W / sw);
  const rows = Math.ceil(H / sh) + 1;
  const star = (c: number, r: number) => {
    // the eight-petalled winter star, with a small diamond between
    const x = Math.abs((((c % 20) + 20) % 20) - 10);
    const y = Math.abs((((r % 24) + 24) % 24) - 12);
    const a = Math.max(x, y);
    const b = Math.min(x, y);
    if (b >= 1 && b <= 4 && a - b >= 1 && a - b <= 4) return true;
    return 10 - x + (12 - y) <= 2;
  };
  for (let r = -1; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * sw + sw / 2;
      const y = r * sh + 6 * Math.sin(c / 7 + 0.5) + 3 * Math.sin(c / 2.7);
      const fold = 0.5 + 0.5 * Math.sin(c / 7 + 0.5 + 0.9);
      const worked = star(c, r - 3);
      const base = worked ? 0.92 : 0.17;
      for (const s of [-1, 1]) {
        // one leg of the stitch: a leaning grain, shaded with three short rules
        for (let k = 0; k < 4; k++) {
          const pts: Pt[] = [];
          const off = (k - 1.5) * 2.35;
          for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            pts.push([x + s * (sw * 0.46 - t * sw * 0.36) + off * 0.86, y + t * sh * 1.12 + s * off * 0.42]);
          }
          rule(pen, pts, 2.8, (i) => {
            const t = i / 10;
            const round = Math.sin(clamp(t, 0.02, 0.98) * Math.PI);
            const d = base + 0.32 * smooth(0, 3, k) * (worked ? 0.1 : 1) + 0.2 * fold - 0.1;
            return pen.night ? 1 - (1 - clamp(d, 0, 0.9)) * Math.pow(round, 0.4) : clamp(d) * Math.pow(round, 0.4);
          }, r * 31 + c * 7 + k + s);
        }
      }
    }
}

/** For the invitation: one candle, large. */
function candle(pen: Pen) {
  const { W } = pen;
  const x = W * 0.5;
  const foot = 1000;
  ground(pen, [{ x, foot, r: 116, len: 170 }], 950, 1064, (u, y) => 0.36 * smooth(1, 0.1, Math.hypot((u - x) / 420, (y - foot) / 66)));
  turned(pen, x, foot, 330, STICK, { open: false, glaze: 0.55, pitch: 5.4, e: 0.15 });
  // short enough that the light clears the top edge
  turned(pen, x, foot - 330, 306, TAPER, { open: false, pitch: 6.4 });
  flame(pen, x, foot - 330 - 314, 1.9);
}

/** One thing on a table, in the middle of a wide plate. */
function alone(pen: Pen, r: number, put: (x: number, foot: number) => void) {
  const { W, H } = pen;
  const x = W * 0.5;
  const foot = 596;
  const line: Pt[] = [];
  for (let k = -10; k <= W + 10; k += 8) line.push([k, 498]);
  rule({ ...pen, night: false }, line, 2.2, () => 0.8, 3);
  ground(pen, [{ x, foot, r, len: 210 }], 504, H - 2, (u, y) => 0.34 * smooth(1, 0.1, Math.hypot((u - x) / 520, (y - foot) / 104)));
  put(x, foot);
}

const scenes: Record<Plate, (pen: Pen) => void> = {
  cover: (p) => outside(p, 0, true),
  back: (p) => outside(p, -PLATE_W, false),
  lantern,
  "table-left": (p) => table(p, 0),
  "table-right": (p) => table(p, PLATE_W),
  blanket,
  candle,
  "shop-lantern": (p) => lantern(p, { cx: p.W * 0.5, cy: 322, R: 196, base: p.H + 6 }),
  "shop-jug": (p) => alone(p, 92, (x, foot) => turned(p, x, foot, 448, JUG, { glaze: 0.5 })),
  "shop-bowl": (p) => alone(p, 108, (x, foot) => turned(p, x, foot, 330, BOWL, { glaze: 0.35 })),
  "shop-candle": (p) =>
    alone(p, 84, (x, foot) => {
      turned(p, x, foot, 246, STICK, { open: false, glaze: 0.55, pitch: 5 });
      turned(p, x, foot - 246, 158, TAPER, { open: false, pitch: 6 });
      flame(p, x, foot - 246 - 162, 1);
    }),
  "shop-blanket": blanket,
};

const drawn = new Map<string, Promise<string>>();

/** Draw a plate once and hand back an address for it. In the browser only. */
export function plate(name: Plate, night: boolean): Promise<string> {
  const key = `${name}-${night}`;
  let p = drawn.get(key);
  if (!p) {
    p = new Promise((done) => {
      const c = document.createElement("canvas");
      const [W, H] = name.startsWith("shop-") ? [1120, 700] : [PLATE_W, PLATE_H];
      c.width = W;
      c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.fillStyle = night ? "#e4e0d8" : "#292421";
      scenes[name]({ g, night, W, H });
      c.toBlob((b) => done(b ? URL.createObjectURL(b) : ""));
    });
    drawn.set(key, p);
  }
  return p;
}
