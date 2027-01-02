/*
 * A bell on a coiled spring, as they hang in a row in the kitchens of old houses, each from another room.
 *
 * It is as big as it is loud. It is brass, and goes dull when nobody answers it. Tied up in a cloth it can’t be heard.
 * Drawn on a field 120 wide, with the screw that holds it at 50, 22.
 */

const BODY = "M-7 0C-9 3 -12 7 -13 13C-15 26 -18 34 -28 42C-30 44 -30 47 -27 47.6L27 47.6C30 47 30 44 28 42C18 34 15 26 13 13C12 7 9 3 7 0Z";
const COIL = "M0 0C5 -3 9 2 6 7C2 13 -9 11 -10 2C-11 -9 2 -16 12 -11C24 -5 24 12 16 20C12 24 9 27 8 31";
const BAG = "M-9 -3C-20 2 -34 22 -34 38C-34 54 -20 60 0 60C20 60 34 54 34 38C34 22 20 2 9 -3Z";

export type BellProps = {
  id: string;
  /** How loud it is, from 0 to 1: how big it is goes by the root of it, so that twice as loud is twice as much bell. */
  loud: number;
  /** How often it was answered, from 0, dull, to 1. */
  shine?: number;
  /** Tied up in a cloth. */
  tied?: boolean;
  /** What it says on the ticket tied to it. */
  tag?: string;
  /** It rings, once. */
  ring?: boolean;
  className?: string;
};

/** What doesn’t ring for a while still has to be seen to be a bell. */
const SMALL = 0.52;
export function Bell({ id, loud, shine = 1, tied, tag, ring, className }: BellProps) {
  const size = Math.max(SMALL, 1.55 * Math.sqrt(Math.min(1, loud)) * (tied ? 0.8 : 1));
  const coil = 0.8 + size * 0.35;
  const [x, y] = [50 + 8 * coil, 22 + 33 * coil + 6 * size];
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 120 176" className={className ? `moon-bell ${className}` : "moon-bell"} data-tied={tied ? "" : undefined} data-ring={ring ? "" : undefined} style={{ "--shine": Math.min(1, Math.max(0, shine)) } as React.CSSProperties}>
      <clipPath id={`${id}-body`}>
        <path d={BODY} />
      </clipPath>
      <clipPath id={`${id}-bag`}>
        <path d={BAG} />
      </clipPath>
      <g className="moon-bell-swing">
        <g className="moon-bell-part" style={{ transform: `translate(50px, 22px) scale(${coil.toFixed(3)})` }}>
          <path className="moon-bell-coil" d={COIL} />
          <path className="moon-bell-coil" data-lit="" d={COIL} />
          <circle className="moon-bell-screw" r={4.6} />
          <path className="moon-bell-slot" d="M-2.6 0H2.6" />
        </g>
        <g className="moon-bell-part" style={{ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${size.toFixed(3)})` }}>
          <ellipse className="moon-bell-loop" cy={-6} rx={5} ry={4.6} />
          <path className="moon-bell-tongue" d="M0 30V49" />
          <circle className="moon-bell-tongue" cy={52} r={4.6} />
          <path className="moon-bell-metal" d={BODY} />
          <g clipPath={`url(#${id}-body)`}>
            <path className="moon-bell-metal" data-side="dark" d="M6 -2C10 18 14 32 34 50L40 20L20 -4Z" />
            <path className="moon-bell-metal" data-side="deep" d="M14 10C17 28 22 36 32 46L40 20Z" />
            <path className="moon-bell-metal" data-side="light" d="M-7 4C-9 14 -11 30 -20 41L-15 41C-7 32 -5 16 -4 4Z" />
            <path className="moon-bell-metal" data-side="deep" d="M-30 41.4H30V43.2H-30ZM-16 24H16V25.4H-16Z" />
          </g>
          <g className="moon-bell-cloth">
            <path className="moon-bell-linen" d="M-16 -19C-8 -14 -7 -8 -8 -3L8 -3C7 -8 8 -14 17 -20C10 -24 6 -18 3 -21C0 -25 -4 -19 -7 -22C-11 -24 -14 -22 -16 -19Z" />
            <path className="moon-bell-linen" d={BAG} />
            <g clipPath={`url(#${id}-bag)`}>
              {[-30, -18, -6, 6, 18, 30].map((v) => (
                <path key={v} className="moon-bell-check" d={`M${v * 0.3} -8C${v} 14 ${v * 1.25} 34 ${v * 1.05} 64`} />
              ))}
              {[6, 19, 32, 45, 57].map((v) => (
                <path key={v} className="moon-bell-check" d={`M-40 ${v}C-14 ${v + 6} 14 ${v + 6} 40 ${v}`} />
              ))}
              <path d="M8 -6C20 16 24 40 10 64H44V-6Z" fillOpacity={0.1} />
              <path className="moon-bell-fold" d="M-4 0C-10 14 -12 26 -10 40M4 0C10 12 14 20 14 30" />
            </g>
            <path className="moon-bell-bow" strokeWidth={4.5} d="M-10 -4.5C-4 -2 4 -2 10 -4.5" />
            <path className="moon-bell-bow" strokeWidth={2.6} d="M-1 -3C-14 -2 -18 8 -10 9C-4 9 0 0 0 -3C2 3 8 10 14 7C19 3 10 -3 0 -3M-1 -3L-7 16M1 -3L8 15" />
          </g>
        </g>
        {tag && (
          <g className="moon-bell-tag" style={{ transform: `translate(${(x + 22 * size).toFixed(1)}px, ${(y + 46 * size).toFixed(1)}px)` }}>
            <path className="moon-bell-string" d="M0 0L9 13" />
            <g transform="translate(9 13) rotate(7)">
              <path className="moon-bell-linen" d="M-3 0L5 -9H46V10H5Z" />
              <circle cx={4.5} cy={0.5} r={1.8} />
              <text x={11} y={5}>{tag}</text>
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}
