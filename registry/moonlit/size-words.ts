/*
 * Reads a length the way it is written, and says how big it is beside things people know.
 *
 * "84", "84cm", "1,8 m", "1m 80", "5ft 11", 5'11", "1 1/2 in". Everything is metres inside.
 */

export type SizeUnit = "mm" | "cm" | "m" | "km" | "in" | "ft" | "yd" | "mi";
export const METRES: Record<SizeUnit, number> = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };
const NAMES: [RegExp, SizeUnit][] = [
  [/^(mm|millimet(re|er)s?)$/, "mm"],
  [/^(cm|cms|centimet(re|er)s?)$/, "cm"],
  [/^(m|met(re|er)s?)$/, "m"],
  [/^(km|kms|kilomet(re|er)s?)$/, "km"],
  [/^(in|ins|inch|inches|"|”|″|'')$/, "in"],
  [/^(ft|foot|feet|'|’|′)$/, "ft"],
  [/^(yd|yds|yards?)$/, "yd"],
  [/^(mi|miles?)$/, "mi"],
];

/** "1 1/2", "1,8", "1,250" and "½" as numbers. */
function amount(s: string) {
  const halves: Record<string, string> = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8" };
  const t = s.replace(/[½¼¾⅓⅔⅛]/g, (c) => ` ${halves[c]}`).trim();
  const f = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (f) return Number(f[3]) ? Number(f[1] ?? 0) + Number(f[2]) / Number(f[3]) : NaN;
  // a comma before exactly three figures counts thousands; any other is a decimal point
  const plain = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  return /^\d*\.?\d+$|^\d+\.$/.test(plain) ? Number(plain) : NaN;
}

/** Reads a length into metres. A bare number is in `unit`. */
export function readSize(text: string, unit: SizeUnit): { metres: number; unit: SizeUnit } | null {
  const parts = [...text.toLowerCase().trim().matchAll(/([\d.,/½¼¾⅓⅔⅛]+(?:\s+\d+\s*\/\s*\d+)?)\s*([a-z]+|''|["'’”′″])?/g)];
  if (!parts.length || parts.map((p) => p[0]).join("").replace(/\s/g, "") !== text.toLowerCase().replace(/\s|and/g, "")) return null;
  let metres = 0;
  let first: SizeUnit | null = null;
  let last: SizeUnit = unit;
  for (const [i, [, n, u]] of parts.entries()) {
    const v = amount(n);
    const named = u ? NAMES.find(([re]) => re.test(u))?.[1] : undefined;
    if (Number.isNaN(v) || (u && !named)) return null;
    // "5ft 11" is inches, and "1m 80" centimetres
    const it = named ?? (i === 0 ? unit : last === "ft" ? "in" : last === "m" ? "cm" : null);
    if (!it) return null;
    metres += v * METRES[it];
    first ??= it;
    last = it;
  }
  return metres > 0 && first ? { metres, unit: first } : null;
}

const tidy = (v: number, most: number) => Number(v.toFixed(most)).toLocaleString("en-GB", { maximumFractionDigits: most });
/** As it is printed in a unit: "84 cm", "5 ft 11 in". */
export function printSize(metres: number, unit: SizeUnit) {
  const v = metres / METRES[unit];
  // too small for the unit's usual places: two figures, wherever they fall
  if (v < (unit === "ft" ? 0.08 : 0.1)) return `${Number((unit === "ft" ? v * 12 : v).toPrecision(2)).toLocaleString("en-GB", { maximumFractionDigits: 8 })} ${unit === "ft" ? "in" : unit}`;
  if (unit === "ft" && v < 1000) {
    const inches = Math.round(v * 24) / 2;
    const [ft, rest] = [Math.floor(inches / 12), inches % 12];
    return !ft && inches ? `${tidy(inches, 1)} in` : rest ? `${ft} ft ${tidy(rest, 1)} in` : `${ft} ft`;
  }
  return `${tidy(v, v >= 100 ? 0 : v >= 10 ? 1 : unit === "m" || unit === "km" || unit === "mi" ? 2 : v < 1 ? 2 : 1)} ${unit}`;
}

/* ---- things people know: [what it is, more than one of them, how tall in metres, how wide for 100 of height] */

export type Known = { id: string; a: string; many: string; tall: number; wide: number; fill: string; line?: string };
export const KNOWN: Known[] = [
  { id: "seed", a: "a sesame seed", many: "sesame seeds", tall: 0.003, wide: 62, fill: "M31 0C44 20 62 46 60 68C58 88 46 100 31 100S4 88 2 68C0 46 18 20 31 0Z" },
  { id: "ladybird", a: "a ladybird", many: "ladybirds", tall: 0.0055, wide: 150, fill: "M20 92C20 38 58 0 92 0C122 0 139 28 141 58C150 60 152 80 144 90C142 93 138 94 134 94H128L132 100H122L118 94H84L86 100H76L74 94H44L42 100H32L34 94H22Z", line: "M112 4C104 26 104 66 112 94M58 40a9 9 0 1 0 .1 0M84 22a8 8 0 1 0 .1 0M86 60a9 9 0 1 0 .1 0" },
  { id: "coin", a: "a coin", many: "coins", tall: 0.023, wide: 100, fill: "M50 0a50 50 0 1 0 .1 0Z", line: "M50 11a39 39 0 1 0 .1 0M42 36L52 29V71M42 71H62" },
  { id: "egg", a: "an egg", many: "eggs", tall: 0.057, wide: 76, fill: "M38 0C58 0 76 36 76 62C76 86 59 100 38 100S0 86 0 62C0 36 18 0 38 0Z", line: "M18 48C20 34 25 24 31 18" },
  { id: "mug", a: "a mug", many: "mugs", tall: 0.095, wide: 116, fill: "M0 6C0 2 3 0 6 0H78C82 0 84 2 84 6V16H94C108 16 116 27 116 42C116 62 100 74 82 76C80 92 72 100 60 100H24C8 100 0 90 0 72ZM84 28V64C96 62 104 53 104 42C104 33 100 28 93 28Z", line: "M9 12H75" },
  { id: "book", a: "a paperback", many: "paperbacks", tall: 0.198, wide: 65, fill: "M3 0H62C64 0 65 1 65 3V97C65 99 64 100 62 100H3C1 100 0 99 0 97V3C0 1 1 0 3 0Z", line: "M8 0V100M20 22H54M20 31H44" },
  { id: "bottle", a: "a wine bottle", many: "wine bottles", tall: 0.3, wide: 25, fill: "M9 0H16V26C16 33 25 36 25 47V96C25 99 23 100 21 100H4C2 100 0 99 0 96V47C0 36 9 33 9 26Z", line: "M0 60H25M0 84H25M9 9H16" },
  { id: "cat", a: "a cat", many: "cats", tall: 0.43, wide: 66, fill: "M18 3L25 14C29 13 34 13 38 14L45 3C48 12 49 21 47 29C45 36 42 40 42 44C48 55 52 68 52 82C58 82 58 72 54 62C51 54 58 48 62 54C70 70 66 100 48 100H14C12 92 15 86 17 82C15 70 17 56 21 44C21 40 17 36 16 29C14 21 15 12 18 3Z", line: "M31 27L33 27M32 27V30M42 100C42 88 40 80 35 74" },
  { id: "chair", a: "a chair", many: "chairs", tall: 0.85, wide: 52, fill: "M2 0H9L13 47H47C50 47 52 49 52 52V56H49L52 100H46L42 62H15L11 100H5L9 56H8Z", line: "M9 14H4M10 26H5" },
  { id: "person", a: "a person", many: "people", tall: 1.7, wide: 31, fill: "M15.5 0a7 7.6 0 1 0 .1 0ZM8 17H23C28 17 31 20 31 25V50C31 53 27 53 27 50V28H25.500V96C25.500 101 17.500 101 17 96L16 58H15L14 96C13.500 101 5.500 101 5.500 96V28H4V50C4 53 0 53 0 50V25C0 20 3 17 8 17Z" },
  { id: "door", a: "a door", many: "doors", tall: 2.04, wide: 40, fill: "M1 0H39C40 0 40 0 40 1V100H0V1C0 0 0 0 1 0Z", line: "M7 7H18V42H7ZM22 7H33V42H22ZM7 58H18V92H7ZM22 58H33V92H22ZM34 50h1.500" },
  { id: "lamp", a: "a lamp post", many: "lamp posts", tall: 5, wide: 13, fill: "M5 100L5.600 16H4L1 5C1 2 4 0 6.500 0S12 2 12 5L9 16H7.400L8 100Z", line: "M2 5.500H11" },
  { id: "house", a: "a house", many: "houses", tall: 8.4, wide: 98, fill: "M49 6L70 23V8H80V31L98 46V50H91V100H7V50H0V46Z", line: "M20 58H36V74H20ZM62 58H78V74H62ZM43 100V72H56V100M28 58V74M70 58V74" },
  { id: "oak", a: "an oak tree", many: "oak trees", tall: 20, wide: 98, fill: "M45 100C46 88 46 78 43 72C30 77 14 72 10 60C-2 54-2 38 8 32C8 18 22 8 34 11C42-2 64-3 71 10C84 9 95 20 92 33C102 42 99 57 88 61C84 73 68 77 56 72C54 80 54 90 56 100Z", line: "M49 72V50M49 62L38 50M50 58L62 44" },
  { id: "lighthouse", a: "a lighthouse", many: "lighthouses", tall: 38, wide: 28, fill: "M14 0L19 7V18H22V22H20L25 100H3L8 22H6V18H9V7Z", line: "M7.500 34H20.500M6.500 48H21.500M5.500 62H22.500M4.500 76H23.500M11 10V16M17 10V16" },
  { id: "tower", a: "a tower block", many: "tower blocks", tall: 90, wide: 34, fill: "M4 4H14V0H20V4H30C32 4 34 5 34 7V100H0V7C0 5 2 4 4 4Z", line: "M7 14H27M7 24H27M7 34H27M7 44H27M7 54H27M7 64H27M7 74H27M7 84H27M17 10V88" },
  { id: "skyscraper", a: "a skyscraper", many: "skyscrapers", tall: 310, wide: 22, fill: "M10.500 0H11.500L12 14L15 20V32L18 38V62L22 68V100H0V68L4 62V38L7 32V20L10 14Z", line: "M11 24V96M7.500 44V96M14.500 44V96" },
  { id: "mountain", a: "a mountain", many: "mountains", tall: 1300, wide: 230, fill: "M0 100L46 52L62 62L112 0L142 38L158 30L230 100Z", line: "M96 22L108 32L116 22L126 34" },
];

/** "About as tall as a door", "Half a mug", "Three people, one on another". */
export function besideWhat(metres: number): string {
  const count = ["", "", "Two", "Three", "Four", "Five", "Six"];
  let best = { off: Infinity, says: "" };
  const offer = (off: number, says: string) => off < best.off && (best = { off, says });
  for (const k of KNOWN) {
    const r = metres / k.tall;
    offer(Math.abs(Math.log(r)), Math.abs(r - 1) < 0.07 ? `As tall as ${k.a}` : r > 1 ? `A little taller than ${k.a}` : `A little shorter than ${k.a}`);
    offer(Math.abs(Math.log(r * 2)) + 0.05, `Half as tall as ${k.a}`);
    for (let n = 2; n <= 6; n++) offer(Math.abs(Math.log(r / n)) + 0.04 + n * 0.02, `${count[n]} ${k.many}, one on another`);
  }
  if (metres < KNOWN[0].tall * 0.4) return "Thinner than a sesame seed";
  if (metres > KNOWN[KNOWN.length - 1].tall * 6) return "Taller than any mountain near you";
  return best.says;
}
