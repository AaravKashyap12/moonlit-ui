/*
 * Words as holes: the pins that have to go through the paper for a word to be there.
 *
 * Two faces, each drawn for the pins: a large one seven pins tall for the word, and a small one five tall for a date
 * under it. A letter neither of them has, from any alphabet, is drawn small by the browser and read off dot by dot.
 */

/** Capitals and figures, seven pins tall. Each is a list of columns; the lowest bit is the top. */
const LARGE: Record<string, number[]> = {
  A: [126, 9, 9, 9, 126], B: [127, 73, 73, 73, 54], C: [62, 65, 65, 65, 34], D: [127, 65, 65, 65, 62], E: [127, 73, 73, 65], F: [127, 9, 9, 1],
  G: [62, 65, 73, 73, 58], H: [127, 8, 8, 8, 127], I: [127], J: [32, 64, 64, 63], K: [127, 8, 20, 34, 65], L: [127, 64, 64, 64],
  M: [127, 2, 12, 2, 127], N: [127, 4, 8, 16, 127], O: [62, 65, 65, 65, 62], P: [127, 9, 9, 9, 6], Q: [62, 65, 81, 33, 94], R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50], T: [1, 1, 127, 1, 1], U: [63, 64, 64, 64, 63], V: [15, 48, 64, 48, 15], W: [63, 64, 56, 64, 63], X: [99, 20, 8, 20, 99],
  Y: [7, 8, 112, 8, 7], Z: [97, 81, 73, 69, 67], "0": [62, 81, 73, 69, 62], "1": [66, 127, 64], "2": [98, 81, 73, 73, 70], "3": [34, 65, 73, 73, 54],
  "4": [24, 20, 18, 127, 16], "5": [39, 69, 69, 69, 57], "6": [60, 74, 73, 73, 48], "7": [1, 113, 9, 5, 3], "8": [54, 73, 73, 73, 54], "9": [6, 73, 73, 41, 30],
  ".": [64], ",": [128, 64], "'": [3], "-": [8, 8, 8], "/": [96, 24, 6, 1], "&": [54, 73, 86, 32, 80], "!": [95], ":": [36],
};
/** The same, five pins tall. */
const SMALL: Record<string, number[]> = {
  A: [30, 5, 30], B: [31, 21, 10], C: [14, 17, 17], D: [31, 17, 14], E: [31, 21, 17], F: [31, 5, 1], G: [14, 17, 29], H: [31, 4, 31], I: [31], J: [8, 16, 15], K: [31, 4, 27], L: [31, 16, 16], M: [31, 6, 31],
  N: [31, 1, 30], O: [14, 17, 14], P: [31, 5, 2], Q: [6, 9, 22], R: [31, 5, 26], S: [18, 21, 9], T: [1, 31, 1], U: [31, 16, 31], V: [15, 16, 15], W: [31, 12, 31], X: [27, 4, 27], Y: [3, 28, 3], Z: [25, 21, 19],
  "0": [31, 17, 31], "1": [2, 31], "2": [25, 21, 18], "3": [17, 21, 10], "4": [7, 4, 31], "5": [23, 21, 9], "6": [30, 21, 29], "7": [1, 29, 3], "8": [31, 21, 31], "9": [23, 21, 15],
  ".": [16], ",": [24], "'": [3], "-": [4, 4], "/": [24, 4, 3], ":": [10],
};

export type Punched = {
  /** Where each hole is, in pins across and down. */
  holes: [x: number, y: number][];
  across: number;
  down: number;
};

/** The letters as they’ll be punched: capitals, with their accents left off where the face has none. */
const plain = (words: string) => words.normalize("NFD").replace(/([A-Za-z])\p{M}+/gu, "$1").normalize("NFC").toUpperCase();

/** Whether the faces here have all of it. What they haven’t got has to wait for a browser. */
export const known = (words: string, small = false) => [...plain(words)].every((c) => /\s/.test(c) || (small ? SMALL : LARGE)[c]);

/** Any other writing, drawn small and read off dot by dot. */
function read(words: string, down: number): Punched {
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  // a character of many strokes wants more pins, and thinner strokes
  const many = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(words);
  if (many) down = Math.round(down * 1.35);
  const font = `${many ? 400 : 600} ${down + 1}px sans-serif`;
  c.font = font;
  canvas.width = Math.ceil(c.measureText(words).width) + 6;
  canvas.height = down + 6;
  c.font = font;
  c.textBaseline = "alphabetic";
  c.fillText(words, 3, down + 1);
  const { data, width, height } = c.getImageData(0, 0, canvas.width, canvas.height);
  const holes: [number, number][] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 120) holes.push([x, y]);
  const [left, top] = [Math.min(...holes.map((h) => h[0])), Math.min(...holes.map((h) => h[1]))];
  const at = holes.map(([x, y]) => [x - left, y - top] as [number, number]);
  return { holes: at, across: Math.max(1, ...at.map((h) => h[0] + 1)), down: Math.max(1, ...at.map((h) => h[1] + 1)) };
}

export function punch(words: string, small = false): Punched {
  const face = small ? SMALL : LARGE;
  const down = small ? 5 : 7;
  if (!known(words, small)) return typeof document === "undefined" ? { holes: [], across: 1, down } : read(words.trim(), small ? 9 : 12);
  const holes: [number, number][] = [];
  let x = 0;
  for (const ch of plain(words.trim())) {
    for (const column of face[ch] ?? [0, 0]) {
      for (let y = 0; y < 8; y++) if (column & (1 << y)) holes.push([x, y]);
      x++;
    }
    x++;
  }
  return { holes, across: Math.max(1, x - 1), down };
}
