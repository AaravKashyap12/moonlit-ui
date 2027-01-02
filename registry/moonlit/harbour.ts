import { box, chance, disc, levels, soft, under, type Inks, type Thing } from "./levels";

/*
 * A harbour in the evening: the ferry is coming in, and a bus is waiting for it on the quay. It goes with the piece that
 * Article has in it until you give it one of your own. Cut in level lines, in your own inks, and the bus and the sea are
 * in the live one. 300 tall, and 1320 wide, or 600 where there's less room: then there is less of the town.
 */

const [TALL, SEA, QUAY] = [300, 172, 238];

function house(x: number, foot: number, w: number, h: number, n: number): Thing[] {
  const top = foot - h;
  const rise = w * 0.34;
  const shade = x + w * 0.7;
  const all: Thing[] = [];
  if (chance(n * 7) < 0.7) all.push({ of: box(x + w * (0.2 + chance(n * 11) * 0.42), top - rise - 5, w * 0.11, rise), dark: 0.4, edge: true });
  if (chance(n * 3) < 0.4)
    // with its gable to the sea
    all.push(
      { of: [[x, foot], [x, top], [x + w / 2, top - w * 0.5], [x + w, top], [x + w, foot]], dark: (a) => (a > shade ? 0.34 : 0), edge: true },
      { of: [[x - 2.4, top + 2], [x + w / 2, top - w * 0.5 - 2.6], [x + w + 2.4, top + 2], [x + w + 1, top + 4.6], [x + w / 2, top - w * 0.5 + 2], [x - 1, top + 4.6]], dark: 1, edge: 0.5 },
    );
  else all.push({ of: box(x, top, w, h), dark: (a) => (a > shade ? 0.34 : 0), edge: true }, { of: [[x - 2.4, top + 1], [x + w * 0.1, top - rise], [x + w * 0.9, top - rise], [x + w + 2.4, top + 1]], dark: (a) => (a > shade ? 0.84 : 0.56), edge: true });
  const [across, up] = [Math.max(2, Math.round(w / 15)), Math.max(1, Math.round(h / 21))];
  const wide = (w / across) * 0.42;
  for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) all.push({ of: box(x + (w / across) * (i + 0.5) - wide / 2, top + 6 + j * ((h - 4) / up), wide, Math.min(10, h / up - 8)), dark: 0.96, edge: 0.5 });
  return all;
}

function ferry(x: number, y: number): Thing[] {
  const deck = (dx: number, up: number, w: number, h: number, n: number): Thing[] => [
    { of: box(x + dx, y - up, w, h), dark: (a) => (a < x + dx + 5 ? 0.4 : 0), edge: true },
    ...Array.from({ length: n }, (_, i): Thing => ({ of: box(x + dx + 9 + (i * (w - 14)) / n, y - up + h * 0.3, ((w - 14) / n) * 0.52, h * 0.36), dark: 1, edge: 0.3 })),
  ];
  return [
    { of: [[x + 84, y - 106], [x + 110, y - 106], [x + 116, y - 76], [x + 84, y - 76]], dark: (a, b) => (b < y - 98 ? 1 : a > x + 104 ? 0.5 : 0.14), edge: true },
    { of: box(x + 176, y - 116, 2, 30), dark: 1, edge: 0.6 },
    { of: [[x + 160, y - 88], [x + 192, y - 88], [x + 197, y - 76], [x + 156, y - 76]], dark: 0, edge: true },
    { of: [[x + 164, y - 85], [x + 193, y - 85], [x + 194.6, y - 80], [x + 163, y - 80]], dark: 1, edge: 0.3 },
    ...deck(42, 76, 158, 13, 16),
    ...deck(22, 63, 196, 14, 20),
    ...deck(8, 49, 226, 14, 24),
    { of: [[x, y - 35], [x + 250, y - 35], [x + 276, y - 42], [x + 256, y - 5], [x + 248, y], [x + 12, y], [x + 2, y - 12]], dark: (_, b) => (b > y - 27 && b < y - 23 ? 0 : 0.97), edge: true },
    // and the water it pushes along
    { of: [[x + 258, y - 3], [x + 276, y + 2], [x + 310, y + 5], [x + 262, y + 7], [x + 120, y + 4], [x - 20, y + 6], [x - 90, y + 8], [x + 2, y - 2], [x + 130, y - 1]], dark: 0 },
  ];
}

function bus(x: number, foot: number): Thing[] {
  const pane = (dx: number, w: number, h: number): Thing => ({ of: box(x + dx, foot - 44, w, h), dark: 0, in: "live" });
  return [
    { of: [[x, foot - 7], [x, foot - 45], [x + 4, foot - 51], [x + 126, foot - 51], [x + 130, foot - 46], [x + 130, foot - 7]], dark: 0.94, in: "live", edge: true },
    ...([[5, 15, 21], [44, 15, 15], [62, 15, 15], [80, 15, 15], [98, 15, 15], [116, 10, 15]] as const).map(([dx, w, h]) => pane(dx, w, h)),
    { of: box(x + 24, foot - 44, 15, 37), dark: 0.2, in: "live" },
    ...[x + 32, x + 104].flatMap((a): Thing[] => [{ of: disc(a, foot - 6.6, 11), dark: 0 }, { of: disc(a, foot - 5.4, 8.8), dark: 1, edge: true }, { of: disc(a, foot - 5.4, 3.6), dark: 0 }]),
  ];
}

/** As the text of an SVG, for a place so tall and so wide, in pixels. */
export function harbour(inks: Inks, tall: number, across: number) {
  const less = across / tall < 3.6;
  const wide = less ? 600 : 1320;
  const [boat, light, quay, stop] = less ? [16, 348, 392, 418] : [118, 520, 640, 690];
  const hill = (x: number) => 214 - 124 * soft(x, 0, 1085, 0, 190, 1) - 52 * soft(x, 0, 1330, 0, 120, 1);
  const row = (up: number, from: number, to: number, n: number, seed: number, size: number) =>
    Array.from({ length: n }, (_, i) => {
      const w = size * (0.82 + chance(seed + i) * 0.5);
      const x = from + ((to - from) * i) / n + chance(seed + i * 3) * 6;
      return house(x, hill(x + w / 2) + up, w, size * (0.8 + chance(seed + i * 5) * 0.5), seed + i);
    }).flat();
  const town: Thing[] = less
    ? [...house(572, 208, 36, 64, 3), ...house(536, 208, 34, 46, 20)]
    : [
        { of: under(hill, 800, wide, QUAY), dark: 0.5, in: "pale" },
        ...row(12, 965, 1215, 7, 11, 27),
        ...row(44, 905, 1300, 10, 31, 32),
        ...Array.from({ length: 9 }, (_, i) => house(858 + i * 51, 208, 42 * (0.86 + chance(57 + i) * 0.5), 40 + chance(61 + i * 5) * 22, 57 + i)).flat(),
      ];
  const things: Thing[] = [
    // the sky is hardly there: a little darker high up, and a cloud is where the lines stop
    { of: box(0, 0, wide, SEA + 90), in: "pale", dark: (x, y) => 0.34 * Math.max(0, 1 - y / (SEA * 0.7)) ** 0.9 - 0.9 * (soft(x, y, boat + 250, 40, 190, 13) + soft(x, y, boat + 390, 58, 110, 9) + soft(x, y, 905, 30, 150, 10) + soft(x, y, 96, 84, 130, 10)) },
    ...(less ? [] : [{ of: under((x) => 164 - 11 * soft(x, 0, 380, 0, 130, 1) - 5 * soft(x, 0, 250, 0, 60, 1), 60, 640, SEA), dark: 0.56, in: "pale" } as const]),
    // the sea is heavier the nearer it is, and it glitters
    {
      of: box(0, SEA, wide, TALL - SEA),
      in: "live",
      dark: (x, y) => {
        const k = (y - SEA) / (TALL - SEA);
        return 0.16 + k * 0.34 + 0.17 * (Math.sin(x * (0.06 - k * 0.034) + y * 2.7) + Math.sin(x * (0.023 - k * 0.01) + y * 4.3));
      },
    },
    // the mole, and the light at the end of it
    { of: [[light - 30, 208], [light - 22, 199], [quay + 60, 199], [quay + 60, 220], [light - 36, 220]], dark: 0.6, edge: true },
    { of: [[light - 11, 199], [light - 6.6, 98], [light + 6.6, 98], [light + 11, 199]], dark: (x) => (x > light + 5 ? 0.9 : x > light + 1 ? 0.5 : 0), edge: true },
    { of: box(light - 10.6, 94, 21.2, 4), dark: 1, edge: true },
    { of: box(light - 5, 80, 10, 14), dark: 0, edge: true },
    { of: [[light - 7.4, 80], [light - 4, 73], [light, 70], [light + 4, 73], [light + 7.4, 80]], dark: 1, edge: true },
    ...ferry(boat, 212),
    ...town,
    { of: box(quay + 6, 206, wide - quay - 6, QUAY - 206), dark: 0 },
    { of: box(quay, QUAY, wide - quay, 26), dark: (_, y) => (y < QUAY + 5 ? 0.16 : 0.66), edge: true },
    ...bus(stop, QUAY - 5),
  ];
  return levels(things, [wide, TALL], [across, tall], inks, { line: less ? 1.5 : 0.9 });
}
