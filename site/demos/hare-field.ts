/* A photograph for the examples: a hare in a field, early. The text of an SVG, 320 by 220. */

const r = (n: number) => Math.round(n * 10) / 10;
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function hare() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice"><rect width="320" height="220" fill="#dff0e6"/><circle cx="62" cy="52" r="22" fill="#fff6d2"/><path d="M0 92c40 -20 90 -22 140 -8s110 4 180 -14v60H0z" fill="#9cc4a0"/><path d="M0 108c60 -14 120 -6 170 -2s100 -4 150 -12v40H0z" fill="#6ea37a"/>`;
  for (const [x, y, q] of [[228, 96, 1], [252, 92, 1.3], [282, 94, 0.9], [24, 106, 0.8]]) s += `<path d="M${x} ${y}v8" stroke="#5b4630" stroke-width="3"/><ellipse cx="${x}" cy="${y - 8 * q}" rx="${10 * q}" ry="${12 * q}" fill="#4c7d58"/>`;
  s += `<path d="M0 124c80 -12 220 -12 320 0v96H0z" fill="#ecca68"/><path d="M0 150c90 -10 230 -10 320 0v70H0z" fill="#e2b94e"/>`;
  for (let i = 0; i < 70; i++) { const x = chance(i * 3 + 1) * 320, y = 132 + chance(i * 5 + 2) * 86; s += `<path d="M${r(x)} ${r(y)}l${r(-2 + chance(i) * 4)} ${r(-8 - (y - 130) * 0.14)}" stroke="${i % 3 ? "#c99a32" : "#f8e29a"}" stroke-width="1.8" stroke-linecap="round"/>`; }
  for (const [x, y] of [[40, 176], [58, 190], [262, 186], [286, 172], [246, 200], [84, 200]]) s += `<path d="M${x} ${y}v14" stroke="#5f8a4e" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="#e2503d"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.6" fill="#f58a78"/>`;
  s += `<g transform="translate(160 196)"><ellipse cy="2" rx="40" ry="6" fill="#8a6418" opacity=".35"/><path d="M-30 0c-10 -4 -10 -18 0 -20c-4 -24 16 -42 34 -42c6 0 12 -4 14 -10c-6 -12 -10 -34 -3 -36c7 -1 9 16 9 28c4 -14 12 -28 17 -25c5 4 -3 20 -9 29c10 2 16 10 16 17c0 7 -8 9 -16 8c-3 9 -6 15 -5 23c1 9 5 14 11 18l1 10z" fill="#9a7048"/><path d="M4 -62c6 0 12 -4 14 -10c-6 -12 -10 -34 -3 -36c3 0 5 3 6 8c-2 10 -1 20 1 30c0 10 -14 16 -22 22c-14 10 -24 26 -20 48h-10c-10 -4 -10 -18 0 -20c-4 -24 16 -42 34 -42z" fill="#b88a5c"/><circle cx="33" cy="-66" r="2.6" fill="#2a1a10"/><circle cx="32.2" cy="-66.8" r=".9" fill="#fff"/><path d="M-36 -8a7 7 0 1 0 6 -11" fill="#fff6e4"/><path d="M0 0c2 -14 -4 -24 -14 -28" stroke="#7d5836" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
  for (let i = 0; i < 22; i++) { const x = 104 + i * 5.4; s += `<path d="M${r(x)} 212l${r(-3 + chance(i) * 6)} ${r(-18 - chance(i * 3) * 12)}" stroke="${i % 2 ? "#d4a63c" : "#f4d98a"}" stroke-width="2.2" stroke-linecap="round"/>`; }
  return s + "</svg>";
}
