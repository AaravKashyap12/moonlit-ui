/*
 * A sand timer and a stack of coins: how long something takes and what it costs, as things you can see the size of.
 *
 * A timer holds as much sand as it has seconds, so one that runs six times as long is six times as big by what’s in it,
 * and not by how tall it stands. The glass is turned round its neck, half and half, so it can be stood on either end.
 */

/** From the neck to a cap, and how wide the glass is at its widest, where the whole of it is a hundred tall. */
const HALF = 40;
const WIDE = 20;
const NECK = 1.1;
/** How much of one half the sand fills. */
const FULL = 0.74;

/** How wide the glass is, from a cap (0) to the neck (1). */
const wide = (u: number) => NECK + (WIDE - NECK) * (u < 0.3 ? 0.84 + 0.16 * Math.sin((Math.PI / 2) * (u / 0.3)) : (0.5 + 0.5 * Math.cos(Math.PI * ((u - 0.3) / 0.7))) ** 0.8);
/** What is in it from the cap up to each of eighty levels. */
const STEPS = 80;
const HOLDS = Array.from({ length: STEPS }, (_, i) => wide((i + 0.5) / STEPS) ** 2).reduce<number[]>((all, v) => [...all, all[all.length - 1]! + v], [0]);
/** How high that much of it stands. */
function level(part: number) {
  const v = Math.min(1, Math.max(0, part)) * HOLDS[STEPS]!;
  let i = 1;
  while (i < STEPS && HOLDS[i]! < v) i++;
  return (i - 1 + (v - HOLDS[i - 1]!) / (HOLDS[i]! - HOLDS[i - 1]! || 1)) / STEPS;
}
const r2 = (n: number) => Math.round(n * 100) / 100;
const GLASS = (() => {
  const half = Array.from({ length: 25 }, (_, i) => [wide(i / 24), -HALF * (1 - i / 24)] as const);
  const right = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [x, -y] as const)];
  return `M${[...right, ...[...right].reverse().map(([x, y]) => [-x, y] as const)].map(([x, y]) => `${r2(x)} ${r2(y)}`).join("L")}Z`;
})();

/** What’s still up there, with a dip where it runs out. */
function above(part: number, running: boolean) {
  if (part < 0.0005) return "";
  const y = -HALF * (1 - level(1 - part * FULL));
  const dip = running ? Math.min(4.6, -y * 0.5) : 0.4;
  return `M-22 ${r2(y)}Q0 ${r2(y + dip * 2)} 22 ${r2(y)}L22 0L-22 0Z`;
}
const top = (part: number) => HALF * (1 - level(part * FULL));
/** What has come down, in a heap. */
function below(part: number) {
  if (part < 0.0005) return "";
  const [y, heap] = [top(part), Math.min(3.4, part * 30)];
  return `M-22 ${r2(y + heap)}Q0 ${r2(y - heap * 1.7)} 22 ${r2(y + heap)}L22 ${HALF}L-22 ${HALF}Z`;
}
/** Where the sand is when this much of it has run. The first of it is paler. */
const sandAt = (gone: number, first: number) => {
  const running = gone > 0 && gone < 1;
  return { "up": above(1 - gone, running), "up-first": above(Math.max(0, first - gone), running), "down": below(gone), "down-first": below(Math.min(first, gone)), "falls": running ? `M0 -3V${r2(top(gone) - 2)}` : "" };
};

/** Moves the sand in a timer that’s on the page, and turns the timer, in degrees. Nothing else has to know. */
export function pour(svg: SVGSVGElement, gone: number, first: number, turned = 0) {
  for (const [k, d] of Object.entries(sandAt(gone, first))) svg.querySelector(`[data-sand="${k}"]`)?.setAttribute("d", d);
  svg.querySelector('[data-sand="falls"]')?.setAttribute("data-first", gone < first ? "" : "no");
  const s = Number(svg.dataset.scale);
  // picked up, turned, and put down again
  svg.querySelector(".moon-sand-timer")!.setAttribute("transform", `${svg.dataset.place} translate(0 ${r2((-26 * Math.sin((turned / 180) * Math.PI)) / s)}) rotate(${r2(turned)})`);
}

function Cap({ y }: { y: number }) {
  return (
    <>
      <path className="moon-sand-wood" d={`M-25 ${y}v5.4a25 3.6 0 0 0 50 0v-5.4z`} />
      <path className="moon-sand-wood" data-side="light" d={`M-25 ${y}v5.4a25 3.6 0 0 0 13 3.1v-5.4z`} />
      <path className="moon-sand-wood" data-side="dark" d={`M14 ${y + 1}v8a25 3.6 0 0 0 11 -3.1v-5.4z`} />
      <ellipse className="moon-sand-wood" data-side="light" cy={y} rx={25} ry={3.6} />
      <ellipse className="moon-sand-wood" cy={y} rx={21} ry={2.6} opacity={0.5} />
    </>
  );
}

const COINS = { 1: ["#d29a78", "#b67550", "#8a5136"], 10: ["#eaedee", "#bcc4c8", "#858f95"], 100: ["#f2d883", "#d0aa45", "#957621"] } as const;
export type Coin = keyof typeof COINS;
/** The smallest coin that doesn’t make too tall a stack of any of these, in hundredths. */
export const coinFor = (most: number): Coin => (most <= 26 ? 1 : most <= 260 ? 10 : 100);
const [RX, RY, THICK] = [10.2, 3.1, 3.05];

/** A stack of them, and for what’s left over, a slice of one. */
function Coins({ x, y, count, coin }: { x: number; y: number; count: number; coin: Coin }) {
  const [face, edge, line] = COINS[coin];
  const whole = Math.min(26, Math.floor(count + 1e-6));
  const part = count - Math.floor(count + 1e-6);
  const nudge = (i: number) => r2(x + Math.sin(i * 7.3 + count) * 0.95);
  const slice = Math.max(0.1, part);
  const [a, b] = [Math.PI * 0.95, Math.PI * (0.95 - 2 * slice)];
  const [cx, cy] = [nudge(whole), y - whole * THICK];
  const at = (angle: number, down = 0) => `${r2(cx + RX * Math.cos(angle))} ${r2(cy - THICK + down + RY * Math.sin(angle))}`;
  const far = slice > 0.5 ? 1 : 0;
  return (
    <>
      {Array.from({ length: whole }, (_, i) => (
        <g key={i} transform={`translate(${nudge(i)} ${r2(y - i * THICK)})`}>
          <path d={`M${-RX} ${-THICK}v${THICK}a${RX} ${RY} 0 0 0 ${2 * RX} 0v${-THICK}z`} fill={edge} />
          <path d={`M${-RX} 0a${RX} ${RY} 0 0 0 ${2 * RX} 0`} fill="none" stroke={line} strokeWidth={0.8} />
          <ellipse cy={-THICK} rx={RX} ry={RY} fill={face} />
          <ellipse cy={-THICK} rx={RX * 0.76} ry={RY * 0.72} fill="none" stroke={edge} strokeWidth={0.75} />
        </g>
      ))}
      {part > 0.0001 && whole < 26 && (
        <>
          <path d={`M${cx} ${cy}L${at(a, THICK)}A${RX} ${RY} 0 ${far} 0 ${at(b, THICK)}Z`} fill={line} />
          <path d={`M${at(a)}v${THICK}A${RX} ${RY} 0 ${far} 0 ${at(b, THICK)}v${-THICK}Z`} fill={edge} />
          <path d={`M${cx} ${r2(cy - THICK)}L${at(a)}A${RX} ${RY} 0 ${far} 0 ${at(b)}Z`} fill={face} />
        </>
      )}
    </>
  );
}

export type SandTimerProps = {
  /** How big it stands: 1 is a hundred tall. */
  size: number;
  /** How much of the sand runs before the first word. */
  first?: number;
  /** How much of it has run. */
  gone?: number;
  /** Coins beside it. */
  coins?: number;
  coin?: Coin;
  /** It can’t hold it all: full to the top, with what it can’t hold in a heap beside it. */
  over?: number;
  id: string;
  ref?: React.Ref<SVGSVGElement>;
};
/** How wide and how tall one of them is, with what stands beside it. */
export function sizeOf({ size, coins = 0, over }: Pick<SandTimerProps, "size" | "coins" | "over">) {
  const beside = over !== undefined ? 50 * size * Math.cbrt((1 - over) / Math.max(0.05, over)) : coins > 0 ? 2 * RX + 4 : 0;
  return { wide: Math.ceil(54 * size + beside), tall: Math.ceil(Math.max(104 * size + 2, Math.min(27, coins + 1) * THICK + RY + 2)) };
}

/** A timer, with what it costs beside it. It stands on the foot of its picture. */
export function SandTimer({ size, first = 0, gone = 1, coins = 0, coin = 1, over, id, ref }: SandTimerProps) {
  const { wide: w, tall: h } = sizeOf({ size, coins, over });
  const x = 27 * size;
  const sand = over === undefined ? sandAt(gone, first) : null;
  const place = `translate(${r2(x)} ${r2(h - 49 * size - 1)}) scale(${r2(size)})`;
  const heap = over === undefined ? 0 : size * Math.cbrt((1 - over) / Math.max(0.05, over));
  return (
    <svg ref={ref} aria-hidden focusable="false" width={w} height={h} viewBox={`0 0 ${w} ${h}`} data-scale={size} data-place={place} className="moon-sand">
      <clipPath id={id}>
        <path d={GLASS} />
      </clipPath>
      <ellipse className="moon-sand-shade" cx={x + 8 * size} cy={h - 1} rx={31 * size} ry={3.4 * size + 1} />
      {heap > 0 && <path className="moon-sand-heap" d={`M${r2(x + 10 * size)} ${h}c${r2(13 * heap)} ${r2(-2 * heap)} ${r2(21 * heap)} ${r2(-27 * heap)} ${r2(32 * heap)} ${r2(-29 * heap)}c${r2(11 * heap)} ${r2(2 * heap)} ${r2(17 * heap)} ${r2(25 * heap)} ${r2(30 * heap)} ${r2(29 * heap)}z`} />}
      <g className="moon-sand-timer" transform={place}>
        <Cap y={HALF} />
        <path className="moon-sand-rod" d={`M-19.5 ${-HALF}V${HALF + 1}M19.5 ${-HALF}V${HALF + 1}`} />
        <path className="moon-sand-glass" d={GLASS} />
        <g clipPath={`url(#${id})`}>
          {sand ? (
            <>
              <path className="moon-sand-grain" data-sand="up" d={sand.up} />
              <path className="moon-sand-grain" data-first="" data-sand="up-first" d={sand["up-first"]} />
              <path className="moon-sand-grain" data-sand="down" d={sand.down} />
              <path className="moon-sand-grain" data-first="" data-sand="down-first" d={sand["down-first"]} />
              <path className="moon-sand-falls" data-sand="falls" d={sand.falls} />
            </>
          ) : (
            <path className="moon-sand-grain" d="M-22 -40H22V40H-22Z" />
          )}
          <path d="M8 -40H22V40H8Z" fill="#0a2a1c" fillOpacity={0.09} />
        </g>
        <path className="moon-sand-edge" d={GLASS} />
        <path className="moon-sand-shine" d="M-15.2 -30C-15.4 -23 -12 -16 -7.6 -11M15.2 30C15.4 23 12 16 7.6 11M-15.2 31C-15.6 24 -12.6 17 -8 12" />
        <Cap y={-HALF - 5.4} />
      </g>
      {coins > 0 && <Coins x={54 * size + RX + 3} y={h - RY - 0.6} count={coins} coin={coin} />}
    </svg>
  );
}
