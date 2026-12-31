/*
 * A sampler drawn in letters: THANK YOU, a street of three houses, trees, and a border. Drawn with a few
 * loops here so it can be changed; what the part is given is an array of strings.
 */
const W = 67;
const H = 51;
const FONT: Record<string, string> = {
  T: "11111 00100 00100 00100 00100 00100 00100", H: "10001 10001 10001 11111 10001 10001 10001", A: "01110 10001 10001 11111 10001 10001 10001",
  N: "10001 11001 11001 10101 10011 10011 10001", K: "10001 10010 10100 11000 10100 10010 10001", Y: "10001 10001 01010 00100 00100 00100 00100",
  O: "01110 10001 10001 10001 10001 10001 01110", U: "10001 10001 10001 10001 10001 10001 01110",
};
function draw() {
  const g = Array.from({ length: H }, () => new Array<string>(W).fill("."));
  const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const box = (x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };
  const rows = (x: number, y: number, art: string[]) => art.forEach((r, j) => [...r].forEach((c, i) => c !== "." && put(x + i, y + j, c)));

  /* the border: a line, and diamonds inside it */
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) put(x, y, "b");
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) put(x, y, "b");
  const gem = (x: number, y: number, c: string) => { put(x, y - 1, c); put(x - 1, y, c); put(x + 1, y, c); put(x, y + 1, c); put(x, y, "y"); };
  for (let i = 0; i < 16; i++) for (const y of [3, H - 4]) gem(3 + i * 4, y, i % 2 ? "r" : "b");
  for (let i = 1; i < 11; i++) for (const x of [3, W - 4]) gem(x, 3 + i * 4, i % 2 ? "r" : "b");

  /* the words */
  let x = 8;
  for (const l of "THANK YOU") {
    if (l === " ") { x += 3; continue; }
    FONT[l].split(" ").forEach((r, j) => [...r].forEach((c, i) => c === "1" && put(x + i, 8 + j, "b")));
    x += 6;
  }

  /* a street */
  const ground = 41;
  const house = (hx: number, w: number, tall: number, wall: string, roof: string, door: string) => {
    const top = ground - tall;
    const half = (w + 1) / 2;
    for (let j = 0; j < half; j++) box(hx + j - 1, top - 1 - j, w + 2 - j * 2, 1, roof);
    box(hx, top, w, tall, wall);
    const mid = hx + (w - 3) / 2;
    box(mid, ground - 5, 3, 5, door);
    put(mid + 2, ground - 3, "y");
    for (let y = top + 2; y < ground - 6; y += 5) for (const wx of [hx + 1, hx + w - 4]) { box(wx, y, 3, 3, "w"); put(wx + 1, y + 1, "n"); }
    if (tall > 12) for (const wx of [hx + 1, hx + w - 4]) if (wx + 2 < mid || wx > mid + 2) { box(wx, ground - 5, 2, 2, "w"); }
  };
  box(17, 20, 2, 7, "n");
  house(9, 11, 14, "r", "n", "b");
  house(28, 11, 17, "y", "b", "g");
  house(47, 11, 14, "b", "r", "y");
  const pine = (px: number, tall: number) => { for (let j = 0; j < tall; j++) { const w = Math.floor((j % 4) * 0.9 + j / 3.4); box(px - w, ground - 2 - tall + j, w * 2 + 1, 1, "g"); } box(px, ground - 2, 1, 2, "n"); };
  pine(24, 12);
  pine(43, 12);
  rows(41, 18, ["..yyy", ".yyyyy", ".yyyyy", ".yyyyy", "..yyy"]);
  for (const [bx, by] of [[8, 18], [21, 19], [54, 18]]) rows(bx, by, ["n...n", ".n.n.", "..n.."]);
  for (let i = 7; i < W - 7; i++) { put(i, ground, "g"); if (i % 2) put(i, ground + 1, "g"); }
  /* flowers in front */
  for (let i = 0; i < 9; i++) { const fx = 9 + i * 6; put(fx, ground + 1, "g"); rows(fx - 1, ground + 2, i % 2 ? ["r.r", "rrr", ".g."] : ["y.y", "yyy", ".g."]); }
  return g.map((r) => r.join(""));
}
export const thanks = draw();
export const wools = { b: "#3a66ee", r: "#d5343f", y: "#f3b61f", g: "#1c8455", n: "#4a3a3c", w: "#cfe3f7" };

/** Names made up for the example: a first name and a town, never a real list. */
const FIRST = "Amina Tomas Priya Joon Ada Kwame Mei Luca Noor Ines Oskar Leila Dev Freya Mateo Sana Ravi Elin Yusuf Clara Bao Nadia Felix Zuri Hana Emre Rosa Ikenna Maja Omar Lucia Anders Tara Kofi Yuki Pavel Asha Niko Selma Arlo Farah Jonas Lien Marco Edie Tariq Vera Milo Aiko Sara".split(" ");
const TOWNS = "Leeds Porto Kochi Osaka Lagos Lima Oslo Cork Izmir Bergen Quito Pune Ghent Accra Turku Hobart".split(" ");
export const crowd = (n: number) => Array.from({ length: n }, (_, i) => ({ name: FIRST[(i * 17 + Math.floor(i / 50) * 7) % FIRST.length], note: TOWNS[(i * 5 + Math.floor(i / 16)) % TOWNS.length] }));
