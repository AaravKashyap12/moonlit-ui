/* The top of an oak table, seen from above, with the light of a window lying on it. The text of an SVG, 860 by 480. */

const r = (n: number) => Math.round(n * 10) / 10;
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function tableTop() {
  const tones = ["#cfa06a", "#c79560", "#d4a873", "#ca9a64"]; let s = `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="480" viewBox="0 0 860 480" preserveAspectRatio="xMidYMid slice"><rect width="860" height="480" fill="#cb9b65"/>`;
  for (let p = 0; p < 4; p++) { const y = p * 120; s += `<path d="M0 ${y}h860v120H0z" fill="${tones[p]}"/>`;
    for (let i = 0; i < 9; i++) { const gy = y + 8 + i * 12.5 + chance(p * 13 + i) * 5, a = 2 + chance(p * 5 + i * 3) * 5, q = chance(p + i * 7) * 200; let d = `M-10 ${r(gy)}`; for (let x = 0; x <= 860; x += 86) d += `S${x + 20} ${r(gy + Math.sin((x + q) / 130) * a)} ${x + 60} ${r(gy + Math.sin((x + 60 + q) / 130) * a)}`; s += `<path d="${d}" fill="none" stroke="${i % 3 ? "#b27f48" : "#dfb988"}" stroke-width="${r(0.8 + chance(i + p) * 1.6)}" opacity="${r(0.28 + chance(i * 9 + p) * 0.3)}"/>`; }
    const kx = 120 + chance(p * 31 + 3) * 620, ky = y + 62; s += `<g fill="none" stroke="#a06f3c" opacity=".5"><ellipse cx="${r(kx)}" cy="${ky}" rx="13" ry="5" fill="#a87743"/><ellipse cx="${r(kx)}" cy="${ky}" rx="24" ry="9"/><ellipse cx="${r(kx)}" cy="${ky}" rx="40" ry="14" opacity=".6"/></g>`;
    s += `<path d="M0 ${y}h860v2H0z" fill="#8a5a2c" opacity=".55"/><path d="M0 ${y + 2}h860v1.5H0z" fill="#f0cf9f" opacity=".5"/>`; }
  // the window's light: six panes, leaning
  s += `<g fill="#fff3cc" opacity=".34">`; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 250 + i * 148 - j * 92, y = 18 + j * 196; s += `<path d="M${x} ${y}h132l-84 180h-132z"/>`; } s += `</g>`;
  return s + "</svg>";
}
