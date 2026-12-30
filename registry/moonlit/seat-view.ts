/*
 * The view from a seat, drawn as it would be: a stage, an arch, and the backs of the heads already in front.
 *
 * Everything has a place in metres. The stage's edge is z = 0 and the house runs back from it; x is across and y is
 * up. A camera sits at the eye of whoever has the seat and looks at the middle of the stage, and each thing is put
 * on the page by ordinary perspective. Nothing here is a picture, so any house can be drawn from its plan.
 */

export type Place = { x: number; z: number; floor: number; angle: number };
export type Eye = { x: number; y: number; z: number };
export type Head = Place & { seed: number };

type P2 = [number, number, number];
const STAGE = { half: 5, floor: 1, deep: 6, top: 6.1 };
export const EYES = 1.18;

function lens(eye: Eye, w: number, h: number) {
  const aim = { x: eye.x * 0.1, y: 2.35, z: -1.5 };
  const d = [aim.x - eye.x, aim.y - eye.y, aim.z - eye.z];
  const n = Math.hypot(d[0], d[1], d[2]);
  const f = d.map((v) => v / n);
  const flat = Math.hypot(f[0], f[2]);
  const r = [-f[2] / flat, 0, f[0] / flat];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const zoom = w * 0.66;
  /** Where a point falls on the page, and how many px a metre is there. */
  return (x: number, y: number, z: number): P2 => {
    const q = [x - eye.x, y - eye.y, z - eye.z];
    const far = Math.max(0.12, q[0] * f[0] + q[1] * f[1] + q[2] * f[2]);
    const s = zoom / far;
    return [w / 2 + (q[0] * r[0] + q[2] * r[2]) * s, h * 0.52 - (q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) * s, s];
  };
}

/** How many of the people in front stand between this eye and the stage. */
export function headsInTheWay(eye: Eye, heads: Head[]) {
  const at = lens(eye, 100, 50);
  const [left, edge] = at(-STAGE.half * 0.62, STAGE.floor + 0.12, 0);
  const [right] = at(STAGE.half * 0.62, STAGE.floor + 0.12, 0);
  return heads.filter((p) => {
    if (p.z > eye.z - 0.4) return false;
    const [x, y, s] = at(p.x, p.floor + 1.32, p.z);
    return y < edge && x + 0.1 * s > left && x - 0.1 * s < right;
  }).length;
}

/** A picture hung flat in the house, seen from the side as well as from the front: cut in strips, each its own size. */
function hang(c: CanvasRenderingContext2D, at: (x: number, y: number, z: number) => P2, picture: HTMLImageElement, half: number, low: number, high: number, z: number) {
  const shape = (half * 2) / (high - low);
  const [iw, ih] = [picture.naturalWidth, picture.naturalHeight];
  // fills the space, keeping its middle
  const w = Math.min(iw, ih * shape);
  const h = w / shape;
  const [left, top] = [(iw - w) / 2, (ih - h) / 2];
  const strips = 56;
  for (let i = 0; i < strips; i++) {
    const [a, b] = [i / strips, (i + 1) / strips];
    const [x0, y0] = at(-half + a * half * 2, high, z);
    const [x1, y1] = at(-half + b * half * 2, high, z);
    const [, f0] = at(-half + a * half * 2, low, z);
    const [, f1] = at(-half + b * half * 2, low, z);
    const [t, f] = [Math.min(y0, y1), Math.max(f0, f1)];
    c.drawImage(picture, left + a * w, top, w / strips, h, x0, t, x1 - x0 + 0.8, f - t);
  }
}

/** Draws it all. With a `picture`, that hangs on the back wall or fills the screen in place of ours. */
export function drawView(c: CanvasRenderingContext2D, w: number, h: number, eye: Eye, chairs: Place[], heads: Head[], scene: "stage" | "screen", picture?: HTMLImageElement | null) {
  const at = lens(eye, w, h);
  const shape = (points: [number, number, number][], fill: string | CanvasGradient) => {
    c.beginPath();
    points.forEach((p, i) => {
      const [x, y] = at(...p);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const fade = (y0: number, y1: number, ...stops: string[]) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  const { half, floor, deep, top } = STAGE;

  // the house: dark, and a little light coming off the stage onto the walls
  c.fillStyle = fade(0, h, "#10131f", "#0b0d16", "#07080d");
  c.fillRect(0, 0, w, h);

  if (scene === "screen") {
    const [x0, y0] = at(-half - 0.6, 5.9, 0);
    const [, y1] = at(-half - 0.6, 1.3, 0);
    const wide: [number, number, number][] = [[-half - 0.6, 5.9, 0], [half + 0.6, 5.9, 0], [half + 0.6, 1.3, 0], [-half - 0.6, 1.3, 0]];
    c.save();
    c.shadowColor = "rgba(150,180,255,0.55)";
    c.shadowBlur = 0.09 * w;
    shape(wide, "#8fa8dc");
    c.restore();
    c.save();
    c.beginPath();
    wide.forEach((p, i) => (i ? c.lineTo(...(at(...p).slice(0, 2) as [number, number])) : c.moveTo(...(at(...p).slice(0, 2) as [number, number]))));
    c.clip();
    if (picture) hang(c, at, picture, half + 0.6, 1.3, 5.9, 0);
    else night(c, at, fade, w, x0, y0, y1, 1.3, 5.9, 0);
    c.restore();
  } else {
    /* through the arch */
    const arch: [number, number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - (Math.PI * i) / 16;
      arch.push([Math.cos(a) * half, top - 0.85 + Math.sin(a) * 0.85, 0]);
    }
    c.save();
    c.beginPath();
    [[-half, floor, 0] as [number, number, number], ...arch, [half, floor, 0] as [number, number, number]].forEach((p, i) => {
      const [x, y] = at(...p);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.closePath();
    c.clip();
    const [x0, y0] = at(-half, 7, -deep);
    const [, y1] = at(-half, floor, -deep);
    if (picture) hang(c, at, picture, half + 0.6, floor, 7, -deep);
    else night(c, at, fade, w, x0, y0, y1, floor, 7, -deep);

    // the boards, lit from the front
    const [, near] = at(0, floor, 0);
    const [, far] = at(0, floor, -deep);
    shape([[-half - 1, floor, 0], [half + 1, floor, 0], [half + 1, floor, -deep], [-half - 1, floor, -deep]], fade(far, near, "#26345f", "#5a6ca6", "#8b9bcd"));
    c.lineWidth = Math.max(0.5, w / 900);
    c.strokeStyle = "rgba(16,24,58,0.32)";
    c.beginPath();
    for (let x = -half; x <= half; x += 0.5) {
      const [a, b] = at(x, floor, 0);
      const [d, e] = at(x, floor, -deep);
      c.moveTo(a, b);
      c.lineTo(d, e);
    }
    c.stroke();
    // a pool of light, and the hare in it
    const [px, py, ps] = at(-0.9, floor, -3.1);
    const [, pz] = at(-0.9, floor, -4.4);
    const pool = c.createRadialGradient(px, py, 0, px, py, 1.9 * ps);
    pool.addColorStop(0, "rgba(255,246,214,0.72)");
    pool.addColorStop(1, "rgba(255,246,214,0)");
    c.save();
    c.translate(px, py);
    c.scale(1, Math.max(0.04, Math.abs(py - pz) / (1.3 * ps)));
    c.translate(-px, -py);
    c.fillStyle = pool;
    c.fillRect(px - 2 * ps, py - 2 * ps, 4 * ps, 4 * ps);
    c.restore();
    if (!picture) hare(c, px, py, ps * 1.95);

    // wings, then the curtain drawn back, in folds
    for (const [z, reach, tone] of [[-4.4, 1.25, "#3a0f1c"], [-2.4, 1.0, "#4c1220"], [-0.95, 0.72, "#5d1522"]] as const)
      for (const side of [-1, 1]) shape([[side * (half + 4), floor, z], [side * (half - reach), floor, z], [side * (half - reach), 7.5, z], [side * (half + 4), 7.5, z]], tone);
    for (const side of [-1, 1]) {
      const folds = 7;
      for (let i = 0; i < folds; i++) {
        const a = i ? half + 0.1 - i * 0.17 : half + 0.8;
        const b = half + 0.1 - i * 0.17;
        const waist = 1 - 0.35 * (i / folds);
        shape(
          [[side * a, floor, -0.25], [side * (b - 0.19), floor, -0.25], [side * (b - 0.19 * waist - i * 0.035), 3, -0.25], [side * (b - 0.19 + i * 0.03), top + 0.3, -0.25], [side * a, top + 0.3, -0.25]],
          i % 2 ? "#8d1f30" : "#6d1726",
        );
      }
    }
    const swags = 10;
    for (let i = 0; i < swags; i++) {
      const a = -half + (i * 2 * half) / swags;
      const b = a + (2 * half) / swags;
      const [ax, ay] = at(a, top - 0.62, -0.2);
      const [bx, by] = at(b, top - 0.62, -0.2);
      const [mx, my] = at((a + b) / 2, top - 1.28, -0.2);
      const [, ty] = at(a, top + 0.5, -0.2);
      c.beginPath();
      c.moveTo(ax, Math.min(ty, ay));
      c.lineTo(ax, ay);
      c.quadraticCurveTo(mx, my, bx, by);
      c.lineTo(bx, Math.min(ty, by));
      c.closePath();
      c.fillStyle = i % 2 ? "#8d1f30" : "#7a1b2b";
      c.fill();
    }
    c.restore();
    // the arch itself: two thin lines of old gold
    for (const [grow, alpha, thick] of [[0, 0.9, 2.2], [0.16, 0.35, 1]] as const) {
      c.beginPath();
      [[-half - grow, floor, 0] as [number, number, number], ...arch.map(([x, y]): [number, number, number] => [x * (1 + grow / half), y + (y > top - 0.85 ? grow : 0), 0]), [half + grow, floor, 0] as [number, number, number]].forEach((p, i) => {
        const [x, y] = at(...p);
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.strokeStyle = `rgba(226,192,124,${alpha})`;
      c.lineWidth = (thick * w) / 430;
      c.stroke();
    }
    // the front of the stage, and its footlights
    const [, lip] = at(0, floor, 0);
    const [, foot] = at(0, 0, 0);
    shape([[-half - 0.5, floor, 0], [half + 0.5, floor, 0], [half + 0.5, 0, 0], [-half - 0.5, 0, 0]], fade(lip, foot, "#241a22", "#0d0b12"));
    for (let i = -5; i <= 5; i++) {
      const [x, y, s] = at(i * 0.86, floor + 0.03, 0.02);
      const g = c.createRadialGradient(x, y, 0, x, y, 0.34 * s);
      g.addColorStop(0, "rgba(255,225,160,0.95)");
      g.addColorStop(0.18, "rgba(255,214,140,0.5)");
      g.addColorStop(1, "rgba(255,214,140,0)");
      c.fillStyle = g;
      c.fillRect(x - 0.34 * s, y - 0.34 * s, 0.68 * s, 0.68 * s);
    }
  }

  /* the rows in front, the furthest first */
  const rows = [...chairs.map((p) => ({ p, head: null as Head | null })), ...heads.map((p) => ({ p: p as Place, head: p as Head | null }))].filter(({ p }) => p.z < eye.z - 0.35).sort((a, b) => a.p.z - b.p.z || (a.head ? -1 : 1));
  for (const { p, head } of rows) {
    const [x, y, s] = at(p.x, p.floor + 0.92, p.z);
    if (x < -s || x > w + s || y > h + s) continue;
    // nearer is darker: the light is all in front
    const dim = Math.min(1, Math.max(0, (p.z - 2.5) / 9));
    if (head) {
      const big = 0.94 + (head.seed % 7) * 0.02;
      const lean = ((head.seed % 5) - 2) * 0.018 * s;
      const r = 0.118 * s * big;
      const [, hy] = at(p.x, p.floor + 1.2, p.z);
      const tone = `rgb(${Math.round(20 - 9 * dim)},${Math.round(23 - 10 * dim)},${Math.round(39 - 17 * dim)})`;
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(x - 0.245 * s, y + 0.5 * s);
      c.lineTo(x - 0.24 * s, y + 0.08 * s);
      c.bezierCurveTo(x - 0.22 * s, y - 0.05 * s, x - 0.07 * s, y - 0.03 * s, x - 0.052 * s + lean, y - 0.12 * s);
      c.lineTo(x - 0.05 * s + lean, y - 0.26 * s);
      c.lineTo(x + 0.05 * s + lean, y - 0.26 * s);
      c.lineTo(x + 0.052 * s + lean, y - 0.12 * s);
      c.bezierCurveTo(x + 0.07 * s, y - 0.03 * s, x + 0.22 * s, y - 0.05 * s, x + 0.24 * s, y + 0.08 * s);
      c.lineTo(x + 0.245 * s, y + 0.5 * s);
      c.closePath();
      c.fill();
      c.beginPath();
      c.ellipse(x + lean, hy, r * 0.9, r * 1.12, 0, 0, Math.PI * 2);
      if (head.seed % 6 === 1) c.ellipse(x + lean, hy - r * 1.22, r * 0.44, r * 0.36, 0, 0, Math.PI * 2);
      c.fill();
      // the stage on their hair
      c.strokeStyle = `rgba(166,188,255,${0.42 - 0.26 * dim})`;
      c.lineWidth = Math.max(0.6, 0.0075 * s);
      c.beginPath();
      c.ellipse(x + lean, hy, r * 0.9, r * 1.12, 0, Math.PI * 1.2, Math.PI * 1.8);
      c.stroke();
      c.beginPath();
      c.moveTo(x - 0.22 * s, y + 0.02 * s);
      c.quadraticCurveTo(x - 0.17 * s, y - 0.035 * s, x - 0.08 * s, y - 0.05 * s);
      c.moveTo(x + 0.22 * s, y + 0.02 * s);
      c.quadraticCurveTo(x + 0.17 * s, y - 0.035 * s, x + 0.08 * s, y - 0.05 * s);
      c.stroke();
    } else {
      const wide = 0.235 * s;
      const tall = 0.5 * s;
      c.fillStyle = `rgb(${Math.round(74 - 40 * dim)},${Math.round(20 - 9 * dim)},${Math.round(32 - 14 * dim)})`;
      c.beginPath();
      c.roundRect(x - wide, y, wide * 2, tall, [0.09 * s, 0.09 * s, 0, 0]);
      c.fill();
      c.strokeStyle = `rgba(255,170,170,${0.2 - 0.12 * dim})`;
      c.lineWidth = Math.max(0.5, 0.01 * s);
      c.beginPath();
      c.moveTo(x - wide + 0.08 * s, y + 0.5);
      c.lineTo(x + wide - 0.08 * s, y + 0.5);
      c.stroke();
    }
  }
}

/** The set: a night sky ruled like an engraving, a moon, and two hills. */
function night(c: CanvasRenderingContext2D, at: (x: number, y: number, z: number) => P2, fade: (a: number, b: number, ...s: string[]) => CanvasGradient, w: number, _x: number, y0: number, y1: number, low: number, high: number, z: number) {
  c.fillStyle = fade(y0, y1, "#16224a", "#2c4487", "#6f8fd6");
  c.fillRect(-w, y0 - w, w * 3, y1 - y0 + w * 2);
  const [mx, my, s] = at(1.7, low + (high - low) * 0.6, z);
  const glow = c.createRadialGradient(mx, my, 0.8 * s, mx, my, 3.4 * s);
  glow.addColorStop(0, "rgba(214,228,255,0.5)");
  glow.addColorStop(1, "rgba(214,228,255,0)");
  c.fillStyle = glow;
  c.fillRect(mx - 3.4 * s, my - 3.4 * s, 6.8 * s, 6.8 * s);
  c.strokeStyle = "rgba(226,236,255,0.17)";
  c.lineWidth = Math.max(0.4, 0.022 * s);
  c.beginPath();
  for (let y = low; y < high + 1; y += 0.17) {
    const [a, b] = at(-7, y, z);
    const [d, e] = at(7, y, z);
    c.moveTo(a, b);
    c.lineTo(d, e);
  }
  c.stroke();
  c.fillStyle = "#f4f6ff";
  c.beginPath();
  c.arc(mx, my, 0.98 * s, 0, Math.PI * 2);
  c.fill();
  for (const [base, rise, phase, tone] of [[0.9, 0.55, 0.4, "#24366f"], [0.45, 0.42, 2.3, "#182650"]] as const) {
    c.beginPath();
    for (let x = -7; x <= 7.01; x += 0.5) {
      const [a, b] = at(x, low + base + Math.sin(x * 0.62 + phase) * rise, z);
      if (x === -7) c.moveTo(a, b);
      else c.lineTo(a, b);
    }
    const [r, b] = at(7, low - 1, z);
    const [l, d] = at(-7, low - 1, z);
    c.lineTo(r, b);
    c.lineTo(l, d);
    c.closePath();
    c.fillStyle = tone;
    c.fill();
  }
}

/** A hare sitting up, looking at the moon. `x`, `y` is where it sits and `u` its height. */
function hare(c: CanvasRenderingContext2D, x: number, y: number, u: number) {
  const m = (a: number, b: number): [number, number] => [x + a * u, y - b * u];
  c.fillStyle = "#121a38";
  c.beginPath();
  c.moveTo(...m(-0.28, 0));
  c.bezierCurveTo(...m(-0.36, 0.2), ...m(-0.27, 0.4), ...m(-0.1, 0.47));
  c.bezierCurveTo(...m(-0.03, 0.51), ...m(-0.01, 0.56), ...m(-0.02, 0.62));
  c.bezierCurveTo(...m(-0.12, 0.76), ...m(-0.17, 0.92), ...m(-0.12, 1));
  c.bezierCurveTo(...m(-0.05, 0.96), ...m(0, 0.84), ...m(0.025, 0.72));
  c.bezierCurveTo(...m(0.015, 0.86), ...m(0.03, 0.97), ...m(0.08, 1.02));
  c.bezierCurveTo(...m(0.13, 0.94), ...m(0.13, 0.8), ...m(0.1, 0.69));
  c.bezierCurveTo(...m(0.18, 0.67), ...m(0.23, 0.6), ...m(0.25, 0.54));
  c.bezierCurveTo(...m(0.21, 0.49), ...m(0.15, 0.48), ...m(0.12, 0.47));
  c.bezierCurveTo(...m(0.16, 0.34), ...m(0.14, 0.16), ...m(0.13, 0.05));
  c.lineTo(...m(0.21, 0));
  c.closePath();
  c.fill();
}
