"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Pot, POTS, type PotKind } from "./pots";

/*
 * A packing bench: a shelf of pots, four sizes of box, and an order to send.
 *
 * What is picked comes down off the shelf. The smallest box that holds it all is found by trying: tall things first,
 * side by side, and one on another where that fits. The four sizes are marked on the wall, so you can see which it is
 * and by how little the one before it is too small. Then it is shut, taped and has an address on it.
 */

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The boxes, by what goes into them. */
export const BOXES = [
  { w: 150, h: 98 },
  { w: 222, h: 126 },
  { w: 272, h: 160 },
  { w: 350, h: 182 },
];
const GAP = 8;
const WALL = 7;
type Place = { kind: PotKind; x: number; y: number };

/** Tries everything in one box: the tallest first, side by side, and then on top of whatever is lowest. */
function fit(kinds: PotKind[], box: { w: number; h: number }): { places: Place[]; out?: PotKind } {
  const columns: { x: number; w: number; top: number }[] = [];
  const places: Place[] = [];
  for (const kind of [...kinds].sort((a, b) => POTS[b].h - POTS[a].h || POTS[b].w - POTS[a].w)) {
    const { w, h } = POTS[kind];
    const x = columns.reduce((m, c) => Math.max(m, c.x + c.w + GAP), 0);
    if (x + w <= box.w && h <= box.h) {
      columns.push({ x, w, top: h });
      places.push({ kind, x: x + w / 2, y: 0 });
      continue;
    }
    const on = columns.filter((c) => c.w >= w - 6 && c.top + 5 + h <= box.h).sort((a, b) => a.top - b.top)[0];
    if (!on) return { places, out: kind };
    places.push({ kind, x: on.x + on.w / 2, y: on.top + 5 });
    on.top += 5 + h;
  }
  // what room is left over is shared out between them
  const used = columns.reduce((m, c) => Math.max(m, c.x + c.w), 0);
  const spare = (box.w - used) / (columns.length + 1);
  return { places: places.map((p) => ({ ...p, x: p.x + spare * (1 + columns.findIndex((c) => Math.abs(c.x + c.w / 2 - p.x) < 1)) })) };
}

export type Packed = {
  /** Which box, from 0. */
  box: number;
  places: Place[];
  /** How much of it is taken up, 0 to 1. */
  full: number;
  /** What would be left out of the next size down. */
  out?: PotKind;
};
/** The smallest box it all goes into, or nothing if it goes into none of them. */
export function pack(kinds: PotKind[]): Packed | null {
  for (let box = 0; box < BOXES.length; box++) {
    const { places, out } = fit(kinds, BOXES[box]);
    if (out) continue;
    const full = kinds.reduce((n, k) => n + POTS[k].w * POTS[k].h, 0) / (BOXES[box].w * BOXES[box].h);
    return { box, places, full, out: box ? fit(kinds, BOXES[box - 1]).out : undefined };
  }
  return null;
}

const HARE = "M16 118C8 116 6 106 12 102C10 101 9 97 13 95C17 76 28 63 43 57C50 54 54 49 55 43C52 36 55 28 63 26C71 24 78 28 83 35C87 38 87 42 82 44C77 46 73 46 70 49C74 57 74 68 71 79C71 92 72 102 74 109C80 109 87 112 88 118ZM60 29C51 20 45 3 48 -14C57 -9 66 9 66 26C65 29 62 30 60 29Z";
const KINDS: PotKind[] = ["plate", "teapot", "vase", "jug", "bowl", "waves", "spots", "bud"];
const SHELF = 170;
const BENCH = 374;
/** Where each has its place on the shelf. */
const HOME = (() => {
  const all = KINDS.reduce((n, k) => n + POTS[k].w, 0);
  const gap = (860 - 64 - all) / (KINDS.length - 1);
  let x = 32;
  return Object.fromEntries(KINDS.map((k) => [k, ((x += POTS[k].w + gap), x - gap - POTS[k].w / 2)])) as Record<PotKind, number>;
})();
const MIDDLE = 626;

/** Something that hops from where it was to where it is wanted. */
function Hop({ x, y, delay, off, onClick, children }: { x: number; y: number; delay: number; off: number; onClick?: () => void; children: React.ReactNode }) {
  const el = useRef<SVGGElement>(null);
  const was = useRef({ x, y });
  useIsoLayout(() => {
    const from = was.current;
    was.current = { x, y };
    if (from.x === x && from.y === y) return;
    if (!el.current?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at = (px: number, py: number) => `translate(${px}px, ${py}px)`;
    const over = Math.min(from.y, y) - 30;
    const run = el.current.animate(
      [
        { transform: at(from.x, from.y), easing: "cubic-bezier(.3,0,.5,1)" },
        { transform: at(from.x + (x - from.x) * 0.5, over), offset: 0.44, easing: "cubic-bezier(.45,0,.3,1)" },
        { transform: at(x, y + 2), offset: 0.86, easing: "cubic-bezier(.3,0,.3,1)" },
        { transform: at(x, y) },
      ],
      { duration: 860, delay, fill: "backwards" },
    );
    return () => run.cancel();
  }, [x, y, delay]);
  return (
    <g ref={el} style={{ transform: `translate(${x}px, ${y}px)` }} className="moon-packing-pot" data-press={onClick ? "" : undefined} onClick={onClick}>
      <g transform={off ? `translate(${-off} 0)` : undefined}>{children}</g>
    </g>
  );
}

export type PackingBenchProps = Omit<React.ComponentProps<"svg">, "children" | "onSelect"> & {
  /** What has been picked. */
  picked: PotKind[];
  /** 0: picked. 1: packed. 2: shut, and ready to go. */
  step: number;
  /** Somebody has pressed on a pot. */
  onPick?: (kind: PotKind) => void;
  /** Whose it is, and where that is. */
  address?: [name: string, place: string];
  /** They stand where the box will be, so that a small picture can be of that end of the bench alone. */
  near?: boolean;
};

/** The picture: a shelf, a bench, and the box it all goes into. */
export function PackingBench({ picked, step, onPick, address = ["Ines Duarte", "Porto"], near, className, ...props }: PackingBenchProps) {
  const id = `packing-${useId().replace(/[^\w-]/g, "")}`;
  const packed = step > 0 ? pack(picked) : null;
  const shut = step > 1 && !!packed;
  const size = BOXES[packed?.box ?? 2];
  const [w, h] = [size.w + WALL * 2, size.h + WALL];
  const left = MIDDLE - w / 2;
  const top = BENCH - h;
  const label = Math.min(136, w - 62);

  // on the bench they stand in a row, closer together when there are many
  const row = KINDS.filter((k) => picked.includes(k));
  const all = row.reduce((n, k) => n + POTS[k].w, 0);
  const room = 380;
  const gap = row.length > 1 ? Math.min(16, (room - all) / (row.length - 1)) : 0;
  let x = (near ? MIDDLE - room / 2 : 32) + Math.max(0, (room - all - gap * (row.length - 1)) / 2);
  const standing = Object.fromEntries(row.map((k) => [k, ((x += POTS[k].w + gap), x - gap - POTS[k].w / 2)])) as Partial<Record<PotKind, number>>;

  const box = (x: number, y: number, w: number, h: number) => ({ x: `${x}px`, y: `${y}px`, width: `${w}px`, height: `${h}px` }) as React.CSSProperties;
  return (
    <svg viewBox="0 0 860 430" preserveAspectRatio="xMidYMax meet" aria-hidden data-slot="moon-packing" data-step={step} data-shut={shut ? "" : undefined} className={cn("moon-packing block w-full", className)} {...props}>
      <defs>
        <linearGradient id={`${id}-wall`} gradientUnits="userSpaceOnUse" x1="0" y1="-120" x2="860" y2="430">
          <stop offset="0" stopColor="#e3eafa" />
          <stop offset="1" stopColor="#c8d5f2" />
        </linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8dac5" />
          <stop offset="1" stopColor="#d0b996" />
        </linearGradient>
        <linearGradient id={`${id}-card`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dcc39c" />
          <stop offset="1" stopColor="#cbae83" />
        </linearGradient>
      </defs>
      {/* the room goes on past the edges of the picture, so that a place of another shape shows more wall and never less pot */}
      <rect x={-600} y={-900} width={2060} height={1400} fill={`url(#${id}-wall)`} />
      {/* what comes in at the window */}
      <path d="M402 -900L522 -900L338 204L218 204ZM534 -900L654 -900L470 204L350 204ZM216 216L336 216L312 372L192 372ZM348 216L468 216L444 372L324 372Z" fill="#fff" opacity={0.4} />
      {/* the four sizes, marked where the box will stand */}
      {BOXES.map((b, i) => (
        <g key={i} className="moon-packing-size" data-on={packed?.box === i ? "" : undefined}>
          <rect x={MIDDLE - b.w / 2 - WALL} y={BENCH - b.h - WALL} width={b.w + WALL * 2} height={b.h + WALL} rx={2} />
          <text x={MIDDLE + b.w / 2 - 1} y={BENCH - b.h + 9}>
            {i + 1}
          </text>
        </g>
      ))}
      <path d="M118 180v26M742 180v26" stroke="#b79d78" strokeWidth={7} />
      <rect x={22} y={SHELF + 11} width={816} height={4} fill="#1a2550" opacity={0.13} />
      <rect x={22} y={SHELF} width={816} height={11} rx={2} fill={`url(#${id}-wood)`} />
      <rect x={-600} y={BENCH - 2} width={2060} height={58} fill={`url(#${id}-wood)`} />
      <rect x={-600} y={BENCH - 2} width={2060} height={2.5} fill="#fff" opacity={0.65} />

      {/* the box: its back, and the paper it is lined with */}
      <g className="moon-packing-box" data-here={packed ? "" : undefined} style={{ transformOrigin: `${MIDDLE}px ${BENCH}px` }}>
        <ellipse cx={MIDDLE} cy={BENCH + 2} rx={w * 0.55} ry={6} fill="#1a2550" opacity={0.18} />
        <rect style={box(left, top, w, h)} fill="#b2935f" />
        <rect style={box(left + WALL, top, w - WALL * 2, h - WALL)} fill="#a5864f" />
        <g fill="#2f5bff">
          {Array.from({ length: Math.round(size.w / 18) }, (_, i) => (
            <path key={i} transform={`translate(${left + WALL + 12 + i * 18} ${BENCH - 13 - (i % 3) * 3}) rotate(${i * 53})`} d="M-13 -5L2 -12L14 -2L6 9L-9 8Z" opacity={0.55 + 0.45 * ((i * 7) % 5) * 0.2} />
          ))}
        </g>
      </g>

      {KINDS.map((k) => {
        const i = row.indexOf(k);
        const place = packed?.places.find((p) => p.kind === k);
        const [x, y] = place ? [left + WALL + place.x, BENCH - WALL - 1 - place.y] : i < 0 ? [HOME[k], SHELF] : [standing[k]!, BENCH + 3 + (i % 2) * 3];
        // into the box in the order they stand in it, from the bottom up
        const turn = place ? packed!.places.indexOf(place) : Math.max(0, i);
        return (
          <Hop key={k} x={x} y={y} delay={(place && step === 1 ? 320 : 0) + turn * 130} off={POTS[k].off ?? 0} onClick={onPick && k !== "bud" ? () => onPick(k) : undefined}>
            <ellipse rx={POTS[k].w * 0.4} ry={3} fill="#1a2550" opacity={0.16} />
            <Pot kind={k} />
          </Hop>
        );
      })}

      {/* the sides of it you look over, its flaps, and its front when it is shut */}
      <g className="moon-packing-box" data-here={packed ? "" : undefined} style={{ transformOrigin: `${MIDDLE}px ${BENCH}px` }}>
        <g fill="#d6bc92">
          <rect style={box(left, top, WALL, h)} />
          <rect style={box(left + w - WALL, top, WALL, h)} />
          <rect style={box(left, BENCH - WALL, w, WALL)} />
        </g>
        <g className="moon-packing-front">
          <rect style={box(left, top, w, h)} fill={`url(#${id}-card)`} />
          <rect style={box(left, top, w, 1.5)} fill="#fff" opacity={0.5} />
          {/* what is printed on every one of them: whose they are, and which way is up */}
          <g fill="none" stroke="#8d6c3e" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
            <path transform={`translate(${left + w - 52} ${BENCH - 20})`} d="M0 0H34M9 -7V-25M3 -19L9 -25L15 -19M25 -7V-25M19 -19L25 -25L31 -19" />
            {size.h > 110 && (
              <g transform={`translate(${left + w - 44} ${top + 38})`}>
                <circle r={22} />
                <path transform="translate(-11.6 -10.6) scale(.215)" fill="#8d6c3e" stroke="none" d={HARE} />
              </g>
            )}
          </g>
        </g>
        <rect className="moon-packing-flap" style={{ ...box(left, top - 6, w / 2, 7), transformOrigin: `${left + 3}px ${top}px` }} fill="#cdb187" />
        <rect className="moon-packing-flap" data-right="" style={{ ...box(left + w / 2, top - 6, w / 2, 7), transformOrigin: `${left + w - 3}px ${top}px` }} fill="#c3a679" />
        <g className="moon-packing-tape" style={{ transformOrigin: `${MIDDLE}px ${top - 6}px` }}>
          <rect x={MIDDLE - 12} y={top - 6} width={24} height={Math.min(54, h * 0.44)} fill="#2f5bff" />
          <rect x={MIDDLE - 12} y={top - 6} width={24} height={5} fill="#1f3fb0" />
        </g>
        <g className="moon-packing-label">
          <g transform={`translate(${left + 15} ${BENCH - 72})`}>
            <rect y={1.2} width={label} height={56} rx={3} fill="#1a2550" opacity={0.16} />
            <rect width={label} height={56} rx={3} fill="#fff" />
            <text x={11} y={22} fontSize={12.5} fontWeight={580} fill="#0c0d10">
              {address[0]}
            </text>
            <text x={11} y={39} fontSize={12.5} fill="#5f626b">
              {address[1]}
            </text>
            <g transform={`translate(${label - 31} 7)`}>
              <rect width={24} height={29} rx={1.5} fill="#1f3fb0" />
              <rect x={2} y={2} width={20} height={25} fill="none" stroke="#fff" strokeWidth={0.8} opacity={0.7} />
              <path transform="translate(5.4 8.6) scale(.14)" fill="#fff" d={HARE} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
