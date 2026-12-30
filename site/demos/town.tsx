/*
 * A small harbour town, drawn for the examples that need a map. The blocks are laid on a grid that leans, and a
 * few are cut in two, so it looks built and not printed. No real place.
 */
const W = 900, H = 980;
/** The same numbers every time. */
const seed = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const CX = 64, CY = 50;
const blocks: { x: number; y: number; w: number; h: number; tone: number }[] = [];
for (let i = -6; i < 20; i++)
  for (let j = -11; j < 26; j++) {
    const s = seed(i * 31 + j * 7);
    const x = i * CX, y = j * CY, w = CX - (i % 4 === 3 ? 17 : 9), h = CY - (j % 5 === 2 ? 17 : 9);
    // the square and the park have no houses
    if ((i === 7 || i === 8) && (j === 8 || j === 9)) continue;
    if (i >= 10 && i <= 12 && j >= 11 && j <= 14) continue;
    if (s > 0.72) blocks.push({ x, y, w: w * 0.46, h, tone: s }, { x: x + w * 0.54, y, w: w * 0.46, h, tone: seed(s * 90) });
    else if (s > 0.5) blocks.push({ x, y, w, h: h * 0.44, tone: s }, { x, y: y + h * 0.56, w, h: h * 0.44, tone: seed(s * 50) });
    else blocks.push({ x, y, w, h, tone: s });
  }

/** All of them as two shapes, so there is little for the browser to carry about. */
const shape = (pale: boolean) => blocks.filter((b) => b.tone > 0.86 === pale).map((b) => `M${b.x + 2} ${b.y + 2}h${(b.w - 4).toFixed(1)}v${(b.h - 4).toFixed(1)}h${(4 - b.w).toFixed(1)}Z`).join("");
const [plain, pale] = [shape(false), shape(true)];

/** A line, or a pin, that keeps most of its size however far away the town is. */
export const keep = "pow(var(--moon-sheet-scale, 1), -0.78)";
const line = (px: number) => `calc(${px}px * ${keep})`;

export function Town({ route, done, children }: { route?: string; done?: string; children?: React.ReactNode }) {
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden className="block overflow-visible">
      <rect x="-500" y="-500" width={W + 1000} height={H + 1000} className="fill-[#e4e8ee] dark:fill-[#20242c]" />
      <g transform="rotate(-13 450 490)">
        <path d={plain} strokeWidth="4" strokeLinejoin="round" className="fill-[#f8f9fb] stroke-[#f8f9fb] dark:fill-[#15181e] dark:stroke-[#15181e]" />
        <path d={pale} strokeWidth="4" strokeLinejoin="round" className="fill-[#eceff4] stroke-[#eceff4] dark:fill-[#1b1f26] dark:stroke-[#1b1f26]" />
        <rect x="639" y="549" width="185" height="195" rx="14" className="fill-[#d3ecd9] dark:fill-[#17322a]" />
        <path d="M652 735c30-40 34-80 70-96s60-46 88-82" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-[#f3faf4] dark:stroke-[#20443a]" />
        {[[668, 574], [686, 590], [664, 604], [790, 640], [772, 662], [800, 676], [742, 700], [700, 566], [782, 716], [806, 712]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={6 + (i % 3) * 1.6} className="fill-[#b4dcbf] dark:fill-[#20493c]" />
        ))}
      </g>
      {/* the harbour, and its two piers */}
      <path d="M-500 560C-200 560-70 596 0 610 70 624 120 668 176 742s96 128 190 164 190 28 290 74 200 200 240 500H-500Z" className="fill-[#bcd9f7] dark:fill-[#132a47]" />
      <path d="M-500 560C-200 560-70 596 0 610 70 624 120 668 176 742s96 128 190 164 190 28 290 74 200 200 240 500" fill="none" strokeWidth="7" className="stroke-[#f8f9fb] dark:stroke-[#2a303b]" />
      <path d="m150 716-64 52M270 838l-52 66" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-[#f8f9fb] dark:stroke-[#2a303b]" />
      <text x="70" y="880" fontSize="15" letterSpacing=".04em" fontStyle="italic" className="fill-[#5a86b5] dark:fill-[#6c93c2]">Harbour</text>
      <g transform="rotate(-13 450 490)" fontSize="11.500" fontWeight="520" className="fill-[#7a8290] dark:fill-[#7e8696]">
        <text x="700" y="640">Fair Park</text>
        <text x="466" y="455">Fish Square</text>
      </g>
      {route && (
        <>
          <path d={route} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: line(11) }} className="stroke-white dark:stroke-[#0d0f13]" />
          <path d={route} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: line(6.5) }} className="stroke-[#2f5bff] dark:stroke-[#7f9bff]" />
        </>
      )}
      {done && <path d={done} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: line(6.5) }} className="stroke-[#0c0d10] dark:stroke-white" />}
      {children}
    </svg>
  );
}

/** A point given on the leaning grid, as it is on the page. */
export const spot = (gx: number, gy: number) => {
  const a = (-13 * Math.PI) / 180;
  const x = gx * CX - 4.5 - 450, y = gy * CY - 4.5 - 490;
  return { x: 450 + x * Math.cos(a) - y * Math.sin(a), y: 490 + x * Math.sin(a) + y * Math.cos(a) };
};
export const way = (...points: [number, number][]) => points.map(([x, y], i) => { const p = spot(x, y); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("");
export const around = (points: [number, number][], air = 0) => {
  const ps = points.map(([x, y]) => spot(x, y));
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
  const x = Math.min(...xs) - air, y = Math.min(...ys) - air;
  return { x, y, width: Math.max(...xs) + air - x, height: Math.max(...ys) + air - y };
};
