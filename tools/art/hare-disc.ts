/* The disc in the Loop disc's example (site/art/hare-disc.avif): twelve hares, twelve moons, and fifty-seven tufts of grass, which
   is not a multiple of twelve, so that at speed the ground goes by. The hare was drawn for the launch film; here her lines are a
   little further apart, because she is seen at a third of the size. README.md says how to file it again. */
import { hareAt } from "./hare-run";
const N = 12, TAU = Math.PI * 2;
export function hareDisc(size = 1320, tall = 96, lines = 0.041) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.scale(size / 1000, size / 1000); g.translate(500, 500);
  const ring = (r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }, line = (r: number, w: number, a: number) => { g.strokeStyle = `rgb(255 255 255 / ${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  ring(499, "#ffffff"); ring(464, "#1c40d8");
  // the sky, ruled in rings, brighter toward the ground
  const ground = 330;
  for (let r = 459; r > ground; r -= 5.6) { const k = Math.max(0, 1 - (r - ground) / 92); line(r, 0.7 + 1.5 * k * k, 0.12 + 0.22 * k); }
  ring(ground, "#101f63");
  for (let r = ground - 6.4; r > 130; r -= 6.4) line(r, 1.05, 0.05 + 0.13 * Math.min(1, (r - 130) / 160));
  line(ground, 3, 1);
  g.lineCap = "round";
  for (let i = 0; i < 57; i++) { g.save(); g.rotate((i / 57) * TAU); g.lineWidth = 2.1; g.strokeStyle = "#fff"; g.beginPath(); for (const [x, h] of [[-5, 8], [0.5, 13 + (i % 3) * 3], [5.4, 9]]) { g.moveTo(x * 0.5, -ground); g.quadraticCurveTo(x * 0.6, -ground - h * 0.6, x, -ground - h); } g.stroke(); g.restore(); }
  const k = Math.round(tall * (size / 1000));
  for (let i = 0; i < N; i++) {
    const t = ((N - i) % N) / N, h = hareAt(t, k, lines); g.save(); g.rotate((i / N) * TAU);
    g.drawImage(h.canvas, (-h.ox * tall) / k + 1, -ground - 1 - (h.oy * tall) / k, (h.canvas.width * tall) / k, (h.canvas.height * tall) / k);
    // and a moon a twelfth of a month old
    const [x, y, r] = [0, -232, 38], q = Math.cos(t * TAU), right = t < 0.5; g.fillStyle = "#1b2f86"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(x, y, r, right ? -Math.PI / 2 : Math.PI / 2, right ? Math.PI / 2 : (Math.PI * 3) / 2); g.ellipse(x, y, Math.abs(q) * r, r, 0, right ? Math.PI / 2 : (Math.PI * 3) / 2, right ? -Math.PI / 2 : Math.PI / 2, q > 0); g.fill(); g.restore();
  }
  ring(126, "#ffffff"); ring(118, "#1c40d8"); g.fillStyle = "#fff";
  for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * TAU); g.beginPath(); g.moveTo(-3.8, -52); g.lineTo(0, i % 2 ? -94 : -108); g.lineTo(3.8, -52); g.fill(); g.restore(); }
  // the slits it was looked at through
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < N; i++) { g.save(); g.rotate(((i + 0.5) / N) * TAU); g.beginPath(); g.roundRect(-4, -491, 8, 44, 4); g.fill(); g.restore(); }
  return c;
}
