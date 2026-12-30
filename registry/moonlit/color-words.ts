/*
 * Colour, in numbers and in words.
 *
 * The numbers are OKLCH: lightness, strength (chroma) and hue, spaced evenly to the eye, so that "a bit
 * lighter" is the same size of step on a yellow as on a blue. The words are the ones people use when a
 * colour is nearly right: "a bit warmer", "too dark", "less grey", "moss but lighter", "readable".
 *
 * English. Unknown words give nothing back, so say so rather than guess.
 */

export type Oklch = { l: number; c: number; h: number; a: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const turn = (h: number) => ((h % 360) + 360) % 360;

/* ---- numbers */

function toLinear({ l, c, h }: Pick<Oklch, "l" | "c" | "h">) {
  const r = (h * Math.PI) / 180;
  const a = c * Math.cos(r);
  const b = c * Math.sin(r);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}
const curve = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const uncurve = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Whether an ordinary screen can show it. */
export const inGamut = (l: number, c: number, h: number) => toLinear({ l, c, h }).every((v) => v > -0.0006 && v < 1.0006);

/** The strongest an ordinary screen can show at that lightness and hue. */
export function maxChroma(l: number, h: number) {
  if (l <= 0.001 || l >= 0.999) return 0;
  let lo = 0;
  let hi = 0.36;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(l, mid, h)) lo = mid;
    else hi = mid;
  }
  return lo;
}

const peaks = new Map<number, { l: number; c: number }>();
/** Where a hue is at its strongest. Remembered, to the degree. */
export function peakOf(h: number) {
  const key = Math.round(turn(h)) % 360;
  let best = peaks.get(key);
  if (best) return best;
  best = { l: 0, c: 0 };
  for (let l = 0.4; l < 0.99; l += 0.01) {
    const c = maxChroma(l, key);
    if (c > best.c) best = { l, c };
  }
  peaks.set(key, best);
  return best;
}

/** Red, green and blue, 0 to 255. */
export const toRgb = (o: Oklch) => toLinear(o).map((v) => Math.round(clamp(curve(clamp(v, 0, 1)), 0, 1) * 255));

const two = (n: number) => n.toString(16).padStart(2, "0");
export function toHex(o: Oklch) {
  return `#${toRgb(o).map(two).join("")}${o.a < 1 ? two(Math.round(o.a * 255)) : ""}`;
}

function fromRgb(r: number, g: number, b: number, a = 1): Oklch {
  const [x, y, z] = [r, g, b].map((v) => uncurve(clamp(v / 255, 0, 1)));
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z);
  const m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z);
  const s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: c < 0.0005 ? 0 : c, h: c < 0.0005 ? 0 : turn((Math.atan2(B, A) * 180) / Math.PI), a: clamp(a, 0, 1) };
}

const part = (s: string | undefined, whole: number) => (s === undefined ? NaN : s.endsWith("%") ? (parseFloat(s) / 100) * whole : parseFloat(s));

/** Reads #hex, rgb(), hsl() and oklch(). A bare "3e63dd" counts as hex. */
export function parseColor(text: string): Oklch | null {
  const s = text.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s)?.[1];
  if (hex && (s[0] === "#" || /\d/.test(hex) || hex.length >= 6)) {
    const full = hex.length < 6 ? [...hex].map((d) => d + d).join("") : hex;
    const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return fromRgb(n(0), n(2), n(4), full.length === 8 ? n(6) / 255 : 1);
  }
  const call = /^(rgb|hsl|oklch)a?\(([^)]*)\)?$/.exec(s);
  if (!call) return null;
  const v = call[2].split(/[\s,/]+/).filter(Boolean);
  const a = v[3] === undefined ? 1 : part(v[3], 1);
  if (v.length < 3 || Number.isNaN(a)) return null;
  if (call[1] === "rgb") {
    const n = v.slice(0, 3).map((x) => part(x, 255));
    return n.some(Number.isNaN) ? null : fromRgb(n[0], n[1], n[2], a);
  }
  if (call[1] === "hsl") {
    const [h, sat, lit] = [parseFloat(v[0]), part(v[1], 1), part(v[2], 1)];
    if ([h, sat, lit].some(Number.isNaN)) return null;
    const [S, L] = [sat, lit].map((x, i) => (v[i + 1].endsWith("%") ? x : x / 100));
    const f = (n: number) => {
      const k = (n + turn(h) / 30) % 12;
      return 255 * (L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
    return fromRgb(f(0), f(8), f(4), a);
  }
  const [l, c, h] = [part(v[0], 1), part(v[1], 0.4), parseFloat(v[2])];
  if ([l, c, h].some(Number.isNaN)) return null;
  return fit({ l: clamp(l, 0, 1), c: Math.max(0, c), h: turn(h), a });
}

const fit = (o: Oklch): Oklch => {
  const l = clamp(o.l, 0, 1);
  return { l, c: clamp(o.c, 0, maxChroma(l, o.h)), h: turn(o.h), a: clamp(o.a, 0, 1) };
};

const luminance = (o: Oklch) => {
  const [r, g, b] = toRgb(o).map((v) => uncurve(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** How far apart two colours are in lightness, 1 to 21, as WCAG counts it. Words need 4.5. */
export function contrast(a: Oklch, b: Oklch) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** A see-through colour as it looks on `paper`. */
export function over(o: Oklch, paper: Oklch): Oklch {
  if (o.a >= 1) return o;
  const [x, y] = [toRgb(o), toRgb(paper)];
  const [r, g, b] = x.map((v, i) => v * o.a + y[i] * (1 - o.a));
  return fromRgb(r, g, b);
}

/** The nearest colour of the same hue that words can be read in, on `paper`. */
export function readable(o: Oklch, paper: Oklch, least = 4.5): Oklch {
  for (let d = 0; d <= 1; d += 0.004)
    for (const l of [o.l - d, o.l + d]) {
      if (l < 0 || l > 1) continue;
      const at = fit({ ...o, l });
      if (contrast(over(at, paper), paper) >= least) return at;
    }
  return o;
}

/* ---- names */

// ours, set by eye: [name, lightness, chroma, hue]
const NAMES: [string, number, number, number][] = [
  ["black", 0, 0, 0], ["ink", 0.2, 0.02, 265], ["charcoal", 0.33, 0.012, 260], ["slate", 0.47, 0.035, 255], ["grey", 0.62, 0, 0], ["stone", 0.7, 0.015, 80], ["silver", 0.81, 0.006, 250], ["chalk", 0.95, 0.006, 90], ["snow", 0.98, 0.004, 240], ["white", 1, 0, 0],
  ["cream", 0.95, 0.035, 92], ["butter", 0.92, 0.09, 97], ["lemon", 0.93, 0.17, 104], ["yellow", 0.9, 0.18, 98], ["mustard", 0.73, 0.14, 88], ["gold", 0.8, 0.155, 86], ["honey", 0.77, 0.15, 74], ["amber", 0.78, 0.165, 68], ["sand", 0.85, 0.05, 82], ["khaki", 0.68, 0.07, 100], ["tan", 0.72, 0.075, 68], ["caramel", 0.62, 0.12, 60], ["brown", 0.43, 0.08, 52], ["chocolate", 0.33, 0.055, 45], ["coffee", 0.38, 0.035, 55],
  ["peach", 0.86, 0.075, 58], ["apricot", 0.81, 0.115, 62], ["tangerine", 0.74, 0.18, 54], ["orange", 0.72, 0.19, 48], ["rust", 0.52, 0.14, 42], ["terracotta", 0.6, 0.12, 42], ["brick", 0.47, 0.13, 30], ["coral", 0.72, 0.155, 28], ["salmon", 0.77, 0.11, 26], ["tomato", 0.64, 0.205, 32], ["red", 0.6, 0.225, 27], ["cherry", 0.5, 0.19, 22], ["crimson", 0.52, 0.205, 17], ["wine", 0.36, 0.11, 12], ["maroon", 0.32, 0.1, 25],
  ["rose", 0.64, 0.2, 8], ["blush", 0.88, 0.055, 12], ["pink", 0.77, 0.145, 355], ["hot pink", 0.66, 0.235, 355], ["fuchsia", 0.65, 0.265, 328], ["magenta", 0.62, 0.26, 335], ["orchid", 0.7, 0.16, 325], ["plum", 0.42, 0.13, 330], ["mauve", 0.7, 0.065, 318], ["lilac", 0.82, 0.085, 312], ["lavender", 0.85, 0.06, 296], ["purple", 0.5, 0.215, 303], ["violet", 0.55, 0.235, 293], ["grape", 0.38, 0.145, 300], ["aubergine", 0.28, 0.07, 325],
  ["indigo", 0.44, 0.2, 277], ["periwinkle", 0.73, 0.115, 280], ["midnight", 0.25, 0.075, 270], ["navy", 0.31, 0.11, 264], ["cobalt", 0.45, 0.19, 262], ["blue", 0.55, 0.22, 262], ["royal blue", 0.53, 0.19, 268], ["denim", 0.5, 0.1, 255], ["cornflower", 0.69, 0.13, 266], ["sky", 0.8, 0.105, 232], ["powder blue", 0.87, 0.045, 235], ["ice", 0.95, 0.022, 220], ["steel", 0.6, 0.055, 245], ["ocean", 0.5, 0.11, 235],
  ["petrol", 0.42, 0.075, 215], ["teal", 0.56, 0.095, 192], ["lagoon", 0.7, 0.115, 205], ["turquoise", 0.78, 0.125, 188], ["aqua", 0.87, 0.12, 196], ["mint", 0.89, 0.09, 163], ["sage", 0.72, 0.045, 140], ["emerald", 0.62, 0.155, 158], ["jade", 0.64, 0.115, 165], ["green", 0.61, 0.18, 145], ["forest", 0.39, 0.09, 150], ["pine", 0.34, 0.055, 165], ["fern", 0.55, 0.12, 138], ["grass", 0.68, 0.19, 137], ["moss", 0.5, 0.09, 122], ["olive", 0.52, 0.095, 108], ["lime", 0.84, 0.22, 128], ["pistachio", 0.85, 0.095, 126],
];
const place = ([, l, c, h]: (typeof NAMES)[number]): Oklch => fit({ l, c, h, a: 1 });
const NAMED = new Map(NAMES.map((n) => [n[0], n]));
for (const [word, same] of [["gray", "grey"], ["tan brown", "tan"], ["scarlet", "tomato"], ["burgundy", "wine"], ["cyan", "aqua"], ["baby blue", "powder blue"], ["eggplant", "aubergine"], ["beige", "sand"], ["ivory", "cream"], ["sea", "ocean"], ["leaf", "fern"], ["lilac purple", "lilac"], ["light blue", "sky"], ["dark blue", "navy"], ["dark green", "forest"]]) NAMED.set(word, NAMED.get(same)!);

/** The nearest plain name for a colour: "Denim", "Moss". */
export function nameOf(o: Oklch) {
  const xy = (c: number, h: number) => [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const [a, b] = xy(o.c, o.h);
  let best = "";
  let least = Infinity;
  for (const [name, l, c, h] of NAMES) {
    const [x, y] = xy(c, h);
    const d = ((o.l - l) * 0.75) ** 2 + ((a - x) * 1.5) ** 2 + ((b - y) * 1.5) ** 2;
    if (d < least) [least, best] = [d, name];
  }
  return best[0].toUpperCase() + best.slice(1);
}

/* ---- words */

/** Turns the hue toward another by up to `by` degrees, the short way. A grey takes on a little of it. */
function toward(o: Oklch, hue: number, by: number): Oklch {
  if (by < 0) {
    const away = turn(o.h - hue + 180) - 180;
    return { ...o, h: o.h + (away < 0 ? by : -by) };
  }
  if (o.c < 0.025) return { ...o, h: hue, c: o.c + 0.0018 * by };
  const gap = turn(hue - o.h + 180) - 180;
  return { ...o, h: o.h + clamp(gap, -by, by) };
}

type Change = (o: Oklch, k: number) => Oklch;
const lighter: Change = (o, k) => ({ ...o, l: o.l + 0.075 * k });
const stronger: Change = (o, k) => ({ ...o, c: o.c + 0.045 * k });
const brighter: Change = (o, k) => ({ ...o, l: o.l + 0.05 * k, c: o.c + 0.025 * k });
const paler: Change = (o, k) => ({ ...o, l: o.l + 0.06 * k, c: o.c - 0.03 * k });
const not = (f: Change): Change => (o, k) => f(o, -k);
/** Warm is toward orange and cool is toward blue. */
const warmer: Change = (o, k) => (k > 0 ? toward(o, 58, 16 * k) : toward(o, 250, -16 * k));

const CHANGES: [RegExp, Change][] = [
  [/^(light|lighter)$/, lighter],
  [/^(dark|darker)$/, not(lighter)],
  [/^(deep|deeper)$/, (o, k) => ({ ...o, l: o.l - 0.07 * k, c: o.c + 0.015 * k })],
  [/^(bright|brighter)$/, brighter],
  [/^(dull|duller|muddy|muddier|dim|dimmer)$/, not(brighter)],
  [/^(pale|paler|washed out|faded)$/, paler],
  [/^(strong|stronger|bold|bolder|rich|richer|vivid|saturated|loud|louder|intense|punchy|punchier|colourful|colorful|colour|color|vibrant)$/, stronger],
  [/^(soft|softer|calm|calmer|quiet|quieter|gentle|gentler|muted|subtle|subtler|grey|greyer|gray|grayer|neutral|weak|weaker)$/, not(stronger)],
  [/^(warm|warmer|hot|hotter)$/, warmer],
  [/^(cool|cooler|cold|colder)$/, not(warmer)],
];
/** "bluer", "more blue", "less purple": toward a hue, or away from it. */
const HUES: [RegExp, number][] = [
  [/^(red|redder|reddish)$/, 27],
  [/^(orange|oranger|orangey)$/, 50],
  [/^(yellow|yellower|yellowish|gold|golden)$/, 98],
  [/^(green|greener|greenish)$/, 145],
  [/^(teal|turquoise|aqua|cyan)$/, 195],
  [/^(blue|bluer|bluish)$/, 262],
  [/^(purple|purpler|violet)$/, 303],
  [/^(pink|pinker|pinkish)$/, 355],
];

const AMOUNTS: [RegExp, number][] = [
  [/^(just )?(a )?(hair|touch|tad|smidge|tiny bit|tiny|slightly|fraction)\b/, 0.45],
  [/^(just )?(a )?(little bit|bit|little|somewhat|slight)\b/, 0.65],
  [/^((a )?lot|lots|much much|way|far|loads|miles)\b/, 2.2],
  [/^(much|very|really|so much)\b/, 1.8],
];

/** Said of a name, they mean more than they do of the colour you have: [lightness, share of its strength, how far]. */
const WITH_NAME: Record<string, [number, number, number]> = {
  pale: [0.92, 0.35, 0.8],
  light: [0.88, 0.6, 0.65],
  soft: [0.8, 0.45, 0.6],
  bright: [0.75, 1.5, 0.6],
  dark: [0.14, 0.6, 0.5],
  deep: [0.2, 1, 0.4],
  dusty: [0.7, 0.35, 0.7],
};

/** Takes one clause: how much, which way, and what. Nothing if a word in it isn't known. */
function clause(text: string, from: Oklch, paper: Oklch): Oklch | null {
  const exact = parseColor(text);
  if (exact) return exact;
  const s0 = text.replace(/^(please |make it |make |it's |its |it is |go |a shade |shade |like |something like |but |and |then |also |the )+/, "").replace(/( please| shade| one)+$/, "");
  let s = /\b(more|less|much) colou?r$/.test(s0) ? s0 : s0.replace(/ colou?r$/, "");
  if (/^(more )?(readable|legible|clear enough|accessible)( on .*)?$/.test(s)) return readable(from, paper);
  if (/^(the )?(opposite|complement)$/.test(s)) return fit({ ...from, h: from.h + 180 });
  if (/^(more )?pastel$/.test(s)) return fit({ ...from, l: 0.87, c: 0.075 });
  if (/^(neon|as strong as it goes|max|maximum|full strength)$/.test(s)) return fit({ ...from, ...peakOf(from.h) });
  if (s === "tan" || !NAMED.has(s)) {
    let k = 1;
    let sign = 1;
    let asked = false;
    for (let again = true; again; ) {
      again = false;
      for (const [re, n] of AMOUNTS) if (re.test(s)) [s, k, again, asked] = [s.replace(re, "").trim(), k * n, true, true];
      const way = /^(more|less|too|not so|not as|not)\b/.exec(s)?.[1];
      if (way) [s, sign, again, asked] = [s.slice(way.length).trim(), way === "more" ? sign : -sign, true, true];
    }
    const change = CHANGES.find(([re]) => re.test(s))?.[1];
    if (change) return fit(change(from, k * sign));
    const hue = HUES.find(([re]) => re.test(s));
    if (hue && (asked || /(er|ish|ey|en)$/.test(s)) && !(NAMED.has(s) && !asked)) return fit(toward(from, hue[1], 26 * k * sign));
  }
  const named = NAMED.get(s);
  if (named) return { ...place(named), a: from.a };
  // "dark moss", "very pale blue": a name, then what is said about it
  const words = s.split(" ");
  for (let i = 1; i < words.length; i++) {
    const base = NAMED.get(words.slice(i).join(" "));
    if (!base) continue;
    const said = WITH_NAME[words[i - 1]];
    if (said) {
      const how = AMOUNTS.find(([re]) => re.test(words.slice(0, i - 1).join(" ")))?.[1] ?? 1;
      if (i > 1 && how === 1) return null;
      const on = place(base);
      const k = Math.min(1, said[2] * how ** 0.5);
      return fit({ ...on, l: on.l + (said[0] - on.l) * k, c: on.c * (1 + (said[1] - 1) * k), a: from.a });
    }
    return clause(words.slice(0, i).join(" "), { ...place(base), a: from.a }, paper);
  }
  return null;
}

/**
 * Reads what someone says about a colour and gives back the colour they mean, starting `from` the one they
 * have. "a bit warmer, less grey", "moss but lighter", "too dark", "readable", or any CSS colour.
 * With `soFar`, a sentence still being typed is taken as far as it makes sense.
 */
export function sayColor(text: string, from: Oklch, paper: Oklch = { l: 1, c: 0, h: 0, a: 1 }, soFar = false): Oklch | null {
  const s = text.trim().toLowerCase().replace(/[.!?"“”]+(?=\s|$)/g, "").replace(/\s+/g, " ");
  if (!s) return null;
  const whole = parseColor(s);
  if (whole) return whole;
  let at = from;
  for (const c of s.split(/\s*(?:,|;|\+|\band\b|\bthen\b|\bbut\b|\bwith\b)\s*/).filter(Boolean)) {
    const next = clause(c, at, paper);
    if (!next) return soFar && at !== from ? at : null;
    at = next;
  }
  return at;
}
