/*
 * The hare, drawn with a canvas: sitting, or at any moment of a run. Everything is measured in hare
 * heights from the ground under it, facing right. `engrave` rules any drawing with level lines, as thick
 * as it is dark.
 */

type P = [number, number];
const TAU = Math.PI * 2;

function blob(g: CanvasRenderingContext2D, [x, y]: P, rx: number, ry: number, a = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, TAU);
  g.fill();
}
/** A limb through some points, thick at one end and thin at the other. */
function limb(g: CanvasRenderingContext2D, pts: P[], from: number, to: number) {
  g.lineCap = "round";
  g.lineJoin = "round";
  const steps = 26;
  const at = (t: number): P => {
    // a smooth curve through three or four points
    const n = pts.length - 1;
    const i = Math.min(n - 1, Math.floor(t * n));
    const f = t * n - i;
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]];
    const c = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f * f * f);
    return [c(0), c(1)];
  };
  for (let i = 0; i < steps; i++) {
    const a = at(i / steps);
    const b = at((i + 1) / steps);
    g.lineWidth = from + (to - from) * (i / steps);
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  }
}

/** Sitting up, ears raised. */
export function sitting(g: CanvasRenderingContext2D) {
  g.beginPath();
  g.moveTo(-0.33, -0.03);
  g.bezierCurveTo(-0.47, -0.3, -0.3, -0.54, -0.08, -0.6);
  g.bezierCurveTo(0.0, -0.64, 0.03, -0.72, 0.09, -0.75);
  g.bezierCurveTo(0.2, -0.8, 0.31, -0.71, 0.35, -0.655);
  g.bezierCurveTo(0.37, -0.62, 0.34, -0.585, 0.29, -0.58);
  g.bezierCurveTo(0.24, -0.57, 0.2, -0.56, 0.185, -0.52);
  g.bezierCurveTo(0.21, -0.4, 0.2, -0.24, 0.185, -0.09);
  g.lineTo(0.235, -0.03);
  g.bezierCurveTo(0.24, 0, 0.2, 0.002, 0.16, 0);
  g.lineTo(-0.24, 0);
  g.bezierCurveTo(-0.29, 0, -0.32, -0.01, -0.33, -0.03);
  g.fill();
  blob(g, [-0.36, -0.13], 0.065, 0.055);
  for (const [bx, by, tx, ty, w] of [[0.11, -0.73, -0.02, -1.06, 0.052], [0.17, -0.74, 0.13, -1.09, 0.05]]) {
    g.beginPath();
    g.moveTo(bx - 0.035, by);
    g.bezierCurveTo(bx - 0.06 - w, (by + ty) / 2, tx - w * 0.9, ty + 0.05, tx, ty);
    g.bezierCurveTo(tx + w * 1.05, ty + 0.07, bx + w * 0.9, (by + ty) / 2, bx + 0.035, by);
    g.fill();
  }
}

/** Where a foot is, `t` of the way through a stride: on the ground going back, then through the air coming forward. */
function step(t: number, reach: number, lift: number, mid: number): P {
  const s = ((t % 1) + 1) % 1;
  const down = 0.34;
  if (s < down) return [mid + reach * (1 - (2 * s) / down), -0.012];
  const k = (s - down) / (1 - down);
  return [mid - reach * Math.cos(Math.PI * k), -0.012 - lift * Math.sin(Math.PI * k) ** 0.85];
}

/** Running, `t` of the way through a stride. Gathered, with the hind feet past the front ones, then flat out. */
export function running(g: CanvasRenderingContext2D, t: number) {
  const beat = Math.sin(TAU * t);
  const open = 0.5 + 0.5 * Math.cos(TAU * (t - 0.08)); // 1 at full stretch, 0 gathered
  const y = -0.44 - 0.07 * Math.sin(TAU * (t + 0.12)) - 0.03 * open;
  const hip: P = [-0.33 - 0.12 * open, y + 0.03 * beat];
  const chest: P = [0.27 + 0.11 * open, y + 0.015 - 0.035 * beat];
  const back: P = [(hip[0] + chest[0]) / 2, y - 0.13 + 0.12 * open];
  // far legs first, then near, a little behind one another as a hare's are
  const legs = (late: number) => {
    const hf = step(t + 0.02 + late, 0.46, 0.2, -0.28);
    const ff = step(t + 0.52 + late * 1.4, 0.38, 0.22, 0.42);
    const hock: P = [(hip[0] + hf[0]) / 2 - 0.13, (hip[1] + hf[1]) / 2 + 0.05];
    limb(g, [hip, [hip[0] + 0.1 + (hf[0] - hip[0]) * 0.22, hip[1] + 0.15], hock, hf], 0.15, 0.035);
    limb(g, [hf, [hf[0] + 0.12, hf[1] + 0.004]], 0.042, 0.03);
    const elbow: P = [(chest[0] + ff[0]) / 2 - 0.05, (chest[1] + ff[1]) / 2 + 0.02];
    limb(g, [chest, elbow, ff], 0.1, 0.03);
    limb(g, [ff, [ff[0] + 0.06, ff[1] + 0.002]], 0.034, 0.026);
  };
  legs(-0.075);
  // the body, as one long muscle
  limb(g, [[hip[0] - 0.03, hip[1]], back, [chest[0], chest[1]]], 0.33, 0.24);
  blob(g, [hip[0] - 0.02, hip[1] + 0.01], 0.185, 0.165, -0.3);
  legs(0);
  blob(g, [hip[0] - 0.2, hip[1] - 0.05 - 0.03 * beat], 0.07, 0.05, -0.5);
  const head: P = [chest[0] + 0.27, chest[1] - 0.17 + 0.03 * beat];
  limb(g, [[chest[0] - 0.02, chest[1] - 0.02], [chest[0] + 0.13, chest[1] - 0.09], head], 0.2, 0.13);
  blob(g, head, 0.125, 0.085, 0.24);
  blob(g, [head[0] + 0.095, head[1] + 0.032], 0.05, 0.042, 0.3);
  const flat = 0.3 + 0.34 * open;
  for (const k of [0, 0.13]) {
    const a = Math.PI + 1.0 - flat - k;
blob(g, [head[0] - 0.055 + Math.cos(a) * 0.185, head[1] - 0.05 + Math.sin(a) * 0.185], 0.2, 0.043, a);
  }
}

/** Rules a drawing with level lines. `tone` is how dark it is at a place, 0 to 1, in the canvas's own pixels. */
export function engrave(g: CanvasRenderingContext2D, w: number, h: number, pitch: number, tone: (x: number, y: number) => number) {
  const step = Math.max(1, pitch / 8);
  for (let y = pitch / 2; y < h; y += pitch) {
    const top: P[] = [];
    const low: P[] = [];
    const end = () => {
      if (top.length > 1) {
        g.beginPath();
        top.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        low.reverse().forEach((p) => g.lineTo(...p));
        g.closePath();
        g.fill();
      }
      top.length = low.length = 0;
    };
    for (let x = 0; x <= w; x += step) {
      const t = Math.min(1, tone(x, y));
      if (t < 0.03) {
        end();
        continue;
      }
      const wave = Math.sin(x * 0.018 + y * 0.31) * pitch * 0.06;
      top.push([x, y + wave - (pitch * t) / 2]);
      low.push([x, y + wave + (pitch * t) / 2]);
    }
    end();
  }
}

/** How dark a drawing is at each place, from its own canvas. */
export function toneOf(size: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = g.strokeStyle = "#000";
  paint(g);
  const d = g.getImageData(0, 0, size, size).data;
  return (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : d[(Math.floor(y) * size + Math.floor(x)) * 4 + 3] / 255);
}
