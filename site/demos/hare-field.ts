import { lightOf } from "@/registry/moonlit/engraved";
import { box, chance, disc, levels, outline, soft, under, type Inks, type Thing } from "@/registry/moonlit/levels";

/* An engraving for the examples: a hare in a field of wheat, with the moon coming up behind it. 320 by 220. */

const HARE = "M30 199C20 168 32 138 62 124C78 117 88 112 95 101C98 97 99 93 99 89C90 73 82 50 86 42C93 37 104 58 109 79C108 60 112 36 120 33C127 36 124 60 120 80C130 82 139 89 145 98C150 105 151 110 146 113C139 118 130 119 123 121C124 135 123 149 119 163C118 181 118 198 122 210L132 217L132 221L106 221C106 205 103 190 98 180C99 194 95 206 86 211L106 214C112 216 112 221 106 221L40 221C28 220 26 210 30 199Z";
const r1 = (n: number) => Math.round(n * 10) / 10;
export function hare(inks: Inks, tall: number, wide: number) {
  const [X, Y] = [104, -6];
  const moved = outline(HARE).map(([x, y]) => [x + X, y * 0.94 + Y] as const);
  const [mx, my, r] = [74, 70, 25];
  const night = lightOf(inks.ink) > 0.5;
  const things: Thing[] = [
    { of: box(0, 0, 320, 150), in: "live", dark: (x, y) => { const far = Math.hypot(x - mx, y - my); return night ? 0.72 - 0.6 * Math.min(1, (far - r) / 130) : 0.14 + 0.5 * Math.min(1, (far - r) / 200); } },
    { of: disc(mx, my, r), dark: night ? 1 : 0 },
    { of: under((x) => 138 - 20 * soft(x, 0, 250, 0, 90, 1) - 9 * soft(x, 0, 20, 0, 60, 1), 0, 320, 158, 6), dark: (x, y) => 0.4 + 0.3 * soft(x, y, 300, 130, 90, 30), in: "pale" },
    { of: under((x) => 150 + 2 * Math.sin(x * 0.03), 0, 320, 220, 8), dark: (_, y) => 0.06 + 0.16 * ((y - 150) / 70) },
    // light along its back, and dark under the chin and between the legs
    { of: moved, dark: (x, y) => 0.5 + 0.34 * soft(x, y, X + 104, 168, 16, 46) + 0.24 * soft(x, y, X + 60, 196, 40, 14) - 0.36 * soft(x, y, X + 44, 140, 22, 30) - 0.3 * soft(x, y, X + 112, 92, 16, 14) + 0.16 * soft(x, y, X + 116, 50, 8, 26), edge: 1.1 },
  ];
  const line = (d: string, wide: number, ink = inks.ink) => `<path fill="none" stroke="${ink}" stroke-width="${wide}" stroke-linecap="round" d="${d}"/>`;
  const at = (x: number, y: number) => `${r1(x + X)} ${r1(y * 0.94 + Y)}`;
  // wheat, and its ears: behind the hare, and then in front of it
  const wheat = (n: number, seed: number, from: number, size: number, clear: (x: number) => boolean) =>
    Array.from({ length: n }, (_, i) => {
      const [x, y] = [chance(seed + i * 3) * 330 - 5, from + chance(seed + i * 5) * 16];
      if (clear(x)) return "";
      const h = size * (0.8 + chance(seed + i) * 0.5);
      const lean = (chance(seed + i * 7) - 0.3) * 9;
      const ear = Array.from({ length: 5 }, (_, k) => `M${r1(x + lean * (0.72 + k * 0.07))} ${r1(y - h * (0.7 + k * 0.075))}l${k % 2 ? 2.2 : -2.2} ${r1(-h * 0.07)}`).join("");
      return `M${r1(x)} ${r1(y)}Q${r1(x + lean * 0.2)} ${r1(y - h * 0.6)} ${r1(x + lean)} ${r1(y - h)}${ear}`;
    }).join("");
  const over = [
    // the edge of the moon, over the ends of the lines
    `<circle cx="${mx}" cy="${my}" r="${r}" fill="none" stroke="${night ? inks.ink : inks.live}" stroke-width=".9"/>`,
    // the haunch, the cheek, inside the ears, and the whiskers
    line(`M${at(44, 168)}C${at(52, 146)} ${at(84, 146)} ${at(93, 176)}`, 1.6, inks.paper),
    line(`M${at(45, 170)}C${at(53, 149)} ${at(83, 149)} ${at(92, 178)}`, 1),
    line(`M${at(118, 74)}C${at(119, 60)} ${at(120, 50)} ${at(120.5, 42)}`, 1.8, inks.paper),
    line(`M${at(139, 109)}l17 -3M${at(139, 111)}l18 2M${at(138, 113)}l15 6`, 0.6),
    `<circle cx="${r1(128 + X)}" cy="${r1(95 * 0.94 + Y)}" r="4.4" fill="${inks.paper}"/><circle cx="${r1(128.4 + X)}" cy="${r1(95 * 0.94 + Y)}" r="3.1" fill="${inks.ink}"/><circle cx="${r1(127.4 + X)}" cy="${r1(94 * 0.94 + Y)}" r=".9" fill="${inks.paper}"/>`,
    line(wheat(40, 11, 212, 38, (x) => x > X + 16 && x < X + 142), 0.7),
    line(wheat(18, 71, 226, 28, () => false), 0.9),
  ].join("");
  return levels(things, [320, 220], [wide, tall], inks, { line: 1, over, crop: 0.14 });
}

/** High and low water through a day, under a line that is now. 300 by 112. */
export const height = (h: number) => 58 - 30 * Math.cos(((h - 7.2) / 12.42) * 2 * Math.PI);
export const tide = (inks: Inks, tall: number, wide: number) =>
  levels([{ of: under((x) => height((x / 300) * 24), 0, 300, 112, 4), in: "live", dark: (_, y) => 0.26 + 0.5 * ((y - 28) / 84) }], [300, 112], [wide, tall], inks, {
    over: `<path fill="none" stroke="${inks.live}" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M${Array.from({ length: 73 }, (_, i) => `${r1((i / 72) * 300)} ${r1(height(i / 3))}`).join("L")}"/><path stroke="${inks.ink}" stroke-width="1.2" vector-effect="non-scaling-stroke" d="M191 4V112"/>`,
  });
