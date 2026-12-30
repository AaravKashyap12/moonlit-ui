import { toRgb, type Oklch } from "./color-words";

/*
 * The light in a room, by the hour. A sun that crosses the wall through a window you can't see, and a lamp that comes
 * on as it goes. What reaches the eye is the paint times the light, colour by colour, and lamplight has little blue in
 * it: that is why a blue goes grey at night and a green goes brown.
 */

/** Lamplight as somebody sitting in it sees it. The eye gets used to most of the yellow, and not to all of it. */
export const LAMP = [1, 0.8, 0.57];
export const WIDE = 160;
export const TALL = 90;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const curve = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const line = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** 0 to 1: how much the lamp is needed. */
export const dusk = (hour: number) => (hour < 12 ? 1 - ease(5.6, 7.6, hour) : ease(17.6, 20.2, hour));

/** Paints the light into a small picture, to be laid over the room and multiplied with it. */
export function castLight(out: Uint8ClampedArray, hour: number, lampX: number, lampY: number) {
  const night = dusk(hour);
  const day = ease(5.4, 8.6, hour) * (1 - ease(17, 20.4, hour));
  const low = 1 - Math.sin((clamp((hour - 6) / 13) * Math.PI) ** 1); // near the horizon the sun is golden
  const sun = [1, 1 - 0.22 * low, 1 - 0.46 * low];
  const sky = [0.93, 0.98, 1];
  // the patch goes from right to left, and is lowest when the sun is highest
  const k = clamp((hour - 7) / 11.5);
  const px = 0.74 - 0.72 * k;
  const py = 0.1 + 0.2 * Math.sin(k * Math.PI);
  const lean = 0.62 - 1.24 * k;
  const strong = ease(6.6, 8.4, hour) * (1 - ease(16.6, 18.8, hour));
  for (let j = 0; j < TALL; j++)
    for (let i = 0; i < WIDE; i++) {
      const [x, y] = [(i + 0.5) / WIDE, (j + 0.5) / TALL];
      const soft = 0.62 + 0.1 * (1 - x) - 0.09 * y;
      const u = (x - px - (y - py) * lean * 0.56) / 0.27;
      const v = (y - py) / 0.6;
      const edge = (t: number) => ease(-0.05, 0.05, t) * (1 - ease(0.95, 1.05, t));
      const bar = (t: number) => 1 - 0.85 * (1 - ease(0.016, 0.062, Math.abs(t - 0.5)));
      const patch = edge(u) * edge(v) * bar(u) * bar(v) * strong;
      // up and down out of the shade, and a little through the linen
      const [dx, dy] = [(x - lampX) * 1.78, y - lampY];
      const d = Math.hypot(dx, dy);
      const cone = 1 - ease(0.5, 1.25, Math.abs(dx) / (Math.abs(dy) + 0.05));
      const lamp = (night * (0.2 + 0.8 * cone) * 1.25) / (1 + (d / 0.3) ** 2);
      const at = (j * WIDE + i) * 4;
      for (let c = 0; c < 3; c++) out[at + c] = 255 * curve(clamp(day * soft * sky[c] + patch * 0.46 * sun[c] + lamp * LAMP[c] + 0.022 + 0.085 * night * LAMP[c]));
      out[at + 3] = 255;
    }
}

/** A paint by lamplight, as a hex colour. */
export function byLamp(paint: Oklch) {
  return `#${toRgb(paint)
    .map((v, i) => Math.round(255 * curve(clamp(line(v / 255) * LAMP[i] * 0.92))).toString(16).padStart(2, "0"))
    .join("")}`;
}
