/*
 * A harbour late in the evening: the ferry coming in, and a bus that waits for it. It goes with the piece that Article
 * has in it until you give it one of your own. 1320 by 300, as the text of an SVG.
 */
const r = (n: number) => Math.round(n * 10) / 10;
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function house(x: number, y: number, w: number, h: number, wall: string, roof: string, n: number) {
  const d = Math.round(w * 0.24); let s = `<path d="M${x} ${y - h}h${w}v${h}h${-w}z" fill="${wall}"/><path d="M${x + w - d} ${y - h}h${d}v${h}h${-d}z" fill="#3a2a3a" opacity=".13"/><path d="M${x - 4} ${y - h}l${w / 2 + 4} ${-w * 0.42}l${w / 2 + 4} ${w * 0.42}z" fill="${roof}"/><path d="M${x + w / 2} ${r(y - h - w * 0.42)}l${w / 2 + 4} ${w * 0.42}h${-(w / 2) + 6}z" fill="#3a1a1a" opacity=".16"/>`;
  const cols = Math.max(1, Math.round(w / 24)), rows = Math.max(1, Math.round(h / 30));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const wx = x + (w / cols) * (i + 0.5) - 5, wy = y - h + 10 + j * (h / rows), on = chance(n * 13 + i * 7 + j * 3) < 0.42; s += `<rect x="${r(wx)}" y="${r(wy)}" width="10" height="13" fill="${on ? "#ffe58a" : "#5f7f86"}"/>`; }
  return s;
}
const person = (x: number, y: number, h: number, coat: string, leg: string, n: number, bag?: string) => { const k = h / 46; return `<g transform="translate(${x} ${y}) scale(${r(k * 10) / 10})"><path d="M-4 0V-20M4 0V-20" stroke="${leg}" stroke-width="5" stroke-linecap="round"/><path d="M-7 -18c-1 -10 0 -18 7 -18s8 8 7 18z" fill="${coat}"/><circle cy="-41" r="5" fill="${["#f0c7a0", "#9c6b47", "#d9a37a", "#6b4630"][n % 4]}"/><path d="M-5.4 -42c0 -7 10.8 -7 10.8 0c-3 -2 -8 -2 -10.8 0z" fill="${["#3a2418", "#1e1a1c", "#a8662d", "#e9e2d2"][(n * 3) % 4]}"/>${bag ? `<rect x="7" y="-15" width="11" height="13" rx="2" fill="${bag}"/><path d="M10 -15v-3h5v3" fill="none" stroke="${bag}" stroke-width="1.6"/>` : ""}</g>`; };
export function harbour() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="300" viewBox="0 0 1320 300" preserveAspectRatio="none">`;
  s += `<defs><linearGradient id="k" x2="1"><stop stop-color="#fff0b0"/><stop offset=".45" stop-color="#ffdf9a"/><stop offset="1" stop-color="#f9c9b4"/></linearGradient><linearGradient id="w" x2="1"><stop stop-color="#8fcdbb"/><stop offset=".6" stop-color="#3f9c94"/><stop offset="1" stop-color="#2f8580"/></linearGradient></defs>`;
  s += `<rect width="1320" height="300" fill="url(#k)"/><circle cx="118" cy="128" r="36" fill="#fff8dc"/>`;
  // long clouds, lit from below
  s += `<g fill="#fff" opacity=".62"><rect x="196" y="58" width="168" height="18" rx="9"/><rect x="232" y="44" width="84" height="20" rx="10"/><rect x="338" y="88" width="120" height="15" rx="7.5"/><rect x="752" y="44" width="176" height="18" rx="9"/><rect x="806" y="30" width="78" height="22" rx="11"/></g>`;
  // a far coast
  s += `<path d="M0 162c60 -14 130 -16 200 -6s150 -20 250 -8s140 4 190 14v20H0z" fill="#c8b6a0" opacity=".7"/>`;
  // the sea
  s += `<rect y="160" width="700" height="140" fill="url(#w)"/>`;
  for (let i = 0; i < 26; i++) { const y = 168 + chance(i + 2) * 112, x = 30 + chance(i * 3 + 1) * 176, w = 14 + chance(i * 5) * 50 * (1 - (y - 168) / 260); s += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="3" rx="1.5" fill="#fff8dc" opacity=".75"/>`; }
  for (let i = 0; i < 30; i++) s += `<rect x="${r(220 + chance(i * 2 + 9) * 440)}" y="${r(176 + chance(i * 7 + 4) * 110)}" width="${r(18 + chance(i) * 34)}" height="2.6" rx="1.3" fill="#d6f0e2" opacity=".36"/>`;
  // the light at the end of the mole
  s += `<path d="M520 196h190v18H506z" fill="#8c8377"/><path d="M506 214h204v8H500z" fill="#5e574f" opacity=".7"/><path d="M540 196l5 -74h20l5 74z" fill="#fdf7e8"/><path d="M543 158h24l1.4 18h-27zM545 122h20l1 16h-22z" fill="#d8402f"/><path d="M558 122h7l5 74h-10z" fill="#3a2a3a" opacity=".14"/><rect x="546" y="106" width="18" height="16" fill="#ffe58a"/><path d="M542 106h26l-13 -12z" fill="#d8402f"/>`;
  // the ferry
  s += `<g transform="translate(262 128)"><path d="M-8 44h206l-22 34H18z" fill="#fbf7ea"/><path d="M-3 52h197l-5 8H2z" fill="#17777a"/><path d="M150 44h48l-22 34h-32z" fill="#3a2a3a" opacity=".13"/><path d="M14 20h142l10 24H8z" fill="#fff"/><path d="M40 2h84l8 18H34z" fill="#fff"/><path d="M134 20h22l10 24h-26z" fill="#3a2a3a" opacity=".12"/><path d="M88 -24h22l4 26H86z" fill="#d8402f"/><path d="M88 -24h22l1 7H87.500z" fill="#26333a"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${20 + i * 15}" y="27" width="9" height="10" fill="#ffe58a"/>`).join("")}${[46, 60, 74, 88, 102].map((x) => `<rect x="${x}" y="7" width="9" height="8" fill="#5f7f86"/>`).join("")}<path d="M-30 82c26 -8 70 -6 110 -4s90 0 130 6" stroke="#eafaf0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/><path d="M100 -32c-8 -12 10 -18 24 -16c10 -10 30 -6 34 4" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".6"/></g>`;
  // the hill, and the town on it
  s += `<path d="M660 190c60 -32 96 -78 180 -98s190 -40 300 -30s130 10 180 14V300H660z" fill="#8fae6c"/><path d="M700 210c100 -40 160 -66 260 -74s240 -20 360 -6V300H700z" fill="#6f9a5c"/>`;
  s += ([[792, 128, 40, 44, "#fdf3dc", "#b5523c"], [842, 118, 34, 52, "#f6bfae", "#8e4434"], [884, 112, 44, 40, "#fff8e8", "#b5523c"], [1008, 92, 36, 42, "#f4d06f", "#8e4434"], [1052, 88, 46, 54, "#fdf3dc", "#b5523c"], [1106, 92, 34, 38, "#f6bfae", "#8e4434"], [1210, 92, 40, 46, "#fff8e8", "#8e4434"], [1258, 94, 44, 40, "#f4d06f", "#b5523c"]] as const).map((h, i) => house(h[0], h[1] + 26, h[2], h[3], h[4], h[5], i)).join("");
  s += `<path d="M952 128v-62h22v62zM950 66l13 -34l13 34z" fill="#fdf3dc"/><path d="M950 66l13 -34l13 34z" fill="#5f7f86"/><path d="M963 32l13 34h-13z" fill="#26333a" opacity=".2"/><circle cx="963" cy="80" r="6" fill="#fff"/><path d="M963 76v4h3" stroke="#26333a" stroke-width="1.6" fill="none"/>`;
  for (const [x, y, q] of [[770, 162, 1], [934, 146, 0.9], [1160, 124, 1.1], [1188, 130, 0.8], [1306, 134, 1], [728, 184, 0.7]]) s += `<g transform="translate(${x} ${y}) scale(${q})"><path d="M0 0V-22" stroke="#6b4630" stroke-width="5"/><path d="M-20 -22c-4 -16 8 -22 10 -32c6 -10 20 -8 22 2c12 6 12 22 6 30c-6 8 -32 8 -38 0z" fill="#4c7d4a"/><path d="M4 -62c8 0 12 6 8 10c12 6 12 22 6 30c-4 5 -12 7 -20 7c14 -14 12 -30 6 -47z" fill="#2f5c38" opacity=".5"/></g>`;
  // the quay
  s += `<path d="M660 206h660v94H660z" fill="#e9dcc2"/><path d="M660 206h660v10H660z" fill="#f8efdb"/><path d="M660 216h14v84h-14z" fill="#b9a98a"/>`;
  for (let i = 0; i < 13; i++) s += `<path d="M${676 + i * 52} 262h40" stroke="#cdbd9c" stroke-width="4" stroke-linecap="round"/>`;
  s += `<path d="M690 206v-12h12v12zM736 206v-12h12v12z" fill="#26333a"/><path d="M687 194h18v-5h-18zM733 194h18v-5h-18z" fill="#3d4d55"/>`;
  // the shelter, and the bus
  s += `<path d="M1184 240V154M1282 240V154" stroke="#26333a" stroke-width="6"/><path d="M1176 148h116v10h-116z" fill="#17777a"/><path d="M1190 160h86v56h-86z" fill="#fff" opacity=".42"/><path d="M1196 220h74v8h-74z" fill="#8b5a3c"/>`;
  s += `<ellipse cx="1020" cy="270" rx="150" ry="8" fill="#3a2a1a" opacity=".2"/><g transform="translate(884 150)"><path d="M10 0H248a14 14 0 0 1 14 14V108H-4V16A16 16 0 0 1 10 0z" fill="#e04a37"/><path d="M10 0H248a14 14 0 0 1 14 14v4H-4v-2A16 16 0 0 1 10 0z" fill="#f2735f"/><path d="M-4 74H262v12H-4z" fill="#fff3d6"/><path d="M206 18h56v90h-56z" fill="#3a1a1a" opacity=".12"/><path d="M4 24h32v38H-2z" fill="#bfe3e4"/>${[46, 84, 122, 160, 198].map((x) => `<rect x="${x}" y="24" width="31" height="32" rx="3" fill="#ffe58a"/>`).join("")}${[58, 136, 174].map((x, i) => `<circle cx="${x + 4}" cy="44" r="6" fill="${["#9c6b47", "#f0c7a0", "#6b4630"][i]}"/><path d="M${x - 5} 56c0 -8 18 -8 18 0z" fill="${["#2f8580", "#c9503d", "#5b4a7a"][i]}"/>`).join("")}<path d="M236 24h20v84h-20z" fill="#bfe3e4"/><path d="M246 24v84" stroke="#e04a37" stroke-width="3"/><circle cx="42" cy="110" r="18" fill="#26333a"/><circle cx="42" cy="110" r="8" fill="#b9c4c8"/><circle cx="208" cy="110" r="18" fill="#26333a"/><circle cx="208" cy="110" r="8" fill="#b9c4c8"/><circle cx="-1" cy="92" r="5" fill="#fff6c8"/><rect x="58" y="5" width="96" height="12" rx="3" fill="#26333a"/><path d="M66 11h80" stroke="#ffe58a" stroke-width="3.4" stroke-dasharray="9 5"/></g>`;
  s += person(770, 250, 62, "#2f8580", "#26333a", 1, "#8b5a3c") + person(806, 256, 58, "#c9503d", "#3a2a3a", 2) + person(836, 250, 64, "#f2c03c", "#26333a", 3, "#26333a") + person(1214, 246, 58, "#5f7f86", "#3a2a3a", 0);
  // a hare on the hill
  s += `<path transform="translate(716 190) scale(.8)" d="M0 0c-7 0 -12 4 -12 10c0 5 4 7 9 7h12c5 0 7 -3 6 -7c-1 -4 -4 -5 -6 -7c3 -1 5 -4 4 -7c-1 -2 -3 -3 -5 -3c2 -5 3 -11 1 -12c-3 -1 -5 6 -5 11c-1 -5 -4 -10 -6 -9c-2 1 0 7 3 11c-2 2 -2 4 -1 6z" fill="#7d5a3c"/>`;
  return s + "</svg>";
}
