/*
 * What is behind the glass of a shop, and the people who come to it: for the shop front in Opening hours.
 */

const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const r1 = (n: number) => Math.round(n * 10) / 10;
const PAINTS = ["#e2503d", "#3a8fc4", "#f2c03c", "#257350", "#ef8fac", "#fdf3dc", "#8b5a3c", "#5f8f95"];

/** Five shelves of things, three windows wide: books, rolls of paper, boxes, and brushes in a pot. The text of an SVG, 180 by 216. */
export function shelves() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 216" preserveAspectRatio="none"><path fill="#ffe6a0" d="M0 0h180v216H0z"/>`;
  for (let w = 0; w < 3; w++)
    for (let i = 0; i < 5; i++) {
      const y = 42 + i * 43;
      let x = w * 60 + 3;
      for (let k = 0; x < w * 60 + 51 && k < 9; k++) {
        const q = chance(w * 31 + i * 7 + k * 3);
        const paint = PAINTS[Math.floor(chance(w * 17 + i * 5 + k) * 8)]!;
        const other = PAINTS[(k + i + w) % 8]!;
        const kind = Math.floor(chance(w * 3 + i * 11 + k * 5) * 4);
        if (kind === 0) {
          const [wide, tall] = [r1(7 + q * 4), r1(15 + q * 13)];
          s += `<path fill="${paint}" d="M${r1(x)} ${y}v-${tall}h${wide}v${tall}z"/><path fill="#fff" opacity=".7" d="M${r1(x + 1.6)} ${r1(y - tall + 4)}h${r1(wide - 3.2)}v2h-${r1(wide - 3.2)}z"/>`;
          x += wide + 1;
        } else if (kind === 1) {
          s += [[5, 5, paint], [15.5, 5, other], [10.2, 14, "#fdf3dc"]].map(([a, b, c]) => `<circle cx="${r1(x + Number(a))}" cy="${y - Number(b)}" r="3.5" fill="none" stroke="${c}" stroke-width="3"/>`).join("");
          x += 22;
        } else if (kind === 2) {
          s += `<path fill="${paint}" d="M${r1(x)} ${y}v-7h15v7z"/><path fill="${other}" d="M${r1(x + 1)} ${y - 7}v-6h13v6z"/><path fill="#fdf3dc" d="M${r1(x + 2)} ${y - 13}v-5h11v5z"/>`;
          x += 17;
        } else {
          s += `<path fill="${paint}" stroke="${paint}" stroke-width="1.6" d="M${r1(x + 1)} ${y}v-11h8v11zM${r1(x + 3)} ${y - 11}v-11M${r1(x + 5)} ${y - 11}v-15M${r1(x + 7)} ${y - 11}v-12"/>`;
          x += 11;
        }
      }
      s += `<path fill="#b98352" d="M${w * 60} ${y}h60v4h-60z"/><path opacity=".14" d="M${w * 60} ${y + 4}h60v2.5h-60z"/>`;
    }
  return `${s}</svg>`;
}

/** What each of them has on, and how they look. After the sixth they begin again. */
const LOOKS = [
  { coat: "#257350", legs: "#26333a", hair: "#2a1a14", skin: "#9c6b47" },
  { coat: "#f2b92e", legs: "#3b4a63", hair: "#8a4b2a", skin: "#f0c7a0" },
  { coat: "#3a8fc4", legs: "#4a3a34", hair: "#1e1a1c", skin: "#d9a37a" },
  { coat: "#e2503d", legs: "#2c3b36", hair: "#c9c3b6", skin: "#e5b088" },
  { coat: "#6a4a3a", legs: "#26333a", hair: "#17151a", skin: "#68442d" },
  { coat: "#ef8fac", legs: "#4a5060", hair: "#a9713a", skin: "#f4d0ae" },
];

/** Their face, on a mark the size of a button. */
export function Caller({ who, ...props }: { who: number } & React.ComponentProps<"svg">) {
  const { coat, hair, skin } = LOOKS[who % LOOKS.length]!;
  return (
    <svg viewBox="0 0 20 20" aria-hidden focusable="false" {...props}>
      <circle cx={10} cy={10} r={10} fill="#fff8ec" />
      <path d="M3 15.6C4 12 6.5 11.2 10 11.2S16 12 17 15.6A9 9 0 0 1 3 15.6Z" fill={coat} />
      <circle cx={10} cy={7.6} r={3.7} fill={skin} />
      <path d="M6 7.3C5.8 1.8 14.2 1.8 14 7.3C12 5.7 8 5.7 6 7.3Z" fill={hair} />
    </svg>
  );
}

/** All of them, on the pavement. Somebody who has been in has a bag. */
export function Passer({ who, bag, ...props }: { who: number; bag?: boolean } & React.ComponentProps<"svg">) {
  const { coat, legs, hair, skin } = LOOKS[who % LOOKS.length]!;
  return (
    <svg viewBox="-22 -102 44 106" aria-hidden focusable="false" {...props}>
      <ellipse cx={3} cy={0.5} rx={19} ry={3} fillOpacity={0.16} />
      <path d="M-4.6 -2L-5.2 -42M4.6 -2L5.2 -42" stroke={legs} strokeWidth={8} strokeLinecap="round" />
      <path d="M-9 1.2h6.5M3 1.2h6.5" stroke="#26333a" strokeWidth={4} strokeLinecap="round" />
      <path d="M-2.5 -84h5v9h-5z" fill={skin} />
      <path d="M-11.5 -36C-12.5 -54 -13.5 -66 -11 -73C-9 -77.5 -5 -78.5 0 -78.5S9 -77.5 11 -73C13.5 -66 12.5 -54 11.5 -36Z" fill={coat} />
      <path d="M3 -78.3C7.5 -78 10 -76 11 -73C13.5 -66 12.5 -54 11.5 -36H5.5C7.5 -52 7.5 -68 3 -78.3Z" fillOpacity={0.14} />
      <path d="M-11.5 -71C-15 -62 -15.5 -53 -14.5 -43M11.5 -71C15 -62 15.5 -53 14.5 -43" fill="none" stroke={coat} strokeWidth={5.6} strokeLinecap="round" />
      <circle cx={-14.4} cy={-39.5} r={2.8} fill={skin} />
      <circle cx={14.4} cy={-39.5} r={2.8} fill={skin} />
      <ellipse cy={-89} rx={6.6} ry={7.6} fill={skin} />
      <path d="M-7.2 -89C-8.6 -101 8.6 -101 7.2 -89C5.5 -93.5 1 -94 -1.5 -93.5C-4 -93 -6.4 -92 -7.2 -89Z" fill={hair} />
      {bag && (
        <>
          <path d="M8.5 -37h13v16h-13z" fill="#b98352" />
          <path d="M8.5 -37h13v3.6h-13z" fill="#d9a877" />
          <path d="M11.5 -37v-4h7v4" fill="none" stroke="#8b5a3c" strokeWidth={1.5} />
        </>
      )}
    </svg>
  );
}
