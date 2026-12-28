/*
 * Everyone at Northfield Studio, from behind.
 *
 * Nobody there likes having their picture taken, so these were done while they
 * were looking at something else. One lamp, high on the left; hair and wool are
 * a needle's work over the stipple.
 */

import { clamp, fbm, mix, noise, seeded, smooth, type Pen, type Plate, type Tone } from "./prints-ink";

export type Head = "ada" | "kofi" | "mei" | "ravi" | "sara" | "ines";
export const HEADS: Head[] = ["ines", "kofi", "mei", "ravi", "sara", "ada"];

type Pt = [number, number];
type Path = (g: Pen) => void;

/** A smooth closed outline through points. */
const outline =
  (pts: Pt[], close = true): Path =>
  (g) => {
    const n = pts.length;
    const at = (i: number) => pts[close ? (i + n) % n : clamp(i, 0, n - 1)];
    g.beginPath();
    g.moveTo(...at(0));
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  };
const fill =
  (path: Path): Path =>
  (g) => {
    path(g);
    g.fill();
  };

/** Half the width of a skull at each height: round over the crown, widest above the ears, drawn in to the nape. */
const skull = (top: number, wide: number, half: number, foot: number, nape: number) => (v: number) =>
  v < wide ? half * Math.sqrt(Math.max(0, 1 - ((wide - v) / (wide - top)) ** 2.15)) : mix(half, nape, clamp((v - wide) / (foot - wide)) ** 1.9);
/** The outline of one. */
const round =
  (half: (v: number) => number, top: number, foot: number, x = 0.5): Path =>
  (g) => {
    g.beginPath();
    const n = 60;
    const y = (i: number) => mix(top, foot, 0.5 - 0.5 * Math.cos((i / n) * Math.PI));
    for (let i = 0; i <= n; i++) g.lineTo(x - half(y(i)), y(i));
    g.quadraticCurveTo(x, foot + half(foot) * 0.36, x + half(foot), foot);
    for (let i = n; i >= 0; i--) g.lineTo(x + half(y(i)), y(i));
    g.closePath();
  };
/** A collar standing up at the back of a neck. */
const stand =
  (w0: number, y0: number, w1: number, y1: number): Path =>
  (g) => {
    g.beginPath();
    g.moveTo(0.5 - w0, y0);
    g.quadraticCurveTo(0.5, y0 + 0.022, 0.5 + w0, y0);
    g.quadraticCurveTo(0.5 + w0 + 0.006, mix(y0, y1, 0.5), 0.5 + w1, y1);
    g.quadraticCurveTo(0.5, y1 + 0.034, 0.5 - w1, y1);
    g.quadraticCurveTo(0.5 - w0 - 0.006, mix(y0, y1, 0.5), 0.5 - w0, y0);
    g.closePath();
  };

/** The wall behind, and the shadow a head and shoulders throw on it. */
function wall(p: Plate, shape: Path) {
  p.wash((u, v) => clamp(0.93 - 0.13 * smooth(0.1, 1.1, u * 0.7 + v * 0.5) + 0.03 * fbm(u * 3 + p.i * 7, v * 3, 3)), 0, 1, 4);
  p.shape(
    (g) => {
      g.translate(0.085, 0.035);
      fill(shape)(g);
    },
    (_, v) => 0.56 + 0.1 * smooth(0.3, 1, v),
    { blur: 0.022, alpha: 0.75 },
  );
}

/** Strands: many fine lines following one shape. `at(s, t)` is the point t along strand s. */
function strands(p: Plate, how: "ink" | "lift", n: number, at: (s: number, t: number) => Pt, width: number, keep: (s: number, t: number) => number, seed: number, strength = 1) {
  const rnd = seeded(seed);
  p[how]((g) => {
    for (let i = 0; i < n; i++) {
      const s = rnd();
      const t0 = rnd();
      const len = 0.1 + 0.32 * rnd();
      const mid = clamp(t0 + len / 2);
      if (rnd() > keep(s, mid)) continue;
      const w = width * (0.55 + rnd() * 0.8);
      const drift = (rnd() - 0.5) * 0.012;
      g.lineWidth = w;
      g.beginPath();
      for (let k = 0; k <= 8; k++) {
        const t = clamp(t0 + (len * k) / 8);
        g.lineTo(...at(clamp(s + drift * (k / 8)), t));
      }
      g.stroke();
    }
  }, strength);
}

/** Neck, from under the hair to the collar. */
function neck(p: Plate, w: number, top: number, bottom: number, skin: number, x = 0.5) {
  p.shape(
    fill(outline([[x - w * 1.02, top], [x - w * 0.94, mix(top, bottom, 0.5)], [x - w * 1.25, bottom], [x, bottom + 0.05], [x + w * 1.25, bottom], [x + w * 0.94, mix(top, bottom, 0.5)], [x + w * 1.02, top]])),
    (u, v) => {
      const a = (u - x) / w;
      // lit on the left, turning away on the right, with the two cords and the hollow between them
      const round = 0.2 * smooth(-1.05, -0.5, a) - 0.42 * smooth(0, 1.05, a) - 0.08 * Math.exp(-((a / 0.2) ** 2));
      return clamp(skin * (0.86 + round) - 0.24 * skin * smooth(top + 0.05, top, v));
    },
    { box: [x - w * 1.4, top - 0.02, x + w * 1.4, bottom + 0.08] },
  );
}

/** Ears stick out a little on either side. */
function ears(p: Plate, y: number, r: number, skin: number, h = 0.036) {
  for (const s of [-1, 1]) {
    p.shape(
      (g) => {
        g.beginPath();
        g.ellipse(0.5 + s * r, y, 0.0165, h, s * 0.16, 0, 7);
        g.fill();
      },
      (u) => clamp(skin * (s < 0 ? 1.02 : 0.62) - 0.2 * smooth(0.012, -0.006, (u - 0.5) * s - r)),
      { box: [0.5 + s * r - 0.05, y - 0.06, 0.5 + s * r + 0.05, y + 0.06] },
    );
    p.over((g) => {
      g.lineWidth = 0.0018;
      g.beginPath();
      g.ellipse(0.5 + s * (r - 0.0015), y, 0.0105, h * 0.72, s * 0.16, s > 0 ? -1.3 : Math.PI - 1.3, s > 0 ? 1.4 : Math.PI + 1.3);
      g.stroke();
    }, 0.8);
  }
}

/** Shoulders, filling the foot of the picture. */
const back = (neckW: number, y: number, slope = 0.13, wide = 0.4): Path =>
  outline([[0.5 - neckW, y], [0.5 - neckW * 1.6, y + 0.028], [0.5 - wide * 0.62, y + slope * 0.52], [0.5 - wide * 0.96, y + slope], [0.5 - wide * 1.14, y + slope + 0.13], [0.5 - wide * 1.2, 1.12], [0.5 + wide * 1.2, 1.12], [0.5 + wide * 1.14, y + slope + 0.13], [0.5 + wide * 0.96, y + slope], [0.5 + wide * 0.62, y + slope * 0.52], [0.5 + neckW * 1.6, y + 0.028], [0.5 + neckW, y]]);

/** Light on a rounded back: brightest on the left shoulder, falling away right and down. */
const cloth =
  (base: number, y: number, weave = 0.05, folds = 0.07): Tone =>
  (u, v) => {
    const top = Math.exp(-(((v - y - 0.05 - 0.45 * Math.abs(u - 0.5) ** 1.4) / 0.13) ** 2));
    const fold = fbm(u * 5 + 3, v * 2.2 + u * 1.5, 3);
    return clamp(base * (0.94 + 0.42 * smooth(0.72, 0.12, u) * (0.45 + 0.55 * top)) - 0.3 * base * smooth(0.55, 0.95, u) + folds * fold + weave * noise(u * 190, v * 190));
  };

/* ---------------------------------------------------------------- the six */

/** Ada: a great deal of hair, hoops, a striped jersey. */
function ada(p: Plate) {
  const c = { x: 0.5, y: 0.375, r: 0.262 };
  const edge = (a: number) => c.r * (1 + 0.035 * noise(a * 3.1 + 9, 2) + 0.02 * noise(a * 11, 5)) * (1 - 0.06 * Math.max(0, Math.sin(a)));
  const hair: Path = (g) => {
    g.beginPath();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      g.lineTo(c.x + Math.cos(a) * edge(a) * 1.03, c.y + Math.sin(a) * edge(a));
    }
  };
  const body = back(0.082, 0.735);
  wall(p, (g) => {
    body(g);
    g.fill();
    hair(g);
  });
  neck(p, 0.066, 0.58, 0.75, 0.42);
  p.shape(fill(body), cloth(0.86, 0.735, 0.04));
  // stripes, hung round the back
  p.shape((g) => {
    body(g);
    g.clip();
    for (let k = 0; k < 8; k++) {
      const y = 0.79 + k * 0.05;
      g.lineWidth = 0.0175;
      g.beginPath();
      for (let u = 0; u <= 1.001; u += 0.02) g.lineTo(u, y + 0.62 * Math.abs(u - 0.5) ** 2.2 + 0.004 * noise(u * 9, k));
      g.stroke();
    }
  }, (u, v) => clamp(0.1 + 0.16 * smooth(0.6, 0.1, u) + 0.04 * noise(u * 190, v * 190)));
  p.shape(fill(hair), (u, v) => {
    const [x, y] = [(u - c.x) / c.r, (v - c.y) / c.r];
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const lit = clamp(-0.62 * x - 0.62 * y + 0.42 * z);
    const curl = noise(u * 62 + 3 * noise(u * 20, v * 20), v * 62) + 0.6 * noise(u * 120, v * 120 + 4);
    return clamp(0.02 + lit * (0.17 + 0.36 * curl) + 0.05 * curl);
  });
  // curls: against the wall in ink, and catching the lamp on the near side
  const rnd = seeded(71);
  const curl = (g: Pen, x: number, y: number, r: number) => {
    g.beginPath();
    const a = rnd() * 7;
    g.arc(x, y, r, a, a + 2.4 + rnd() * 2.6);
    g.stroke();
  };
  p.ink((g) => {
    for (let i = 0; i < 620; i++) {
      const a = rnd() * Math.PI * 2;
      const e = edge(a) * (0.985 + 0.05 * rnd() ** 1.6);
      g.lineWidth = 0.0013 + rnd() * 0.0008;
      curl(g, c.x + Math.cos(a) * e * 1.03, c.y + Math.sin(a) * e, 0.004 + rnd() * 0.0055);
    }
  });
  p.lift((g) => {
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * 0.95;
      const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
      if (rnd() > clamp(-0.6 * x - 0.62 * y + 0.24)) continue;
      g.lineWidth = 0.0011;
      curl(g, c.x + x * c.r, c.y + y * c.r, 0.0035 + rnd() * 0.0045);
    }
  }, 0.75);
  p.over((g) => {
    g.lineWidth = 0.0032;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(0.5 + s * 0.105, 0.655, 0.0235, 0.027, 0, 0, 7);
      g.stroke();
    }
  });
}

/** Kofi: cropped close, faded at the neck, and a jumper somebody knitted him. */
function kofi(p: Plate) {
  const head = round(skull(0.158, 0.345, 0.157, 0.57, 0.082), 0.158, 0.57);
  const body = back(0.12, 0.7, 0.12, 0.42);
  wall(p, (g) => {
    body(g);
    g.fill();
    head(g);
  });
  const skin = 0.36;
  ears(p, 0.41, 0.163, skin);
  neck(p, 0.083, 0.5, 0.7, skin);
  p.shape(fill(head), (u, v) => {
    const x = (u - 0.5) / 0.158;
    const lit = 0.24 * Math.exp(-(((x + 0.46) / 0.5) ** 2 + ((v - 0.28) / 0.13) ** 2));
    const crop = 0.05 + lit + 0.05 * noise(u * 210, v * 210) + 0.03 * noise(u * 100, v * 100);
    // the fade: hair thins to skin over the last two inches, higher at the sides
    const line = 0.5 - 0.09 * smooth(0.55, 1, Math.abs(x));
    const bare = skin * (0.95 - 0.38 * smooth(-0.1, 1, x) + 0.12 * smooth(-0.2, -0.8, x));
    return clamp(mix(crop, bare, smooth(line - 0.055, line + 0.055, v + 0.012 * noise(u * 60, v * 60))));
  });
  // one careful line where the barber stopped
  p.ink((g) => {
    g.lineWidth = 0.0016;
    outline([[0.434, 0.557], [0.5, 0.566], [0.566, 0.557]], false)(g);
    g.stroke();
  }, 0.5);
  // the jumper: cable down the back, ribs round the neck
  p.shape(fill(body), cloth(0.62, 0.7, 0.03, 0.05));
  const roll: Path = outline([[0.383, 0.668], [0.398, 0.632], [0.5, 0.65], [0.602, 0.632], [0.617, 0.668], [0.612, 0.725], [0.5, 0.757], [0.388, 0.725]]);
  p.shape(fill(roll), (u) => clamp(0.72 - 0.34 * smooth(0.45, 0.62, u) + 0.05 * smooth(0.45, 0.39, u)));
  p.ink((g) => {
    roll(g);
    g.lineWidth = 0.0022;
    g.stroke();
    g.save();
    roll(g);
    g.clip();
    for (let i = 0; i <= 26; i++) {
      const u = 0.38 + (i / 26) * 0.24;
      const w = 1 - 0.45 * Math.abs(i / 13 - 1) ** 2;
      g.lineWidth = 0.0024 * w;
      g.beginPath();
      g.moveTo(u, 0.62);
      g.quadraticCurveTo(u + (u - 0.5) * 0.05, 0.69, u + (0.5 - u) * 0.06, 0.77);
      g.stroke();
    }
    g.restore();
  }, 0.75);
  p.ink((g) => {
    body(g);
    g.clip();
    const rnd = seeded(18);
    for (let c = -13; c <= 13; c++) {
      if (Math.abs(c) <= 1) continue;
      const u = 0.5 + c * 0.034;
      for (let v = 0.72; v < 1.02; v += 0.0118) {
        const x = u + (v - 0.86) * c * 0.004;
        const drop = 0.5 * Math.abs(u - 0.5) ** 2;
        g.lineWidth = 0.0013 + rnd() * 0.0006;
        g.beginPath();
        g.moveTo(x - 0.0068, v + drop - 0.006);
        g.lineTo(x, v + drop + 0.002);
        g.lineTo(x + 0.0068, v + drop - 0.006);
        g.stroke();
      }
    }
    // the cable
    for (let k = 0; k < 8; k++) {
      const v = 0.775 + k * 0.034;
      for (const o of [-0.012, 0, 0.012]) {
        g.lineWidth = 0.0019;
        g.beginPath();
        g.moveTo(0.5 - 0.026 + o * 0.3, v + o * 0.6);
        g.bezierCurveTo(0.5 - 0.02, v + 0.02 + o, 0.5 + 0.02, v + 0.008 + o, 0.5 + 0.026 + o * 0.3, v + 0.03 + o * 0.6);
        g.stroke();
      }
    }
  }, 0.8);
}

/** Mei: a bob cut with a ruler, and the label of her jacket. */
function mei(p: Plate) {
  const hem = 0.535;
  const half = (v: number) => (v < 0.345 ? skull(0.15, 0.345, 0.192, 1, 0)(v) : 0.192 + 0.018 * smooth(0.345, hem, v));
  const bob: Path = (g) => {
    g.beginPath();
    for (let i = 0; i <= 70; i++) {
      const v = mix(0.15, hem - 0.008, 1 - Math.cos((i / 70) * Math.PI * 0.5));
      g.lineTo(0.5 - half(v), v);
    }
    g.quadraticCurveTo(0.5, hem + 0.022, 0.71, hem - 0.008);
    for (let i = 70; i >= 0; i--) {
      const v = mix(0.15, hem - 0.008, 1 - Math.cos((i / 70) * Math.PI * 0.5));
      g.lineTo(0.5 + half(v), v);
    }
    g.closePath();
  };
  const body = back(0.098, 0.7, 0.105, 0.36);
  wall(p, (g) => {
    body(g);
    g.fill();
    bob(g);
  });
  neck(p, 0.057, 0.5, 0.7, 0.93);
  p.shape(fill(body), cloth(0.3, 0.7, 0.05, 0.05));
  // yoke seam, collar, label
  const collar = stand(0.075, 0.654, 0.102, 0.708);
  p.shape(fill(collar), (u, v) => clamp(0.42 - 0.22 * smooth(0.45, 0.6, u) + 0.04 * noise(u * 190, v * 190)));
  p.ink((g) => {
    collar(g);
    g.lineWidth = 0.0024;
    g.stroke();
  });
  p.lift((g) => {
    g.setLineDash([0.0052, 0.0038]);
    g.lineWidth = 0.0013;
    outline([[0.165, 0.835], [0.3, 0.826], [0.5, 0.832], [0.7, 0.826], [0.835, 0.835]], false)(g);
    g.stroke();
    outline([[0.165, 0.842], [0.3, 0.833], [0.5, 0.839], [0.7, 0.833], [0.835, 0.842]], false)(g);
    g.stroke();
    g.setLineDash([]);
  }, 0.7);
  p.lift((g) => g.fillRect(0.479, 0.753, 0.042, 0.021));
  p.over((g) => {
    g.lineWidth = 0.0018;
    for (const [x, y, w] of [[0.4855, 0.7605, 0.029], [0.4855, 0.7665, 0.018]]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y);
      g.stroke();
    }
  });
  p.shape(fill(bob), 0.025);
  // every hair falls from the crown and stops at the same line
  const fall = (s: number, t: number): Pt => {
    const a = Math.sin((s - 0.5) * Math.PI);
    const v = mix(0.151, hem + 0.012 - 0.018 * a * a, t ** 1.25);
    return [0.5 + a * (half(v) - 0.002), v];
  };
  // the shine goes round the head like a ring, broken where it turns away
  const ring = (s: number, t: number) => Math.exp(-(((t - 0.4 + 0.1 * Math.sin(s * Math.PI)) / 0.085) ** 2)) * (0.16 + 0.84 * Math.exp(-(((s - 0.3) / 0.2) ** 2)));
  strands(p, "lift", 3400, fall, 0.0012, (s, t) => 0.8 * ring(s, t) + 0.045, 91, 0.9);
  strands(p, "lift", 900, fall, 0.0009, (s, t) => 0.4 * smooth(0.75, 1, t) * smooth(0.7, 0.1, s) + 0.06, 92, 0.6);
  p.ink((g) => {
    // two that got away
    g.lineWidth = 0.0011;
    for (const [x, d] of [[0.297, -0.006], [0.706, 0.008]] as const) {
      g.beginPath();
      g.moveTo(x, hem - 0.05);
      g.quadraticCurveTo(x + d, hem - 0.01, x + d * 0.6, hem + 0.02);
      g.stroke();
    }
  });
}

/** Ravi: hat on indoors, as usual. */
function ravi(p: Plate) {
  const crown = skull(0.172, 0.4, 0.17, 0.42, 0.17);
  const hat = round(crown, 0.172, 0.41);
  const brim: Path = outline([[0.322, 0.392], [0.327, 0.362], [0.5, 0.384], [0.673, 0.362], [0.678, 0.392], [0.672, 0.458], [0.5, 0.484], [0.328, 0.458]]);
  const pom = { x: 0.505, y: 0.128, r: 0.062 };
  const body = back(0.13, 0.7, 0.115, 0.43);
  wall(p, (g) => {
    body(g);
    g.fill();
    hat(g);
    g.fill();
    g.beginPath();
    g.arc(pom.x, pom.y, pom.r, 0, 7);
  });
  ears(p, 0.475, 0.156, 0.56, 0.032);
  neck(p, 0.082, 0.46, 0.7, 0.56);
  // hair coming out from under it
  p.shape(fill(outline([[0.354, 0.44], [0.366, 0.53], [0.41, 0.577], [0.5, 0.59], [0.59, 0.577], [0.634, 0.53], [0.646, 0.44]])), (u, v) => clamp(0.07 + 0.12 * smooth(0.55, 0.36, u) + 0.05 * noise(u * 60, v * 60)));
  const rnd = seeded(33);
  p.ink((g) => {
    for (let i = 0; i < 95; i++) {
      const u = 0.368 + rnd() * 0.264;
      const y = 0.585 - 0.42 * (Math.abs(u - 0.5) / 0.14) ** 2 * 0.1;
      const s = rnd() > 0.5 ? 1 : -1;
      g.lineWidth = 0.0016 + rnd() * 0.0012;
      g.beginPath();
      g.moveTo(u, y - 0.03);
      g.bezierCurveTo(u + s * 0.012, y - 0.008, u - s * 0.006, y + 0.012, u + s * 0.011, y + 0.012 + rnd() * 0.013);
      g.stroke();
    }
  });
  p.shape(fill(body), cloth(0.5, 0.7, 0.025, 0.1));
  // the hood of his coat, lying down his back
  const hood: Path = (g) => {
    g.beginPath();
    g.moveTo(0.372, 0.682);
    g.quadraticCurveTo(0.5, 0.726, 0.628, 0.682);
    g.bezierCurveTo(0.69, 0.712, 0.7, 0.79, 0.64, 0.86);
    g.bezierCurveTo(0.6, 0.905, 0.54, 0.93, 0.5, 0.934);
    g.bezierCurveTo(0.46, 0.93, 0.4, 0.905, 0.36, 0.86);
    g.bezierCurveTo(0.3, 0.79, 0.31, 0.712, 0.372, 0.682);
    g.closePath();
  };
  p.shape((g) => {
    g.translate(0.012, 0.014);
    fill(hood)(g);
  }, 0.14, { blur: 0.008, alpha: 0.75 });
  p.shape(fill(hood), (u, v) => {
    const sag = 0.55 * (u - 0.5) ** 2;
    const inside = smooth(0.012, -0.012, v + sag * 0.6 - 0.752);
    const folds = 0.16 * Math.exp(-(((v + sag * 1.6 - 0.8) / 0.016) ** 2)) + 0.12 * Math.exp(-(((v + sag * 2.1 - 0.862) / 0.018) ** 2));
    return clamp(mix(0.62 - 0.32 * smooth(0.44, 0.68, u) + 0.07 * fbm(u * 7, v * 8, 2) - folds, 0.11, inside * 0.92));
  });
  p.ink((g) => {
    hood(g);
    g.lineWidth = 0.0024;
    g.stroke();
    g.lineWidth = 0.0018;
    for (const [w, y, d] of [[0.158, 0.735, 0.036], [0.15, 0.786, 0.03], [0.108, 0.852, 0.022]]) {
      g.beginPath();
      g.moveTo(0.5 - w, y);
      g.quadraticCurveTo(0.5, y + d, 0.5 + w, y);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0.5, 0.803);
    g.bezierCurveTo(0.503, 0.85, 0.498, 0.89, 0.5, 0.934);
    g.stroke();
  }, 0.8);
  // the hat: ribs up to the bobble
  const knit = (base: number, light: number) => (u: number, v: number) => {
    const x = (u - 0.5) / 0.172;
    return clamp(base + light * Math.exp(-(((x + 0.42) / 0.42) ** 2)) - base * 0.5 * smooth(0.1, 1, x) + 0.04 * noise(u * 150, v * 150));
  };
  p.shape(fill(hat), knit(0.4, 0.3));
  p.ink((g) => {
    hat(g);
    g.clip();
    for (let i = -13; i <= 13; i++) {
      const a = Math.sin((i / 13.6) * (Math.PI / 2));
      const x = (t: number) => 0.5 + a * crown(mix(0.176, 0.41, t));
      for (let k = 0; k < 24; k++) {
        const t = k / 23;
        const y = mix(0.176, 0.42, t);
        const w = 0.0062 * Math.cos((i / 14) * 1.4) * (crown(mix(0.176, 0.41, t)) / 0.17);
        g.lineWidth = 0.0016;
        g.beginPath();
        g.moveTo(x(t) - w, y - 0.0045);
        g.lineTo(x(t), y + 0.0035);
        g.lineTo(x(t) + w, y - 0.0045);
        g.stroke();
      }
    }
  }, 0.85);
  p.shape(fill(brim), knit(0.56, 0.34));
  p.ink((g) => {
    brim(g);
    g.lineWidth = 0.0024;
    g.stroke();
    g.clip();
    for (let i = -17; i <= 17; i++) {
      const a = Math.sin((i / 17.6) * (Math.PI / 2));
      const u = 0.5 + a * 0.178;
      const y = 0.383 - 0.021 * a * a;
      g.lineWidth = 0.0034 * Math.cos((i / 18) * 1.35) + 0.0006;
      g.beginPath();
      g.moveTo(u, y + 0.004);
      g.quadraticCurveTo(u + a * 0.004, y + 0.05, u - a * 0.002, y + 0.098);
      g.stroke();
    }
  }, 0.85);
  // bobble
  p.shape((g) => {
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const r = pom.r * (1 + 0.1 * noise(a * 7, 3));
      g.lineTo(pom.x + Math.cos(a) * r, pom.y + Math.sin(a) * r * 0.94);
    }
    g.fill();
  }, (u, v) => clamp(0.62 - 2.6 * (u - pom.x) - 2.2 * (v - pom.y) + 0.12 * noise(u * 90, v * 90)));
  p.ink((g) => {
    for (let i = 0; i < 420; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd());
      const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
      if (d < 0.86 && rnd() > 0.5 + 0.45 * x + 0.45 * y) continue;
      const r = pom.r * (0.78 + 0.22 * d);
      g.lineWidth = 0.0013;
      g.beginPath();
      g.moveTo(pom.x + x * r * 0.88, pom.y + y * r * 0.82);
      g.lineTo(pom.x + x * r * 1.14 + (rnd() - 0.5) * 0.006, pom.y + y * r * 1.08 + (rnd() - 0.5) * 0.006);
      g.stroke();
    }
  }, 0.9);
}

/** Sara: pinned up with the nearest pencil. */
function sara(p: Plate) {
  const head = round(skull(0.222, 0.4, 0.15, 0.572, 0.068), 0.222, 0.572);
  const bun = { x: 0.508, y: 0.222, rx: 0.094, ry: 0.078 };
  const body = back(0.088, 0.715, 0.11, 0.35);
  wall(p, (g) => {
    body(g);
    g.fill();
    head(g);
    g.fill();
    g.beginPath();
    g.ellipse(bun.x, bun.y, bun.rx, bun.ry, -0.12, 0, 7);
  });
  ears(p, 0.435, 0.149, 0.95, 0.033);
  neck(p, 0.055, 0.52, 0.715, 0.97);
  p.shape(fill(body), cloth(0.76, 0.715, 0.05, 0.14));
  p.ink((g) => {
    body(g);
    g.lineWidth = 0.0019;
    g.stroke();
  }, 0.7);
  // a linen shirt: collar, a yoke with a pleat, all of it creased
  const collar = stand(0.07, 0.666, 0.092, 0.722);
  p.shape(fill(collar), (u) => clamp(0.95 - 0.32 * smooth(0.47, 0.6, u)));
  p.ink((g) => {
    g.lineWidth = 0.0021;
    collar(g);
    g.stroke();
    g.lineWidth = 0.0016;
    outline([[0.176, 0.846], [0.32, 0.842], [0.5, 0.85], [0.68, 0.842], [0.824, 0.846]], false)(g);
    g.stroke();
    for (const x of [0.488, 0.512]) {
      g.beginPath();
      g.moveTo(x, 0.851);
      g.lineTo(x + (x - 0.5) * 0.4, 1.02);
      g.stroke();
    }
  }, 0.8);
  // hair drawn up from the neck and the temples into the knot
  p.shape(fill(head), (u, v) => clamp(0.8 - 0.42 * smooth(0.46, 0.66, u) - 0.16 * smooth(0.5, 0.58, v) - 0.1 * smooth(0.33, 0.27, v)));
  const up = (s: number, t: number): Pt => {
    const a = mix(-2.75, 2.75, s);
    const [ex, ey] = [0.5 + Math.sin(a * 0.98) * 0.147, 0.408 - Math.cos(a) * -0.172];
    const y0 = ey > 0.408 ? ey : ey;
    const [bx, by] = [bun.x + Math.sin(a) * 0.05, bun.y + 0.052];
    const m = t * t * (3 - 2 * t) * 0.25 + t * 0.75;
    const bulge = Math.sin(t * Math.PI) * 0.022 * Math.sign(Math.sin(a));
    return [mix(ex, bx, m) + bulge, mix(y0, by, m)];
  };
  strands(p, "ink", 1900, up, 0.0012, (s) => 0.24 + 0.6 * smooth(0.42, 0.92, s), 41, 0.8);
  strands(p, "lift", 520, up, 0.0011, (s) => 0.8 * smooth(0.6, 0.2, s), 42, 0.9);
  p.shape((g) => {
    g.beginPath();
    g.ellipse(bun.x, bun.y, bun.rx, bun.ry, -0.12, 0, 7);
    g.fill();
  }, (u, v) => clamp(0.84 - 2.3 * Math.max(0, u - bun.x + 0.01) - 1.9 * Math.max(0, v - bun.y) - 0.35 * smooth(0.86, 1.02, Math.hypot((u - bun.x) / bun.rx, (v - bun.y) / bun.ry))));
  // the knot winds round itself
  const rnd = seeded(8);
  const wind = (g: Pen, n: number, dark: boolean) => {
    for (let i = 0; i < n; i++) {
      const r = 0.12 + 0.88 * Math.sqrt(rnd());
      const a = rnd() * Math.PI * 2;
      if (dark ? rnd() > 0.3 + 0.35 * Math.cos(a - 0.6) + 0.25 * r : Math.cos(a - 3.8) < 0.2) continue;
      g.lineWidth = 0.0009 + rnd() * 0.0008;
      g.beginPath();
      for (let k = 0; k <= 9; k++) {
        const b = a + (k / 9) * (0.5 + 0.6 * r);
        const q = r * (1 - 0.05 * (k / 9));
        g.lineTo(bun.x + Math.cos(b - 0.12) * bun.rx * q, bun.y + Math.sin(b - 0.12) * bun.ry * q);
      }
      g.stroke();
    }
  };
  p.ink((g) => wind(g, 760, true), 0.85);
  p.lift((g) => wind(g, 170, false), 0.8);
  // what the pins missed
  p.ink((g) => {
    for (let i = 0; i < 19; i++) {
      const s = rnd() > 0.5 ? 1 : -1;
      const o = rnd() ** 0.7;
      const u = 0.5 + s * o * 0.066;
      const y = 0.598 - 0.024 * o * o;
      const l = 0.022 + rnd() * 0.05;
      g.lineWidth = 0.0009 + rnd() * 0.0005;
      g.beginPath();
      g.moveTo(u, y);
      g.bezierCurveTo(u + s * 0.006, y + l * 0.4, u - s * 0.012 * rnd(), y + l * 0.7, u + s * (0.002 + rnd() * 0.014), y + l);
      g.stroke();
    }
    for (const [a, l] of [[-2.2, 0.035], [-1.9, 0.026], [-1.1, 0.03], [-0.7, 0.022]] as const) {
      const [x, y] = [bun.x + Math.cos(a) * bun.rx, bun.y + Math.sin(a) * bun.ry];
      g.lineWidth = 0.001;
      g.beginPath();
      g.moveTo(x, y + 0.006);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y - l, x + Math.cos(a) * l * 1.3, y - l * 0.7);
      g.stroke();
    }
  });
  // the pencil, through the lot
  const [a, b]: [Pt, Pt] = [[0.352, 0.292], [0.668, 0.142]];
  const along = (t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const rod = (g: Pen, t0: number, t1: number, w: number) => {
    g.lineCap = "butt";
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(...along(t0));
    g.lineTo(...along(t1));
    g.stroke();
    g.lineCap = "round";
  };
  p.over((g) => {
    rod(g, 0.0, 0.2, 0.0165);
    rod(g, 0.8, 1, 0.0165);
  });
  p.lift((g) => {
    rod(g, 0.002, 0.2, 0.0038);
    rod(g, 0.8, 0.915, 0.0038);
    rod(g, 0.93, 0.945, 0.0165);
    // sharpened, not lately
    g.beginPath();
    g.moveTo(...along(-0.004));
    g.lineTo(...along(-0.004));
    g.stroke();
  });
  p.over((g) => {
    const [x, y] = along(0);
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.translate(x, y);
    g.rotate(d);
    g.beginPath();
    g.moveTo(0.002, -0.0082);
    g.lineTo(-0.036, -0.0012);
    g.lineTo(-0.036, 0.0012);
    g.lineTo(0.002, 0.0082);
    g.fill();
  });
  p.lift((g) => {
    const [x, y] = along(0);
    g.translate(x, y);
    g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    g.beginPath();
    g.moveTo(-0.002, -0.0056);
    g.lineTo(-0.022, -0.0022);
    g.lineTo(-0.022, 0.0022);
    g.lineTo(-0.002, 0.0056);
    g.fill();
  });
}

/** Ines: just in from outside. There is still snow on her. */
function ines(p: Plate) {
  const half = skull(0.162, 0.355, 0.156, 0.575, 0.058);
  const head = round(half, 0.162, 0.575);
  const body = back(0.11, 0.69, 0.115, 0.4);
  wall(p, (g) => {
    body(g);
    g.fill();
    head(g);
  });
  ears(p, 0.43, 0.153, 0.72, 0.032);
  neck(p, 0.066, 0.52, 0.69, 0.74);
  p.shape(fill(body), cloth(0.17, 0.69, 0.04, 0.05));
  // a scarf, twice round
  const wrap: [Path, number][] = [
    [outline([[0.368, 0.72], [0.374, 0.665], [0.44, 0.65], [0.56, 0.665], [0.632, 0.69], [0.634, 0.742], [0.56, 0.768], [0.44, 0.768]]), 0.5],
    [outline([[0.386, 0.662], [0.396, 0.618], [0.47, 0.612], [0.57, 0.628], [0.616, 0.652], [0.61, 0.696], [0.53, 0.702], [0.43, 0.694]]), 0.62],
  ];
  const rnd = seeded(64);
  for (const [path, light] of wrap) {
    p.shape(fill(path), (u, v) => clamp(light + 0.14 * smooth(0.46, 0.38, u) - 0.36 * smooth(0.46, 0.64, u) + 0.12 * fbm(u * 9, v * 26, 2) + 0.05 * noise(u * 170, v * 170) - 0.2 * Math.exp(-(((v - (light > 0.6 ? 0.692 : 0.762) - 0.05 * (u - 0.5)) / 0.012) ** 2))));
    p.ink((g) => {
      path(g);
      g.lineWidth = 0.0023;
      g.stroke();
      g.clip();
      for (let i = 0; i < 34; i++) {
        const y = 0.6 + rnd() * 0.18;
        const x = 0.37 + rnd() * 0.2;
        g.lineWidth = 0.0009 + rnd() * 0.0007;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 0.05, y + 0.012, x + 0.07 + rnd() * 0.06, y + 0.016 + rnd() * 0.008);
        g.stroke();
      }
    }, 0.75);
  }
  p.shape(fill(head), (u) => clamp(0.04 + 0.06 * Math.exp(-(((u - 0.42) / 0.05) ** 2))));
  // parted down the middle and drawn down to the plait
  for (const side of [-1, 1]) {
    const draw = (s: number, t: number): Pt => {
      const a = Math.sin((s * Math.PI) / 2);
      const v = mix(0.166 + 0.03 * (1 - a), 0.585, t ** 1.12);
      // over the crown each hair keeps its place round the head; below the ears they are all pulled in
      return [0.5 + side * (0.003 + a * (half(Math.min(v, 0.575)) - 0.005) * (1 - 0.6 * smooth(0.42, 0.59, v) * (1 - 0.3 * a))), v];
    };
    strands(p, "lift", side < 0 ? 2000 : 1300, draw, 0.0011, (s, t) => (side < 0 ? 0.72 : 0.26) * Math.exp(-(((t - 0.34 - 0.06 * s) / 0.13) ** 2)) * (0.3 + 0.7 * Math.exp(-(((s - 0.5) / 0.3) ** 2))) + 0.075, 55 + side, 0.85);
  }
  p.lift((g) => {
    g.lineWidth = 0.0021;
    g.beginPath();
    g.moveTo(0.5, 0.164);
    g.bezierCurveTo(0.502, 0.24, 0.498, 0.32, 0.5, 0.43);
    g.stroke();
  }, 0.75);
  // the plait: left over right, right over left, thinner as it goes, down over the scarf
  const lobes = 11;
  const place = (k: number): [number, number, number] => {
    const t = k / lobes;
    return [0.5 + 0.012 * Math.sin(t * 5), 0.565 + 0.385 * t ** 0.97, 0.043 * (1 - 0.42 * t)];
  };
  p.shape((g) => {
    for (let k = 0; k <= lobes; k++) {
      const [x, y, w] = place(k);
      g.beginPath();
      g.ellipse(x + 0.013, y + 0.012, w * 1.06, w, 0, 0, 7);
      g.fill();
    }
  }, 0.08, { blur: 0.006, alpha: 0.6 });
  for (let k = 0; k <= lobes; k++) {
    const s = k % 2 ? 1 : -1;
    const [x, y, w] = place(k);
    const lobe: Path = (g) => {
      g.beginPath();
      g.moveTo(x - s * w * 0.55, y - w * 0.1);
      g.bezierCurveTo(x + s * w * 0.1, y - w * 0.95, x + s * w * 1.12, y - w * 0.75, x + s * w * 1.02, y + w * 0.1);
      g.bezierCurveTo(x + s * w * 0.9, y + w * 0.75, x + s * w * 0.1, y + w * 1.15, x - s * w * 0.5, y + w * 1.12);
      g.bezierCurveTo(x - s * w * 0.1, y + w * 0.6, x - s * w * 0.2, y + w * 0.3, x - s * w * 0.55, y - w * 0.1);
      g.closePath();
    };
    p.over(fill(lobe));
    p.lift((g) => {
      lobe(g);
      g.lineWidth = 0.0013;
      g.stroke();
      g.clip();
      for (let i = 0; i < 26; i++) {
        const o = rnd();
        if (rnd() > (s < 0 ? 0.95 : 0.55) * Math.exp(-(((o - 0.42) / 0.3) ** 2))) continue;
        g.lineWidth = 0.0008 + rnd() * 0.0007;
        g.beginPath();
        g.moveTo(x + s * w * (0.95 - o * 0.25), y - w * 0.5 + o * w * 0.9);
        g.quadraticCurveTo(x + s * w * (0.4 - o * 0.1), y + o * w * 0.75, x - s * w * 0.35, y + w * (0.35 + o * 0.75));
        g.stroke();
      }
    }, 0.85);
  }
  p.over((g) => {
    const [x, y, w] = place(lobes);
    g.lineCap = "butt";
    g.lineWidth = 0.013;
    g.beginPath();
    g.moveTo(x - w * 0.62, y + w * 1.12);
    g.lineTo(x + w * 0.62, y + w * 1.12);
    g.stroke();
    g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const o = rnd() * 2 - 1;
      g.lineWidth = 0.0016;
      g.beginPath();
      g.moveTo(x + o * w * 0.5, y + w * 1.2);
      g.quadraticCurveTo(x + o * w * 0.95, y + w * 1.8, x + o * w * 0.5, 1.01);
      g.stroke();
    }
  });
  // snow, not melted yet
  p.lift((g) => {
    for (let i = 0; i < 230; i++) {
      const u = 0.12 + rnd() * 0.76;
      const top = 0.7 + 0.115 * smooth(0.1, 0.4, Math.abs(u - 0.5)) * 1.05;
      const v = top + 0.008 + 0.16 * rnd() ** 2.6;
      if (Math.abs(u - 0.5) < 0.14) continue;
      const r = 0.0014 + 0.0034 * rnd() ** 2.5;
      g.beginPath();
      g.ellipse(u, v, r * 1.1, r * 0.85, rnd() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 34; i++) {
      const a = rnd() * Math.PI;
      const d = Math.sqrt(rnd());
      const r = 0.0012 + 0.0022 * rnd() ** 2;
      g.beginPath();
      g.arc(0.5 - Math.cos(a) * 0.12 * d, 0.3 - Math.sin(a) * 0.115 * d, r, 0, 7);
      g.fill();
    }
  });
}

export const heads: Record<Head, (p: Plate) => void> = { ada, kofi, mei, ravi, sara, ines };
