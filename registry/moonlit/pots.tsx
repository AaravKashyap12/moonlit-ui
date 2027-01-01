import { useId } from "react";

/*
 * Blue and white pots, each drawn once.
 *
 * They stand on 0,0 and go up from there, in a picture of your own. What is painted on them goes round them: a band
 * bows, and a flower near the edge is seen from the side. The light comes from the left, and they all share it.
 */

export type PotKind = "plate" | "teapot" | "vase" | "jug" | "bowl" | "waves" | "spots" | "bud";

const INK = "#1f3fb0";
const DEEP = "#14256b";
const WASH = "#8fa9ee";
const WHITE = "#fbfbfd";
const HARE = "M16 118C8 116 6 106 12 102C10 101 9 97 13 95C17 76 28 63 43 57C50 54 54 49 55 43C52 36 55 28 63 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79C71 92 72 102 74 109C80 109 87 112 88 118ZM60 29C51 20 45 3 48 -14C57 -9 66 9 66 26C65 29 62 30 60 29ZM66 27C60 15 60 -3 66 -17C73 -8 75 12 70 27Z";

/** A line round a pot. */
const Ring = ({ y, w, bow = 4, s = 2 }: { y: number; w: number; bow?: number; s?: number }) => <path d={`M${-w} ${y}Q0 ${y + bow * 2} ${w} ${y}`} fill="none" stroke={INK} strokeWidth={s} />;
/** The same thing many times round a pot, narrower towards its edges. */
const Round = ({ y, w, bow, n, children }: { y: number; w: number; bow: number; n: number; children: (i: number) => React.ReactNode }) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n - 0.5) * Math.PI * 0.94;
    const x = Math.sin(a) * w;
    return (
      <g key={i} transform={`translate(${x.toFixed(1)} ${(y + bow * (1 - (x / w) ** 2)).toFixed(1)}) scale(${Math.cos(a).toFixed(2)} 1)`}>
        {children(i)}
      </g>
    );
  });
const Leaf = ({ s = 1 }: { s?: number }) => <path transform={`scale(${s})`} d="M0 7C-5 3 -5 -4 0 -9C5 -4 5 3 0 7ZM0 9L0 -6" fill={INK} stroke="#fff" strokeWidth={0.7} />;
const Sprig = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`}>
    <path d="M0 12C1 4 -1 -4 0 -12" stroke={INK} strokeWidth={1.5} fill="none" />
    {[-8, -2, 4].map((y, i) => (
      <path key={y} d={`M0 ${y + 3}C-7 ${y + 2} -9 ${y - 3} -8 ${y - 6}C-3 ${y - 5} 0 ${y - 1} 0 ${y + 3}ZM0 ${y}C7 ${y - 1} 9 ${y - 6} 8 ${y - 9}C3 ${y - 8} 0 ${y - 4} 0 ${y}Z`} fill={i % 2 ? WASH : INK} />
    ))}
    <circle cy={-14} r={2.4} fill={INK} />
  </g>
);
/** A hare on a hill, in front of the moon. */
const Scene = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx={35} cy={10} r={14} fill={WASH} />
    <path d="M-16 46Q12 28 36 40T70 42L70 84L-16 84Z" fill={INK} />
    <path d="M-16 53Q12 36 36 48T70 50M-16 61Q12 45 36 57T70 58" fill="none" stroke="#fff" strokeWidth={1.1} opacity={0.75} />
    <path transform={`scale(${s})`} d={HARE} fill={DEEP} />
  </g>
);
const handle = (d: string, wide: number, line?: number) => (
  <>
    <path d={d} fill="none" stroke={WHITE} strokeWidth={wide} />
    {line && <path d={d} fill="none" stroke={INK} strokeWidth={line} />}
  </>
);
const WAVE = "M-8 0c2.7 -5.6 5.3 -5.6 8 0s5.3 5.6 8 0";
const MUG = "M-22 0C-25 0 -26 -2 -26 -6L-26 -54L26 -54L26 -6C26 -2 25 0 22 0Z";

type Drawn = { /** How wide it is with its handle, how tall, and how far its middle is from the middle of its foot. */ w: number; h: number; off?: number; d: string; lip?: [y: number, w: number]; glaze?: string; art?: () => React.ReactNode; behind?: React.ReactNode; over?: React.ReactNode };
export const POTS: Record<PotKind, Drawn> = {
  plate: {
    w: 116,
    h: 116,
    d: "M0 0A58 58 0 1 1 .01 0Z",
    art: () => (
      <g transform="translate(0 -58)">
        <circle r={54} fill="none" stroke={INK} strokeWidth={2.2} />
        {Array.from({ length: 24 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 15}) translate(0 -46)`}>
            {i % 2 ? <circle r={2.4} fill={INK} /> : <Leaf s={0.62} />}
          </g>
        ))}
        <circle r={37.5} fill="#fff" stroke={INK} strokeWidth={1.6} />
        <svg x={-35.5} y={-35.5} width={71} height={71} viewBox="-35.5 -35.5 71 71" style={{ clipPath: "circle(50%)" }}>
          <Scene x={-26} y={-31} s={0.37} />
        </svg>
      </g>
    ),
  },
  teapot: {
    w: 138,
    h: 88,
    off: -2,
    d: "M-24 0C-52 -8 -52 -60 -16 -66L16 -66C52 -60 52 -8 24 0Z",
    art: () => (
      <>
        <Ring y={-60} w={24} bow={2} s={1.4} />
        <Round y={-32} w={44} bow={5} n={5}>
          {(i) =>
            i % 2 ? (
              <Sprig s={1.05} />
            ) : (
              <>
                <circle r={8.5} fill="none" stroke={INK} strokeWidth={1.6} />
                <circle r={4.4} fill={INK} />
              </>
            )
          }
        </Round>
        <Ring y={-8} w={38} s={2.4} />
      </>
    ),
    behind: (
      <>
        <path d="M-40 -24C-56 -26 -56 -50 -70 -64L-60 -68C-50 -60 -46 -46 -36 -44Z" fill={WHITE} stroke={INK} strokeWidth={1.6} />
        {handle("M38 -52C72 -62 72 -12 40 -16", 9, 1.9)}
      </>
    ),
    over: (
      <>
        <path d="M-20 -65C-18 -76 18 -76 20 -65Q0 -61 -20 -65Z" fill={WHITE} stroke={INK} strokeWidth={1.7} />
        <path d="M-15 -69Q0 -65.5 15 -69" fill="none" stroke={INK} strokeWidth={1.2} />
        <circle cy={-80} r={5.4} fill={INK} />
      </>
    ),
  },
  vase: {
    w: 78,
    h: 150,
    d: "M-17 0C-31 -6 -39 -34 -39 -62C-39 -94 -18 -106 -13 -120C-11 -128 -14 -138 -18 -146L18 -146C14 -138 11 -128 13 -120C18 -106 39 -94 39 -62C39 -34 31 -6 17 0Z",
    lip: [-146, 18],
    art: () => (
      <>
        <Ring y={-128} w={14} bow={2} />
        <Ring y={-112} w={20} bow={2.6} s={3.2} />
        <Ring y={-105} w={26} bow={3} s={1.2} />
        <Scene x={-26} y={-86} s={0.36} />
        <Ring y={-12} w={34} s={1.3} />
        <Ring y={-7} w={30} s={2.4} />
      </>
    ),
  },
  jug: {
    w: 92,
    h: 98,
    off: 6,
    d: "M-25 0C-35 -7 -38 -28 -34 -48C-31 -63 -23 -70 -23 -84L-35 -96C-20 -94 10 -94 25 -97C22 -84 25 -69 31 -55C38 -36 35 -7 25 0Z",
    lip: [-95.5, 25],
    art: () => (
      <>
        <Ring y={-84} w={26} bow={2} s={2.6} />
        <Ring y={-78} w={26} bow={2} s={1.1} />
        <Round y={-46} w={34} bow={5} n={5}>
          {() => <Sprig s={0.9} />}
        </Round>
        <Ring y={-20} w={38} bow={5} s={1.1} />
        <Round y={-11} w={34} bow={5} n={9}>
          {() => <circle r={2.1} fill={INK} />}
        </Round>
        <Ring y={-5} w={32} />
      </>
    ),
    behind: handle("M26 -84C58 -92 58 -34 32 -28", 9, 2),
  },
  bowl: {
    w: 124,
    h: 54,
    d: "M-22 0L-20 -5C-48 -9 -62 -30 -62 -54L62 -54C62 -30 48 -9 20 -5L22 0Z",
    lip: [-54, 62],
    art: () => (
      <>
        <Ring y={-48} w={62} s={3} />
        <Round y={-33} w={56} bow={6} n={9}>
          {(i) => (i % 2 ? <Leaf /> : <circle r={3.4} fill="none" stroke={INK} strokeWidth={1.6} />)}
        </Round>
        <Ring y={-18} w={50} bow={5} s={1.3} />
        <Ring y={-12} w={42} s={2.6} />
      </>
    ),
  },
  waves: {
    w: 66,
    h: 54,
    off: 7,
    d: MUG,
    lip: [-54, 26],
    art: () => (
      <>
        <Ring y={-48} w={27} bow={3} />
        {[-38, -30, -22, -14].flatMap((y) => [-24, -8, 8, 24].map((x) => <path key={`${x}${y}`} transform={`translate(${x} ${y + 3 - (x * x) / 200})`} d={WAVE} fill="none" stroke={INK} strokeWidth={2} />))}
        <Ring y={-6} w={27} bow={3} />
      </>
    ),
    behind: handle("M25 -44C46 -46 46 -14 25 -13", 7.5, 1.7),
  },
  spots: {
    w: 66,
    h: 54,
    off: 7,
    d: MUG,
    lip: [-54, 26],
    art: () => (
      <>
        <path d="M-30 -44Q0 -38 30 -44L30 4L-30 4Z" fill={INK} />
        {[0, 1, 2].map((r) => (
          <Round key={r} y={-35 + r * 11} w={27} bow={3} n={r % 2 ? 5 : 6}>
            {() => <circle r={2.5} fill="#fff" />}
          </Round>
        ))}
      </>
    ),
    behind: handle("M25 -44C46 -46 46 -14 25 -13", 7.5),
  },
  bud: {
    w: 36,
    h: 70,
    d: "M-10 0C-18 -4 -19 -23 -15 -32C-12 -41 -5 -45 -5 -55L-7 -66L7 -66L5 -55C5 -45 12 -41 15 -32C19 -23 18 -4 10 0Z",
    lip: [-66, 7],
    glaze: "#2343b6",
  },
};

/** One pot, in an svg of yours. */
export function Pot({ kind }: { kind: PotKind }) {
  const id = `pot-${useId().replace(/[^\w-]/g, "")}`;
  const p = POTS[kind];
  const w = 66;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-l`}>
          <stop offset="0" stopColor="#0c1b56" stopOpacity={0.1} />
          <stop offset=".2" stopColor="#fff" stopOpacity={0.34} />
          <stop offset=".34" stopColor="#fff" stopOpacity={0} />
          <stop offset=".62" stopColor="#0c1b56" stopOpacity={0.03} />
          <stop offset="1" stopColor="#0c1b56" stopOpacity={0.34} />
        </linearGradient>
        <clipPath id={`${id}-c`}>
          <path d={p.d} />
        </clipPath>
      </defs>
      {p.behind}
      <path d={p.d} fill={p.glaze ?? WHITE} />
      <g clipPath={`url(#${id}-c)`}>
        {p.art?.()}
        <rect x={-Math.min(w, p.w / 2 + 4)} y={-170} width={Math.min(w, p.w / 2 + 4) * 2} height={180} fill={`url(#${id}-l)`} />
        {/* where it was not dipped in the glaze */}
        {kind !== "plate" && <rect x={-w} y={-3.4} width={w * 2} height={4} fill="#e9dfd0" />}
      </g>
      {p.lip && <ellipse cy={p.lip[0]} rx={p.lip[1]} ry={Math.max(1.8, p.lip[1] * 0.085)} fill={p.glaze ? "#16286f" : "#dfe5f5"} stroke={p.glaze ?? INK} strokeWidth={1.4} />}
      {p.over}
      <path d={p.d} fill="none" stroke={DEEP} strokeOpacity={0.28} />
    </>
  );
}
