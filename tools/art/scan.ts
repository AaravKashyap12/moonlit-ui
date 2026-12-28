/*
 * The pair behind the image comparison: the house by the mere as it was printed
 * (`plate-clean.avif`), and the same print as it came out of a drawer eighty
 * winters later (`plate-scan.avif`). Both are cut from one drawing, so they
 * register to the pixel.
 */

import { draw } from "./prints-plate";
import { clamp, fbm, mix, noise, seeded, smooth } from "./prints-ink";

const W = 960;
const H = 768;
/** How far down the square plate the cut starts. */
const TOP = 86;

type RGB = [number, number, number];
const lay = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const through = (a: RGB, b: RGB, t: number): RGB => [a[0] * mix(1, b[0] / 255, t), a[1] * mix(1, b[1] / 255, t), a[2] * mix(1, b[2] / 255, t)];

/** The old ink and paper: the black has gone brown and lifted, the sheet has yellowed. */
const INK: RGB = [78, 66, 54];
const PAPER: RGB = [230, 215, 183];
const RUST: RGB = [158, 98, 48];
const TIDE: RGB = [138, 98, 56];
const FIBRE: RGB = [244, 234, 211];
const MOUNT: RGB = [196, 178, 146];

/** Damage is worked out along lines; this is how far a point sits from one, and how far along. */
function from(x: number, y: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  return { along: ((x - a[0]) * dx + (y - a[1]) * dy) / l, off: ((x - a[0]) * dy - (y - a[1]) * dx) / l, l };
}

export async function pair(): Promise<{ clean: Blob; scan: Blob }> {
  const plate = await createImageBitmap(await draw("house"));
  const sheet = new OffscreenCanvas(W, H);
  const g = sheet.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(plate, 0, -TOP);
  const clean = await sheet.convertToBlob();

  // a scan is a little softer than the print
  g.filter = "blur(0.55px)";
  g.drawImage(plate, 0, -TOP);
  g.filter = "none";
  const image = g.getImageData(0, 0, W, H);
  const d = image.data;

  const rnd = seeded(83);
  // foxing comes in families: a few large blooms, each with small ones round it
  const spots: { x: number; y: number; r: number; k: number; s: number }[] = [];
  for (const [cx, cy, n, spread] of [[0.13, 0.2, 15, 0.13], [0.36, 0.78, 13, 0.16], [0.3, 0.33, 8, 0.1], [0.74, 0.17, 12, 0.13], [0.88, 0.74, 14, 0.13], [0.55, 0.5, 12, 0.5]])
    for (let i = 0; i < n; i++) {
      const a = rnd() * 7;
      const far = rnd() ** 0.7 * spread;
      spots.push({ x: (cx + Math.cos(a) * far) * W, y: (cy + Math.sin(a) * far) * H, r: i === 0 && spread < 0.4 ? 13 + rnd() * 7 : 1.4 + 7 * rnd() ** 2.6, k: 0.5 + rnd() * 0.4, s: rnd() * 90 });
    }
  const crease: [[number, number], [number, number]] = [[-10, H * 0.63], [W * 0.56, -10]];
  const dogear: [[number, number], [number, number]] = [[W * 0.86, H + 10], [W + 10, H * 0.8]];

  for (let y = 0, j = 0; y < H; y++)
    for (let x = 0; x < W; x++, j += 4) {
      const lum = clamp((d[j] - 36) / 210);
      const age = fbm(x / 210, y / 210, 4);
      let c = lay(INK, PAPER, lum);
      c = through(c, [218, 190, 140], clamp(0.12 + age * 0.36));

      // the edges have had the most light and the most thumbs
      const edge = Math.min(x, y, W - x, H - y) + fbm(x / 70 + 4, y / 70, 3) * 34;
      c = through(c, [178, 140, 92], 0.42 * (1 - smooth(-10, 90, edge)));

      // damp, once, from the top right: a pale pool with a brown shore
      const shore = Math.hypot((x - W * 1.02) / 1.25, y - H * -0.04) - 250 + fbm(x / 95 + 9, y / 95 + 3, 4) * 62;
      c = lay(c, PAPER, 0.13 * (1 - smooth(-60, 0, shore)));
      c = through(c, TIDE, 0.62 * Math.exp(-((shore / 4.2) ** 2)) + 0.3 * smooth(-54, 0, shore) * (shore < 0 ? 1 : 0));

      for (const s of spots) {
        const dx = x - s.x;
        const dy = y - s.y;
        const reach = s.r * 3.4;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const r = Math.hypot(dx, dy) * (1 + 0.34 * noise(dx / (s.r * 0.75) + s.s, dy / (s.r * 0.75)));
        c = through(c, RUST, s.k * (0.72 * (1 - smooth(s.r * 0.35, s.r, r)) + 0.34 * (1 - smooth(s.r * 0.6, s.r * 3, r))));
        // it sits on the ink as well as the paper
        c = lay(c, RUST, s.k * 0.34 * (1 - smooth(s.r * 0.2, s.r * 0.95, r)));
      }

      // folded once and flattened again: a valley of shade, and a broken line where the ink has cracked away
      for (const [ends, wide] of [[crease, 1], [dogear, 0.72]] as const) {
        const { along, off: raw } = from(x, y, ends[0], ends[1]);
        const off = raw + noise(along / 46, 3) * 2.6 + noise(along / 9, 8) * 0.7;
        c = through(c, [96, 74, 48], 0.42 * wide * Math.exp(-(((off - 5) / 6.5) ** 2)));
        c = lay(c, FIBRE, 0.2 * wide * Math.exp(-(((off + 5) / 6) ** 2)));
        const gap = wide * (1.5 + 1.7 * noise(along / 15, 21) + 1.1 * noise(along / 4, 33));
        c = lay(c, FIBRE, 0.94 * (1 - smooth(gap - 0.7, gap + 0.5, Math.abs(off))));
        const flake = noise(x / 5.5, y / 5.5) + noise(x / 2.4, y / 2.4) * 0.5 - Math.abs(off) / (8 * wide);
        c = lay(c, FIBRE, 0.9 * smooth(0.34, 0.46, flake));
      }

      // a corner gone, down to the board it was mounted on
      const { off: tear } = from(x, y, [-10, H * 0.845], [W * 0.115, H + 10]);
      const torn = -tear + fbm(x / 34, y / 34 + 7, 4) * 15;
      if (torn > -22) {
        c = lay(c, FIBRE, 0.96 * smooth(-6 + noise(x / 7, y / 7) * 4, -3, torn));
        const board = through(MOUNT, [186, 164, 128], clamp(0.3 + fbm(x / 60, y / 5, 3) * 0.5));
        c = lay(c, through(board, [70, 54, 36], 0.55 * (1 - smooth(1, 15, torn))), smooth(1.5, 3, torn));
      }

      const tooth = noise(x / 1.7, y / 1.7) * 3.4;
      d[j] = c[0] + tooth;
      d[j + 1] = c[1] + tooth;
      d[j + 2] = c[2] + tooth;
    }
  g.putImageData(image, 0, 0);

  // scratches and dust, on the glass and on the print
  g.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const x = [0.08, 0.215, 0.232, 0.47, 0.64, 0.83, 0.93][i] * W;
    const y = [0.36, 0.05, 0.1, 0.55, 0.12, 0.42, 0.06][i] * H;
    const l = 90 + rnd() * 210;
    const lean = (rnd() - 0.5) * 22;
    for (let k = 0; k < 46; k++) {
      const [a, b] = [k / 46, (k + 0.8) / 46];
      const press = Math.sin(Math.PI * a) * (0.35 + 0.65 * rnd());
      if (press < 0.16) continue;
      g.strokeStyle = `rgb(246 236 214 / ${0.72 * press})`;
      g.lineWidth = 0.5 + press * 0.7;
      g.beginPath();
      g.moveTo(x + lean * a * a, y + l * a);
      g.lineTo(x + lean * b * b, y + l * b);
      g.stroke();
    }
  }
  for (let i = 0; i < 150; i++) {
    g.fillStyle = `rgb(248 240 222 / ${0.35 + rnd() * 0.5})`;
    g.beginPath();
    g.ellipse(rnd() * W, rnd() * H, 0.5 + 1.5 * rnd() ** 3, 0.5 + 0.8 * rnd() ** 2, rnd() * 3, 0, 7);
    g.fill();
  }
  // one hair
  g.strokeStyle = "rgb(250 242 224 / 0.8)";
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(W * 0.375, H * 0.225);
  g.bezierCurveTo(W * 0.4, H * 0.17, W * 0.435, H * 0.2, W * 0.425, H * 0.25);
  g.bezierCurveTo(W * 0.418, H * 0.285, W * 0.39, H * 0.27, W * 0.402, H * 0.245);
  g.stroke();

  return { clean, scan: await sheet.convertToBlob() };
}
