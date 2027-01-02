import { useId } from "react";
import { cn } from "@/lib/utils";

/*
 * Ten things to stand beside an answer: a door for “yes, you can leave”, a stack of coins for a price, a diary with a
 * lock on it for “never”. Flat colour with the light from the left. Each stands on the same line, on a field 240 square.
 *
 * What moves in one is marked with data-moves. What it does is in the stylesheet of whatever uses it.
 */

const THINGS = {
  /** An open door, and the day outside. */
  door: () => (
    <>
      <path d="M40 226L120 226L214 226L196 238L20 238Z" fill="#000" opacity={0.12} />
      <rect x={74} y={26} width={128} height={200} fill="#fff6df" />
      <rect x={74} y={26} width={128} height={6} fill="#fff" opacity={0.7} />
      <rect x={194} y={26} width={8} height={200} fill="#e0cfa6" />
      <rect x={84} y={36} width={108} height={190} fill="#7cc4ea" />
      <circle cx={160} cy={76} r={17} fill="#fff3b8" />
      <path d="M84 104c8 -8 20 -7 24 0c6 -5 15 -2 16 6H84z" fill="#fff" opacity={0.9} />
      <path d="M84 168c28 -20 56 -22 108 -4V226H84z" fill="#5fb36b" />
      <path d="M84 190c40 -14 74 -10 108 2V226H84z" fill="#3f9457" />
      <path d="M122 226c2 -14 10 -24 24 -34l6 3c-10 9 -14 19 -12 31z" fill="#f2dfae" />
      <g>
        <path d="M166 196c-7 0 -12 4 -12 10c0 5 4 7 9 7h12c5 0 7 -3 6 -7c-1 -4 -4 -5 -6 -7c3 -1 5 -4 4 -7c-1 -2 -3 -3 -5 -3c2 -5 3 -11 1 -12c-3 -1 -5 6 -5 11c-1 -5 -4 -10 -6 -9c-2 1 0 7 3 11c-2 2 -2 4 -1 6z" fill="#8a6748" />
      </g>
      <g data-moves="leaf">
        <path d="M84 36L30 20V240L84 226Z" fill="#d8402f" />
        <path d="M84 36L30 20V26L84 41Z" fill="#f0705c" />
        <path d="M76 50L40 41V120L76 120ZM76 138L40 139V216L76 208Z" fill="#b52f21" />
        <path d="M76 56L44 48V117L76 117ZM76 142L44 143V209L76 203Z" fill="#e25240" />
        <circle cx={40} cy={130} r={5.5} fill="#f6cf4c" />
        <circle cx={38.4} cy={128.4} r={1.8} fill="#fff6cf" />
      </g>
    </>
  ),
  /** Eight coins. */
  coins: () => (
    <>
      <ellipse cx={120} cy={227} rx={92} ry={9} fill="#000" opacity={0.13} />
      {[0, 4, -3, 2, -2, 5, 0].map((off, i) => {
      const [x, y] = [92 + off, 212 - i * 21];
      return (
        <g key={i} data-moves="coin" style={{ "--i": i } as React.CSSProperties}>
          <path d={`M${x - 58} ${y - 12}v15a58 14 0 0 0 116 0v-15z`} fill="#c98f1f" />
          <path d={[-44, -30, -14, 2, 18, 33, 46].map((d) => `M${x + d} ${(y - 7 + Math.sqrt(1 - (d / 58) ** 2) * 11).toFixed(1)}v11`).join("")} stroke="#a06d10" strokeWidth={2.4} opacity={0.6} />
          <ellipse cx={x} cy={y - 12} rx={58} ry={14} fill="#f7d05a" />
          <ellipse cx={x} cy={y - 12} rx={44} ry={9.6} fill="#e5b233" />
          <path d={`M${x - 56} ${y - 14}a58 14 0 0 1 60 -11`} stroke="#fff1b8" strokeWidth={2.6} fill="none" strokeLinecap="round" />
        </g>
      );
      })}
      <g data-moves="lean">
        <path d="M176 226a42 42 0 1 0 -1 0z" fill="#c98f1f" transform="translate(6 0)" />
        <circle cx={176} cy={184} r={42} fill="#f7d05a" />
        <circle cx={176} cy={184} r={31} fill="#eceff0" />
        <circle cx={176} cy={184} r={31} fill="none" stroke="#c98f1f" strokeWidth={2} />
        <path d="M146 160a42 42 0 0 1 34 -17" stroke="#fff1b8" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M171 199h16M171 199c5 -4 5 -10 3 -15c-3 -8 1 -14 7 -14c4 0 7 2 8 6M169 185h12" stroke="#5f686c" strokeWidth={4.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  /** A diary, and the lock on it. */
  diary: () => (
    <>
      <ellipse cx={124} cy={228} rx={88} ry={8} fill="#000" opacity={0.16} />
      <g transform="rotate(-5 120 140)">
        <path d="M58 40h124a10 10 0 0 1 10 10v166a10 10 0 0 1 -10 10H58z" fill="#fff8e6" />
        <path d="M62 216h122M62 210h124M62 220h120" stroke="#d9c9a0" strokeWidth={1.6} />
        <path d="M52 34h128a10 10 0 0 1 10 10v160a10 10 0 0 1 -10 10H52a8 8 0 0 1 -8 -8V42a8 8 0 0 1 8 -8z" fill="#14564a" />
        <path d="M52 34h14v180H52a8 8 0 0 1 -8 -8V42a8 8 0 0 1 8 -8z" fill="#0d4036" />
        <path d="M76 46h96a6 6 0 0 1 6 6v144a6 6 0 0 1 -6 6H76z" fill="none" stroke="#f6cf4c" strokeWidth={2.4} />
        <path d="M92 74h62v34H92z" fill="#fff3d6" />
        <path d="M100 86h46M100 96h30" stroke="#14564a" strokeWidth={3} strokeLinecap="round" />
        <path d="M128 138h72v22h-72z" fill="#a53425" />
        <path d="M128 138h72v5h-72z" fill="#c9503d" />
      </g>
      <g data-moves="shackle">
        <path d="M162 148v-12a18 18 0 0 1 36 0v12" fill="none" stroke="#8b979b" strokeWidth={8} />
        <path d="M162 148v-12a18 18 0 0 1 18 -18" fill="none" stroke="#dfe6e8" strokeWidth={3} />
      </g>
      <rect x={148} y={142} width={64} height={52} rx={9} fill="#f2c03c" />
      <path d="M157 142h10v52h-10a9 9 0 0 1 -9 -9v-34a9 9 0 0 1 9 -9z" fill="#ffe08a" />
      <path d="M198 142h5a9 9 0 0 1 9 9v34a9 9 0 0 1 -9 9h-5z" fill="#c98f1f" />
      <circle cx={181} cy={163} r={6.6} fill="#5b3c07" />
      <path d="M178 165h6l2.4 15h-10.8z" fill="#5b3c07" />
    </>
  ),
  /** A kettle, coming to the boil. */
  kettle: () => (
    <>
      <ellipse cx={116} cy={228} rx={86} ry={8} fill="#000" opacity={0.14} />
      <path d="M70 84c0 -44 92 -44 92 0" fill="none" stroke="#26333a" strokeWidth={11} strokeLinecap="round" />
      <path d="M71 80c4 -30 40 -34 60 -26" fill="none" stroke="#5d6d75" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M166 130c22 2 26 -24 44 -34l12 12c-14 10 -14 46 -46 56z" fill="#c93a2a" />
      <path d="M168 132c20 0 25 -23 42 -33l5 5c-16 9 -18 33 -45 36z" fill="#ef6a55" />
      <path d="M62 92h108c16 26 24 62 22 104c0 18 -8 28 -22 28H62c-14 0 -22 -10 -22 -28c-2 -42 6 -78 22 -104z" fill="#df4b38" />
      <path d="M62 92h18c-14 34 -20 78 -14 132h-4c-14 0 -22 -10 -22 -28c-2 -42 6 -78 22 -104z" fill="#f27a65" />
      <path d="M152 92h18c16 26 24 62 22 104c0 18 -8 28 -22 28h-16c12 -40 12 -92 -2 -132z" fill="#b53023" />
      <path d="M39 194c0 20 8 32 23 32h108c15 0 23 -12 23 -32z" fill="#26333a" opacity={0.16} />
      <path d="M66 92c0 -12 20 -20 50 -20s50 8 50 20z" fill="#df4b38" />
      <path d="M66 92c0 -12 20 -20 50 -20c-20 4 -28 10 -30 20z" fill="#f27a65" />
      <rect x={58} y={88} width={116} height={8} rx={4} fill="#fff6e4" />
      <circle cx={116} cy={66} r={9} fill="#26333a" />
      <circle cx={113} cy={63} r={3} fill="#71828a" />
      <path d="M84 150c16 -14 48 -14 64 0" stroke="#fff6e4" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.9} />
      <g data-moves="steam" fill="none" stroke="#fff" strokeLinecap="round">
        <path d="M214 84c-8 -10 8 -16 0 -28c-6 -9 4 -14 2 -24" strokeWidth={7} opacity={0.92} />
        <path d="M228 88c-4 -8 8 -12 4 -22" strokeWidth={5} opacity={0.7} />
      </g>
    </>
  ),
  /** A glass, half full. */
  glass: (id: string) => (
    <>
      <ellipse cx={122} cy={228} rx={66} ry={7} fill="#000" opacity={0.13} />
      <path d="M60 30H180L168 218a10 8 0 0 1 -10 8H82a10 8 0 0 1 -10 -8Z" fill="#fff" opacity={0.42} />
      <clipPath id={id}>
        <path d="M66 36H174L163 212a8 7 0 0 1 -8 7H85a8 7 0 0 1 -8 -7Z" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g data-moves="water">
          <path d="M40 128H200V230H40Z" fill="#3fa7cf" />
          <ellipse cx={120} cy={128} rx={49} ry={8} fill="#9bdcf0" />
          <path d="M40 128H92V230H40Z" fill="#6cc4e2" opacity={0.8} />
          <path d="M146 130H200V230H146Z" fill="#2686ae" opacity={0.7} />
          <circle cx={104} cy={168} r={3.4} fill="#d6f3fb" />
          <circle cx={130} cy={188} r={2.6} fill="#d6f3fb" />
          <circle cx={118} cy={150} r={2.2} fill="#d6f3fb" />
        </g>
      </g>
      <g data-moves="lemon">
        <path d="M120 128m-34 -8a30 30 0 0 1 58 -14z" fill="#f2c62c" transform="rotate(-12 120 120)" />
        <path d="M120 128m-29 -9a25 25 0 0 1 48 -11z" fill="#fff4b8" transform="rotate(-12 120 120)" />
        <path d="M114 116L98 96M114 116L112 88M114 116L128 92" stroke="#f2c62c" strokeWidth={2.6} />
      </g>
      <path d="M60 30H180L168 218a10 8 0 0 1 -10 8H82a10 8 0 0 1 -10 -8Z" fill="none" stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={120} cy={31} rx={60} ry={6} fill="none" stroke="#fff" strokeWidth={5} />
      <path d="M78 52L86 196" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
    </>
  ),
  /** Something small in a pot. */
  sprout: () => (
    <>
      <ellipse cx={122} cy={228} rx={72} ry={8} fill="#000" opacity={0.18} />
      <g data-moves="grow">
        <path d="M120 140c0 -22 -2 -40 2 -62" stroke="#a8d86e" strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d="M121 92c-6 -28 -34 -38 -58 -30c2 26 28 42 58 30z" fill="#c3ea86" />
        <path d="M121 92c-14 -14 -30 -22 -58 -30c22 2 42 6 58 30z" fill="#8cc455" />
        <path d="M122 80c2 -30 26 -46 54 -42c2 28 -22 48 -54 42z" fill="#a8d86e" />
        <path d="M122 80c12 -18 28 -32 54 -42c-10 24 -28 46 -54 42z" fill="#7fb74a" />
      </g>
      <ellipse cx={120} cy={138} rx={58} ry={11} fill="#4a2b1a" />
      <path d="M80 138c8 -7 20 -8 28 -4c10 -7 26 -6 34 2z" fill="#6b4128" />
      <path d="M60 140h120l-14 78a9 9 0 0 1 -9 8H83a9 9 0 0 1 -9 -8z" fill="#cf6a4a" />
      <path d="M60 140h22l4 86h-3a9 9 0 0 1 -9 -8z" fill="#e88c6b" />
      <path d="M152 140h28l-14 78a9 9 0 0 1 -9 8h-12z" fill="#a84e33" />
      <path d="M54 132h132v22H54z" fill="#dc7856" />
      <path d="M54 132h28v22H54z" fill="#f09b7b" />
      <path d="M156 132h30v22h-30z" fill="#b65a3c" />
      <path d="M54 154h132v6H54z" fill="#7a3220" opacity={0.28} />
      <path d="M166 132l16 -52l26 8l-16 44z" fill="#fff4d8" />
      <path d="M186 92l14 4M183 102l14 4" stroke="#b59d68" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  /** Everything you own, in a suitcase. */
  suitcase: () => (
    <>
      <ellipse cx={120} cy={228} rx={108} ry={8} fill="#000" opacity={0.15} />
      <path d="M90 70v-16a14 14 0 0 1 14 -14h32a14 14 0 0 1 14 14v16" fill="none" stroke="#5b2f1b" strokeWidth={10} />
      <path d="M91 62v-8a14 14 0 0 1 13 -13" fill="none" stroke="#a7694a" strokeWidth={3} />
      <g data-moves="peek">
        <path d="M44 78l14 -26l40 14l-8 18zM150 74l34 -22l18 22z" fill="#fffdf2" />
        <path d="M58 60l30 11M62 68l22 8M170 66l16 -8" stroke="#b9ad8c" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M196 92c10 -14 26 -8 24 4c-2 9 -12 8 -14 20z" fill="#e2503d" />
      </g>
      <g data-moves="bulge">
        <path d="M34 76c50 -12 122 -12 172 0a14 14 0 0 1 12 14c4 40 4 82 0 120a16 16 0 0 1 -14 14c-50 5 -118 5 -168 0a16 16 0 0 1 -14 -14c-4 -38 -4 -80 0 -120a14 14 0 0 1 12 -14z" fill="#1d8a7e" />
        <path d="M34 76c8 -2 16 -3 24 -4c-8 50 -8 102 0 154l-22 -2a16 16 0 0 1 -14 -14c-4 -38 -4 -80 0 -120a14 14 0 0 1 12 -14z" fill="#3fb0a2" />
        <path d="M182 72c8 1 16 2 24 4a14 14 0 0 1 12 14c4 40 4 82 0 120a16 16 0 0 1 -14 14l-22 2c8 -52 8 -104 0 -154z" fill="#126a61" />
        <path d="M19 146c64 6 138 6 202 0v6c-64 6 -138 6 -202 0z" fill="#0c4f48" opacity={0.7} />
        <path d="M66 70h16v158H66zM158 70h16v158h-16z" fill="#8b4a2c" />
        <path d="M66 70h5v158h-5zM158 70h5v158h-5z" fill="#b87250" />
        <rect x={60} y={138} width={28} height={22} rx={4} fill="#f2c03c" />
        <rect x={67} y={144} width={14} height={10} rx={2} fill="#8b4a2c" />
        <rect x={152} y={138} width={28} height={22} rx={4} fill="#f2c03c" />
        <rect x={159} y={144} width={14} height={10} rx={2} fill="#8b4a2c" />
        <circle cx={120} cy={110} r={19} fill="#fff4d8" />
        <circle cx={120} cy={110} r={14} fill="#f2c03c" />
        <path d="M106 114a14 14 0 0 0 28 0z" fill="#e2503d" />
        <path d="M102 178l34 -6l4 24l-34 6z" fill="#fff4d8" />
        <path d="M110 190c0 -6 4 -8 8 -8c-2 -4 -3 -8 -1 -8c2 0 3 4 3 7c1 -3 3 -6 4 -5c1 1 0 5 -2 7c5 1 6 6 5 9z" fill="#8a6748" />
      </g>
    </>
  ),
  /** Chairs, for whoever comes. */
  chairs: () => (
    <>
      <ellipse cx={120} cy={228} rx={100} ry={8} fill="#000" opacity={0.14} />
      {([[64, "#e2503d", "#f27a65", "#b53023"], [122, "#f2c03c", "#ffdf87", "#c98f1f"], [180, "#3a8fc4", "#72bbe2", "#25688f"]] as const).map(([x, a, b, c], i) => (
      <g key={x} data-moves="chair" style={{ "--i": i } as React.CSSProperties}>
        <path d={`M${x - 24} 226V86M${x + 24} 226V86`} stroke={c} strokeWidth={8} strokeLinecap="round" />
        <path d={`M${x - 24} 226V86`} stroke={b} strokeWidth={3} />
        <path d={`M${x - 32} 92c0 -30 64 -30 64 0v26h-64z`} fill={a} />
        <path d={`M${x - 32} 92c0 -14 14 -21 30 -22c-12 6 -14 30 -12 48h-18z`} fill={b} />
        <path d={`M${x - 34} 158h68l6 14h-80z`} fill={b} />
        <path d={`M${x - 40} 172h80v11h-80z`} fill={a} />
        <path d={`M${x + 10} 172h30v11h-30z`} fill={c} />
        <path d={`M${x - 34} 183V226M${x + 34} 183V226`} stroke={a} strokeWidth={8} strokeLinecap="round" />
      </g>
      ))}
    </>
  ),
  /** The first of the month. */
  calendar: () => (
    <>
      <ellipse cx={124} cy={228} rx={86} ry={8} fill="#000" opacity={0.14} />
      <path d="M52 46h144v176H52z" fill="#e6dcc0" />
      <path d="M46 40h144v176H46z" fill="#f3ead0" />
      <path d="M40 34h144v176H40z" fill="#fffdf4" />
      <path d="M40 34h144v44H40z" fill="#e2503d" />
      <path d="M40 34h144v7H40z" fill="#f27a65" />
      <circle cx={74} cy={34} r={7} fill="#26333a" />
      <circle cx={150} cy={34} r={7} fill="#26333a" />
      <path d="M74 34V18M150 34V18" stroke="#8b979b" strokeWidth={6} strokeLinecap="round" />
      <path d="M100 118l18 -14v76M96 182h44" stroke="#26333a" strokeWidth={15} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M84 56h56" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.9} />
      <g data-moves="page">
        <path d="M184 210h-40c22 -4 32 -16 40 -42z" fill="#d9ccaa" />
        <path d="M144 210c16 -4 20 -14 18 -28c8 2 16 -4 22 -14c-4 26 -16 40 -40 42z" fill="#fff" />
      </g>
    </>
  ),
  /** A pencil of your own. */
  pencil: () => (
    <>
      <ellipse cx={120} cy={226} rx={92} ry={7} fill="#000" opacity={0.12} />
      <path d="M26 206c22 -16 34 10 54 -2s30 -8 44 2" stroke="#26333a" strokeWidth={6} fill="none" strokeLinecap="round" data-moves="line" />
      <g data-moves="pencil" transform="rotate(38 120 120)">
        <path d="M98 14h44v150h-44z" fill="#f2c03c" />
        <path d="M98 14h14v150H98z" fill="#ffe08a" />
        <path d="M128 14h14v150h-14z" fill="#c98f1f" />
        <path d="M98 164h44l-22 50z" fill="#f4dcb4" />
        <path d="M98 164h14l8 50z" fill="#fff0d2" />
        <path d="M112 196h16l-8 18z" fill="#26333a" />
        <path d="M98 4h44v14h-44z" fill="#b9c4c8" />
        <path d="M98 -16h44V4h-44z" fill="#ee8fa6" />
        <path d="M98 -16h14V4H98z" fill="#ffb9c8" />
        <path d="M98 8h44" stroke="#7f8c91" strokeWidth={2} />
      </g>
    </>
  ),
};
export type ThingName = keyof typeof THINGS;
export const isThing = (name: unknown): name is ThingName => typeof name === "string" && name in THINGS;

/** One of them. */
export function Thing({ name, className, ...props }: Omit<React.ComponentProps<"svg">, "name"> & { name: ThingName }) {
  const id = `thing-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 240 240" className={cn("moon-thing", className)} {...props}>
      {THINGS[name](id)}
    </svg>
  );
}
