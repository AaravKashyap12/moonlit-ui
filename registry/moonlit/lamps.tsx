"use client";

import { useMemo } from "react";
import { along, clear, corners, edge, Engraved, gapOf, glow, mix, oval, profile, put, rod, shape, smooth, swells, turned, type Cut, type Made, type Pen } from "./engraved";

/*
 * Lamps, as an old catalogue has them: engraved, in true proportion, and each of what it is made of.
 *
 * They stand on the foot of a field 160 wide and 151 tall, or hang from the top of it. Each is drawn twice, out and lit,
 * and whatever they stand in says which is seen, with --moon-lamp, which is 1 or 0. The light is the one warm thing in
 * it, and like everything else it's lines, thinner the further it has to go.
 */

export type LampKind = "desk" | "clip" | "bedside" | "floor" | "hanging" | "candle" | "lantern";
/** In ink, brass and oak are how the light lies on them, and what was painted is only as dark as its paint. */
const MADE = { brass: "metal", black: "black", green: "enamel", red: "enamel", blue: "enamel", white: "white", paper: "white", oak: "wood" } as const satisfies Record<string, Made>;
export type LampInk = keyof typeof MADE;

type Parts = { shade: Made; stem: Made; lit: boolean; cut: Cut; ink: string };

/** Level lines of light, from one height to another, inside a shape. */
function light(c: CanvasRenderingContext2D, pen: Pen, d: string, from: number, to: number, strong = 1) {
  const gap = gapOf(pen, 2);
  c.save();
  c.clip(shape(d));
  c.fillStyle = pen.warm;
  for (let y = Math.ceil(Math.min(from, to) / pen.px) * pen.px; y < Math.max(from, to); y += gap) c.fillRect(-20, y, 220, Math.max(pen.px * 0.8, gap * mix(0.62, 0.2, (Math.abs(y - from) / Math.abs(to - from)) ** 0.6) * strong));
  c.restore();
}
/** A pleated shade, which is lines already. */
function pleats(c: CanvasRenderingContext2D, pen: Pen, [x, y, tall, r0, r1]: [number, number, number, number, number], n: number, { lit, ink, cut }: Parts) {
  const dip = r1 * 0.09;
  const body = shape(`M${x - r0} ${y}H${x + r0}L${x + r1} ${y + tall}Q${x} ${y + tall + dip * 2} ${x - r1} ${y + tall}Z`);
  clear(c, body);
  if (lit) {
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = pen.warm;
    c.fill(body);
    c.restore();
  }
  c.fillStyle = ink;
  const folds = Array.from({ length: n }, (_, i) => {
    const a = Math.cos(Math.PI * (1 - (i + 0.5) / n));
    const deep = Math.sqrt(1 - a * a);
    const dark = (lit ? 0.6 : 1) * (pen.dark ? mix(0.8, 0.26, smooth(-0.4, 1, a)) : mix(0.2, 0.86, smooth(-0.3, 0.9, a)));
    const wide = Math.min(((Math.PI * r1) / n) * deep * 0.72, 2.2 * pen.unit) * dark;
    return Array.from({ length: 21 }, (_, j) => [x + mix(r0, r1, j / 20) * a, y + (tall * j) / 20 + (dip * j * deep) / 20, Math.max(pen.px * 0.7, wide * mix(0.66, 1, j / 20))]).flat();
  });
  swells(c, folds);
  edge(c, body, ink, cut.outline! * pen.unit);
}
/** The mouth of a shade, and the light in it. */
function mouth(c: CanvasRenderingContext2D, pen: Pen, y: number, a: number, b: number, { lit, ink, cut }: Parts) {
  if (!lit) return;
  glow(c, pen, oval(0, y, a, b));
  edge(c, oval(0, y, a, b), ink, cut.outline! * pen.unit);
}
function flame(c: CanvasRenderingContext2D, pen: Pen, d: string, { lit, ink }: Parts) {
  if (!lit) return;
  glow(c, pen, shape(d));
  edge(c, shape(d), ink, 0.7 * pen.unit);
}

const LAMPS: Record<LampKind, (c: CanvasRenderingContext2D, pen: Pen, p: Parts) => void> = {
  /** An arm with two joints, a heavy foot, and a shade that can be pointed. */
  desk(c, pen, p) {
    const { shade, stem, lit, cut, ink } = p;
    if (lit) {
      light(c, pen, "M92 74L124 50L146 149H76Z", 56, 149);
      glow(c, pen, oval(111, 149.6, 36, 1.9));
    }
    rod(c, pen, [[41, 139], [25.5, 92]], 3, cut);
    rod(c, pen, [[46.6, 139], [30, 89]], 1.6, cut);
    rod(c, pen, [[25, 88], [75, 41.5]], 3, cut);
    rod(c, pen, [[29, 93.5], [78, 47.5]], 1.6, cut);
    put(c, 43, 138, 0, () => turned(c, pen, 11, profile([[0, 5], [0.16, 6], [0.16, 15], [0.4, 21], [0.62, 23.4], [0.62, 25], [1, 25]]), { made: stem, tip: 0.1, ...cut }));
    for (const [x, y, r] of [[27.5, 90.6, 4.8], [77, 44, 3.9]] as const) {
      clear(c, oval(x, y, r));
      edge(c, oval(x, y, r), ink, 0.8 * pen.unit);
      c.fillStyle = ink;
      c.fill(oval(x, y, r * 0.42));
    }
    put(c, 74, 30, -0.6, () => {
      turned(c, pen, 45, profile([[0, 3], [0.03, 5.6], [0.16, 6.2], [0.16, 8.8], [0.22, 9.4], [0.34, 14.6], [0.54, 20], [0.78, 22.8], [0.95, 23.8], [0.95, 25], [1, 25]]), { made: shade, tip: -0.16, mouth: 0.9, rings: [0.16], ...cut });
      mouth(c, pen, 45, 25, 4, p);
    });
  },
  /** It holds on to the edge of a shelf. */
  clip(c, pen, p) {
    const { shade, lit, cut, ink } = p;
    if (lit) {
      light(c, pen, "M77 79H125L142 149H60Z", 79, 149);
      glow(c, pen, oval(101, 149.6, 42, 1.9));
    }
    const jaw = shape("M14 121H46V126H21V137H46V142H14Z");
    clear(c, jaw);
    edge(c, jaw, ink, cut.outline! * pen.unit);
    rod(c, pen, [[38, 142], [38, 149]], 3, cut);
    c.fillStyle = ink;
    c.fillRect(33, 149, 10, 1.6);
    rod(c, pen, along("M34 121C26 84 44 48 92 41"), 3.4, cut);
    put(c, 101, 32, 0, () => {
      turned(c, pen, 46, profile([[0, 3], [0.03, 6], [0.15, 6.4], [0.15, 9], [0.22, 12], [0.36, 21], [0.62, 28.6], [0.94, 31], [0.94, 32.4], [1, 32.4]]), { made: shade, tip: -0.13, mouth: 0.9, rings: [0.15], ...cut });
      mouth(c, pen, 46, 32.4, 4.2, p);
    });
  },
  bedside(c, pen, p) {
    if (p.lit) {
      light(c, pen, "M36 97H124L142 149H18Z", 97, 149);
      light(c, pen, "M56 40H104L97 10H63Z", 40, 10);
    }
    put(c, 80, 90, 0, () => turned(c, pen, 59, profile([[0, 2.4], [0.13, 2.4], [0.13, 5], [0.18, 5], [0.18, 3], [0.26, 3.2], [0.37, 9], [0.5, 13], [0.62, 11.4], [0.74, 5.2], [0.79, 4], [0.79, 7], [0.84, 7], [0.86, 8.6], [0.93, 17], [0.965, 20], [0.965, 21.6], [1, 21.6]]), { made: p.stem, tip: 0.1, ...p.cut }));
    pleats(c, pen, [80, 40, 54, 27, 47], 30, p);
  },
  floor(c, pen, p) {
    if (p.lit) {
      light(c, pen, "M62 34H98L124 149H36Z", 34, 149, 0.8);
      glow(c, pen, oval(80, 149.6, 42, 1.9));
    }
    rod(c, pen, [[80, 30], [80, 145]], 2.2, p.cut);
    put(c, 80, 143, 0, () => turned(c, pen, 6.4, profile([[0, 2], [0.16, 2.4], [0.3, 9], [0.6, 15], [0.6, 16], [1, 16]]), { made: p.stem, tip: 0.1, ...p.cut }));
    if (p.shade === "white") return pleats(c, pen, [80, 6, 27, 12.5, 21], 20, p);
    put(c, 80, 5, 0, () => {
      turned(c, pen, 28, (u) => mix(7, 21, Math.sin((u * Math.PI) / 2)), { made: p.shade, tip: -0.13, mouth: 0.9, ...p.cut });
      mouth(c, pen, 28, 21, 2.7, p);
    });
  },
  hanging(c, pen, p) {
    if (p.lit) light(c, pen, "M42 78H118L142 149H18Z", 78, 149);
    rod(c, pen, [[80, -2], [80, 26]], 1.5, p.cut);
    put(c, 80, 24, 0, () => turned(c, pen, 11, profile([[0, 2.4], [0.2, 4.4], [0.4, 5], [0.4, 7], [1, 7.4]]), { made: p.stem, tip: -0.12, ...p.cut }));
    put(c, 80, 34, 0, () => {
      turned(c, pen, 42, profile([[0, 8], [0.1, 10], [0.3, 17], [0.5, 28], [0.72, 38], [0.93, 43], [0.93, 45], [1, 45]]), { made: p.shade, tip: -0.13, mouth: 0.9, ...p.cut });
      mouth(c, pen, 42, 45, 5.85, p);
    });
  },
  candle(c, pen, p) {
    rod(c, pen, along("M106 138C124 130 128 146 108 146", 24), 2.6, p.cut);
    put(c, 80, 138, 0, () => turned(c, pen, 11, profile([[0, 29], [0.18, 30.5], [0.4, 29], [0.8, 20], [0.8, 21], [1, 21]]), { made: p.stem, tip: 0.16, ...p.cut }));
    put(c, 80, 124, 0, () => turned(c, pen, 15, profile([[0, 9.4], [0.14, 9.4], [0.14, 7.6], [0.8, 7.6], [1, 11]]), { made: p.stem, tip: 0.16, ...p.cut }));
    put(c, 80, 58, 0, () => turned(c, pen, 67, profile([[0, 6.2], [0.02, 6.6], [1, 6.8]]), { made: p.shade, tip: 0.16, ...p.cut }));
    edge(c, shape("M80 58.5C80 55 80.6 53 80.4 51"), p.ink, pen.unit);
    flame(c, pen, "M80.2 54C76 52 74.6 46.6 77 40.6C78.4 37 80 33.4 80.4 29C83 34 86 39.6 86 45.4C86 50.4 83.6 53.4 80.2 54Z", p);
    if (!p.lit) return;
    for (const r of [22, 28, 34]) {
      c.setLineDash([r * 0.17, r * 0.17]);
      edge(c, oval(80.4, 43, r), pen.warm, (1.5 - r * 0.026) * pen.unit);
    }
    c.setLineDash([]);
  },
  /** With a candle in it. */
  lantern(c, pen, p) {
    const { cut, ink } = p;
    if (p.lit) {
      light(c, pen, "M58 70H102L136 149H24Z", 70, 149, 0.8);
      glow(c, pen, oval(80, 149.6, 50, 1.9));
    }
    rod(c, pen, along("M80 36C66 36 64 12 80 12C96 12 94 36 80 36"), 2, cut);
    const glass = corners([[56, 62], [104, 62], [104, 134], [56, 134]]);
    clear(c, glass);
    if (p.lit) {
      c.save();
      c.globalAlpha = 0.28;
      c.fillStyle = pen.warm;
      c.fill(glass);
      c.restore();
    }
    put(c, 80, 102, 0, () => turned(c, pen, 32, () => 8, { made: "white", tip: 0.12, ...cut }));
    edge(c, shape("M80 102.5V96.5"), ink, pen.unit);
    flame(c, pen, "M80 99C75.6 97.4 75 91.6 77.4 86.6C78.8 83.6 79.8 80.8 80 77C83 81.4 85.4 86 85.2 91C85 95.4 83.2 98.2 80 99Z", p);
    edge(c, shape("M62 70V126M65 74V104M98.5 70V128"), ink, 0.5 * pen.unit);
    for (const x of [57, 103]) rod(c, pen, [[x, 60], [x, 136]], 2, cut);
    put(c, 80, 34, 0, () => turned(c, pen, 28, profile([[0, 4], [0.1, 6], [0.24, 6], [0.24, 9], [0.84, 30], [0.84, 32], [1, 32]]), { made: p.shade, tip: 0.1, ...cut }));
    put(c, 80, 133, 0, () => turned(c, pen, 16, profile([[0, 29], [0.14, 30], [0.14, 28], [0.7, 29], [0.7, 32], [1, 32]]), { made: p.shade, tip: 0.1, ...cut }));
  },
};

const VIEW = [160, 151.5] as const;
export function Lamp({ kind, shade, stem = "black" }: { kind: LampKind; shade: LampInk; stem?: LampInk }) {
  const [out, lit] = useMemo(
    () =>
      [false, true].map((lit) => (c: CanvasRenderingContext2D, pen: Pen) => {
        const ink = lit ? pen.ink : pen.pale;
        LAMPS[kind](c, pen, { shade: MADE[shade], stem: MADE[stem], lit, ink, cut: { ink, outline: 0.75, strong: lit ? 1 : 0.85 } });
      }),
    [kind, shade, stem],
  );
  return (
    <span className="relative block">
      <Engraved view={VIEW} draw={out!} className="moon-lamp-out" />
      <Engraved view={VIEW} draw={lit!} className="moon-lamp-lit !absolute inset-0" />
    </span>
  );
}
