import { useId } from "react";

/*
 * Lamps, each drawn once, that can be on or off.
 *
 * They stand on the foot of a box 160 wide and 154 tall, or hang from the top of it. What is only there when one is lit
 * (the beam, the pool under it, the bright side of a shade) is drawn as well, and hidden: whatever they stand in says
 * which are on, with --moon-lamp, which is 1 or 0. Nothing is blurred. Light is a shape, with an edge.
 */

export type LampKind = "desk" | "clip" | "bedside" | "floor" | "hanging" | "candle" | "lantern";
export type LampInk = keyof typeof INKS;

/** Each from the side the light is on, across to the other. */
const INKS = {
  brass: ["#f6dc98", "#cf9c3c", "#8a5f1d"],
  black: ["#5c606d", "#2c2e37", "#17181d"],
  green: ["#5fae88", "#2f7d5b", "#174a36"],
  red: ["#e8786a", "#c23f30", "#7f2018"],
  blue: ["#8fb1ea", "#4a74c4", "#2a478a"],
  white: ["#ffffff", "#ece8df", "#bdb7ab"],
  paper: ["#fff6de", "#f1e3c2", "#cdb98c"],
  oak: ["#d7ab74", "#a9763f", "#6d4620"],
};

/** Only there when it is on. */
const Light = ({ d, pool, strong = 1 }: { d?: string; pool?: [x: number, w: number]; strong?: number }) => (
  <g className="moon-lamp-light">
    {d && <path d={d} fill="#ffd25f" opacity={0.42 * strong} />}
    {pool && <ellipse cx={pool[0]} cy={149} rx={pool[1]} ry={5} fill="#ffdc7c" opacity={0.9} />}
  </g>
);
const shine = (d: string) => <path d={d} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.5} />;

export function Lamp({ kind, shade, stem = "black" }: { kind: LampKind; shade: LampInk; stem?: LampInk }) {
  const id = `lamp-${useId().replace(/[^\w-]/g, "")}`;
  const [S, B] = [`url(#${id}-s)`, `url(#${id}-b)`];
  const flat = INKS[stem][1];
  return (
    <svg viewBox="0 0 160 154" className="block size-full">
      <defs>
        {([["s", shade], ["b", stem]] as const).map(([k, ink]) => (
          <linearGradient key={k} id={`${id}-${k}`}>
            <stop offset="0" stopColor={INKS[ink][1]} />
            <stop offset=".28" stopColor={INKS[ink][0]} />
            <stop offset=".58" stopColor={INKS[ink][1]} />
            <stop offset="1" stopColor={INKS[ink][2]} />
          </linearGradient>
        ))}
      </defs>
      {kind === "desk" && (
        <>
          <Light d="M86 64L126 41L158 149H72Z" pool={[115, 43]} />
          <path d="M44 147L30 92L84 44" fill="none" stroke={B} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={30} cy={92} r={5.6} fill={flat} />
          <circle cx={84} cy={44} r={5} fill={flat} />
          <path d="M20 149C20 142 30 140 44 140S68 142 68 149Z" fill={B} />
          <path d="M88 66L126 44C124 53 104 68 90 70Z" className="moon-lamp-bulb" />
          <path d="M78 32C84 26 94 22 100 24C112 28 122 36 126 44L88 67C80 60 74 44 78 32Z" fill={S} />
          {shine("M84 36C90 30 97 28 101 29")}
        </>
      )}
      {kind === "clip" && (
        <>
          <Light d="M72 76L115 76L138 149H52Z" pool={[95, 43]} />
          <path d="M22 125H54M22 133H54" stroke={flat} strokeWidth={5} strokeLinecap="round" />
          <path d="M44 125C34 88 50 58 82 52" fill="none" stroke={B} strokeWidth={4.4} />
          <path d="M72 74H114C112 80 74 80 72 74Z" className="moon-lamp-bulb" />
          <path d="M68 74C66 48 78 38 93 38S120 48 118 74Z" fill={S} />
          {shine("M78 62C78 52 84 46 90 45")}
        </>
      )}
      {kind === "bedside" && (
        <>
          <Light d="M34 93L126 93L148 149H12ZM50 43L110 43L102 4H58Z" pool={[80, 64]} strong={0.8} />
          <path d="M62 149C60 141 70 139 72 133C60 127 60 111 74 105V90H86V105C100 111 100 127 88 133C90 139 100 141 98 149Z" fill={B} />
          <path d="M52 42H108L126 94H34Z" fill={S} />
          <path d="M52 42H108L126 94H34Z" fill="#fff0c2" className="moon-lamp-light" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${57 + i * 5.8} 43L${42 + i * 9.6} 93`} stroke="#9a783c" strokeWidth={1} opacity={0.42} />
          ))}
          <path d="M52 42H108M34 94H126" stroke="#8a6c34" strokeWidth={2.2} opacity={0.6} />
        </>
      )}
      {kind === "floor" && (
        <>
          <Light d="M47 68L113 68L140 149H20ZM62 28H98L92 2H68Z" pool={[80, 58]} strong={0.8} />
          <rect x={77.8} y={62} width={4.4} height={84} fill={flat} />
          <path d="M58 149C58 144 68 143 80 143S102 144 102 149Z" fill={B} />
          <path d="M62 27H98L114 68H46Z" fill={S} />
          {shade === "paper" && <path d="M62 27H98L114 68H46Z" fill="#fff0c2" className="moon-lamp-light" />}
          <path d="M46 68H114L112 72H48Z" className="moon-lamp-bulb" />
        </>
      )}
      {kind === "hanging" && (
        <>
          <Light d="M39 73L121 73L150 149H10Z" pool={[80, 66]} />
          <rect x={78.9} y={0} width={2.2} height={30} fill="#2b201b" />
          <rect x={73} y={26} width={14} height={9} rx={2.5} fill={flat} />
          <path d="M38 69H122C118 78 42 78 38 69Z" className="moon-lamp-bulb" />
          <path d="M34 70C34 46 54 34 80 34S126 46 126 70Z" fill={S} />
          {shine("M48 58C52 48 62 42 72 41")}
        </>
      )}
      {kind === "candle" && (
        <>
          <g className="moon-lamp-light">
            <circle cx={80} cy={44} r={46} fill="#ffd25f" opacity={0.26} />
            <circle cx={80} cy={44} r={27} fill="#ffdc7c" opacity={0.5} />
          </g>
          <path d="M54 149C54 143 66 142 74 141V131H86V141C94 142 106 143 106 149Z" fill={B} />
          <path d="M62 127H98V133H62Z" fill={B} />
          <rect x={71} y={62} width={18} height={66} rx={3} fill={S} />
          <rect x={79.1} y={53} width={1.8} height={10} fill="#3a281c" />
          <g className="moon-lamp-light">
            <path d="M80 26C88 38 88 52 80 56C72 52 72 38 80 26Z" fill="#ffb52e" />
            <path d="M80 38C84 44 84 52 80 55C76 52 76 44 80 38Z" fill="#fff6cf" />
          </g>
        </>
      )}
      {kind === "lantern" && (
        <>
          <Light d="M53 58H107L142 149H18Z" pool={[80, 60]} strong={0.7} />
          <path d="M62 41C62 17 98 17 98 41" fill="none" stroke={flat} strokeWidth={3.4} />
          <path d="M48 54L80 34L112 54Z" fill={S} />
          <rect x={53} y={54} width={54} height={78} fill="#fff" opacity={0.22} />
          <rect x={53} y={54} width={54} height={78} fill="#ffe08a" className="moon-lamp-light" />
          <rect x={74} y={104} width={12} height={28} rx={2} fill="#fbf3df" />
          <path d="M80 78C86 88 86 99 80 103C74 99 74 88 80 78Z" fill="#ff9f1f" className="moon-lamp-light" />
          <path d="M53 54V132M107 54V132" stroke={flat} strokeWidth={4} />
          <rect x={46} y={131} width={68} height={18} rx={2.5} fill={S} />
        </>
      )}
    </svg>
  );
}
