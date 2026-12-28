"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./stamp.css";

export type StampInk = "oxblood" | "green" | "blue" | "graphite";
export type StampSize = "badge" | "sm" | "md" | "lg";

/** The ink each common status word is set in. Anything else is graphite. */
export const stampInks: Record<string, StampInk> = {
  paid: "oxblood",
  overdue: "oxblood",
  void: "oxblood",
  approved: "green",
  received: "blue",
  draft: "graphite",
};

const inkClass: Record<StampInk, string> = {
  oxblood: "text-(--moon-ink-oxblood)",
  green: "text-(--moon-ink-green)",
  blue: "text-(--moon-ink-blue)",
  graphite: "text-(--moon-ink-graphite)",
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A small stable hash, so the same words always leave the same impression. */
function seedOf(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 997) + 1;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/* ---------- the moon ---------- */

/** How far through its month the moon is on a day, 0 to 1: 0 new, 0.5 full. Counted from the new moon of 6 January 2000, so within about half a day. */
function moonOn(day: string): number {
  const at = Date.parse(`${day} 12:00 UTC`);
  if (Number.isNaN(at)) return 0.5;
  const months = (at - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853;
  return months - Math.floor(months);
}

/** The die, on a 200-unit square. The band across the middle carries the word. */
const C = 100;
const RIM = 94;
const WELL = 60;
const BAND = [79, 122] as const;
const MOON = { y: 58.6, r: 14.6 };
const chord = (r: number, y: number) => Math.sqrt(Math.max(0, r * r - (y - C) ** 2));

/** The lit part of the moon at one height, as distances from its middle. */
function lit(phase: number, y: number): [number, number] | null {
  const h = Math.sqrt(Math.max(0, MOON.r ** 2 - (y - MOON.y) ** 2));
  if (!h) return null;
  const edge = h * Math.cos(phase * 2 * Math.PI);
  const [a, b] = phase < 0.5 ? [edge, h] : [-h, -edge];
  return b - a > 0.6 ? [a, b] : null;
}

/** The night above the band, ruled the way an engraver rules a sky. It leaves the light on the moon bare, and that is all that draws it. */
function Sky({ phase }: { phase: number }) {
  const rules: { x1: number; x2: number; y: number; w: number }[] = [];
  for (let y = C - WELL + 3; y < BAND[0] - 1; y += 2.9) {
    const half = chord(WELL - 1.5, y);
    const w = r2(1.7 - 0.8 * ((y - 40) / 39));
    const light = lit(phase, y);
    const cuts = light ? [[C - half, C + light[0] - 0.9], [C + light[1] + 0.9, C + half]] : [[C - half, C + half]];
    for (const [x1, x2] of cuts) if (x2 - x1 > 1) rules.push({ x1: r2(x1), x2: r2(x2), y: r2(y), w });
  }
  // the same light as a shape, for pale ink on dark paper, which has to draw the light and not the night
  const { r } = MOON;
  const k = r2(Math.abs(Math.cos(phase * 2 * Math.PI)) * r);
  const right = phase < 0.5;
  const bulge = phase > 0.25 && phase < 0.75;
  const shape = `M${C} ${MOON.y - r}A${r} ${r} 0 0 ${right ? 1 : 0} ${C} ${MOON.y + r}A${k} ${r} 0 0 ${right === bulge ? 1 : 0} ${C} ${MOON.y - r}Z`;
  return (
    <>
      <g data-slot="moon-stamp-sky">
        {rules.map((l, i) => (
          <line key={i} x1={l.x1} x2={l.x2} y1={l.y} y2={l.y} strokeWidth={l.w} />
        ))}
        {/* a hair of an edge, so a thin moon keeps its shape */}
        {phase > 0.03 && phase < 0.97 && <path d={shape} strokeWidth={0.8} />}
      </g>
      <path data-slot="moon-stamp-light" d={shape} fill="currentColor" stroke="none" />
    </>
  );
}

/** Words along the ring. The lower ones are set to be read from inside, like the upper. */
function Ring({ id, top, bottom }: { id: string; top?: string; bottom?: string }) {
  const arc = (r: number, up: boolean) => `M${C - r} ${C}A${r} ${r} 0 0 ${up ? 1 : 0} ${C + r} ${C}`;
  const size = (t: string) => Math.min(15, r2(232 / Math.max(1, t.length)));
  return (
    <>
      {top ? (
        <>
          <path id={`${id}-t`} d={arc(70, true)} fill="none" stroke="none" />
          <text data-slot="moon-stamp-ring" fontSize={size(top)}>
            <textPath href={`#${id}-t`} startOffset="50%" textAnchor="middle">
              {top}
            </textPath>
          </text>
        </>
      ) : (
        <Bezel up />
      )}
      {bottom ? (
        <>
          <path id={`${id}-b`} d={arc(81, false)} fill="none" stroke="none" />
          <text data-slot="moon-stamp-ring" fontSize={size(bottom)}>
            <textPath href={`#${id}-b`} startOffset="50%" textAnchor="middle">
              {bottom}
            </textPath>
          </text>
        </>
      ) : (
        <Bezel />
      )}
    </>
  );
}

/** Where there are no words the ring is cut with fine strokes, like the edge of a coin. */
function Bezel({ up }: { up?: boolean }) {
  return (
    <>
      {Array.from({ length: 33 }, (_, i) => {
        const a = ((up ? 180 : 0) + 18 + i * 4.5) * (Math.PI / 180);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return <line key={i} x1={r2(C + 68 * c)} y1={r2(C + 68 * s)} x2={r2(C + 82 * c)} y2={r2(C + 82 * s)} strokeWidth={1.5} />;
      })}
    </>
  );
}

const WAVE = Array.from({ length: 5 }, (_, i) => {
  const y = 68 + i * 16;
  let d = `M${r2(C + chord(RIM + 5, y))} ${y}`;
  for (let k = 0; k < 5; k++) d += `q9 -6.5 18 0t18 0`;
  return d;
});

export type StampProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The status word, written normally ("Paid"). */
  children: string;
  /** The day it was stamped. It is printed under the word, and the moon above it is shown as it was that day. */
  date?: string | Date;
  /** Words round the ring: a name along the top, or a name and a second line along the foot. */
  around?: string | [top: string, bottom: string];
  /** The wavy lines of a cancelled letter, running off to the right. They take no room in the layout. */
  waves?: boolean;
  /** Stamp-pad ink. Defaults from the word: oxblood for paid, overdue and void; green for approved; blue for received; graphite otherwise. */
  ink?: StampInk;
  /** `badge` is a small still mark for tables: a dot of the same ink and the word. */
  size?: StampSize;
  /** Rotation in degrees. Default −8. */
  rotate?: number;
  /** Land with the stamp when it first mounts. Changes to the word, date or ink always land again. */
  appear?: boolean;
  /** Set false to never animate. */
  animate?: boolean;
  /** Wait before landing, in ms. For staggering several stamps. */
  delay?: number;
};

/**
 * Stamp: a final status struck onto a document, like a postmark.
 *
 * The word crosses the die in the editorial italic, the date sits under it and
 * a name can run round the ring. Above the word is the night sky of that date,
 * ruled like an engraving, with the moon in the phase it really had.
 *
 * The press itself is never drawn. Its shadow gathers and sharpens on the
 * paper as it comes down; at contact the ink is there, wet and dark, the
 * rubber gives 3% and springs back flat, and then the ink slowly dries. The
 * impression never travels. One side always went down a little harder than the
 * other, seeded from the words. Under reduced motion it simply appears.
 */
export function Stamp({ children, date, around, waves, ink, size = "md", rotate = -8, appear = true, animate = true, delay, className, style, ...props }: StampProps) {
  const text = children;
  const day = date instanceof Date ? dateFormat.format(date) : date;
  const resolvedInk = ink ?? stampInks[text.trim().toLowerCase()] ?? "graphite";
  const [top, bottom] = typeof around === "string" ? [around] : (around ?? []);

  // Replay whenever what the stamp says changes.
  const value = `${text}|${day ?? ""}|${resolvedInk}`;
  const [play, setPlay] = useState({ value, run: appear ? 1 : 0 });
  if (play.value !== value) setPlay({ value, run: play.run + 1 });
  const playing = animate && size !== "badge" && play.run > 0;
  const id = `stamp-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  if (size === "badge")
    return (
      <span data-slot="moon-stamp" data-size="badge" data-ink={resolvedInk} className={cn("inline-flex items-center gap-1.5 align-middle whitespace-nowrap", inkClass[resolvedInk], className)} style={style} {...props}>
        <span aria-hidden data-slot="moon-stamp-dot" />
        <span data-slot="moon-stamp-word">{text}</span>
      </span>
    );

  const spoken = [text, day, top, bottom].filter(Boolean).join(", ");
  const seed = seedOf(value);
  const wide = Math.min(43, r2(296 / Math.max(4, text.length)));
  return (
    <span
      data-slot="moon-stamp"
      data-size={size}
      data-ink={resolvedInk}
      data-playing={playing ? "" : undefined}
      role="status"
      className={cn("relative inline-grid shrink-0 align-middle select-none", inkClass[resolvedInk], className)}
      style={{ "--stamp-rotate": `${rotate}deg`, ...(delay ? { "--stamp-delay": `${delay}ms` } : null), ...style } as React.CSSProperties}
      {...props}
    >
      <span className="sr-only">{spoken}</span>
      <svg key={`face-${play.run}`} data-slot="moon-stamp-face" aria-hidden focusable="false" viewBox="0 0 200 200" fill="none" stroke="currentColor" className="[grid-area:1/1]">
        <defs>
          {/* the paper's grain takes the hardness off every edge, and the hand leaned to one side */}
          <filter id={id} x="-10%" y="-10%" width={waves ? "210%" : "120%"} height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves={2} seed={seed} result="grain" />
            <feDisplacementMap in="SourceGraphic" in2="grain" scale={0.7} xChannelSelector="R" yChannelSelector="G" result="soft" />
            <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves={1} seed={seed + 31} />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.1 0 0 0 0.34" result="press" />
            <feComposite in="soft" in2="press" operator="in" />
          </filter>
        </defs>
        <g filter={`url(#${id})`}>
          <circle cx={C} cy={C} r={RIM} strokeWidth={3.4} />
          <circle cx={C} cy={C} r={RIM - 5.6} strokeWidth={1.1} />
          {BAND.map((y, i) => {
            const [o, w] = [r2(chord(RIM, y)), r2(chord(WELL, y))];
            return (
              <g key={y}>
                <line x1={C - o} x2={C + o} y1={y} y2={y} strokeWidth={2} />
                <path d={`M${C - w} ${y}A${WELL} ${WELL} 0 0 ${i ? 0 : 1} ${C + w} ${y}`} strokeWidth={1.5} />
              </g>
            );
          })}
          <Sky phase={day ? moonOn(day) : 0.5} />
          <Ring id={id} top={top} bottom={bottom} />
          <text data-slot="moon-stamp-word" x={C} y={r2(100.5 + wide * 0.29)} fontSize={wide} textAnchor="middle">
            {text}
          </text>
          {day && (
            <text data-slot="moon-stamp-date" x={C} y={138.5} textAnchor="middle">
              {day}
            </text>
          )}
          {/* the ground under it, closing the well */}
          {(day ? [145.5, 149.3, 153.1, 156.9] : [126.5, 130.5, 134.5, 138.5, 142.5, 146.5, 150.5, 154.5]).map((y) => {
            const half = r2(chord(WELL - 1.5, y));
            return <line key={y} x1={C - half} x2={C + half} y1={y} y2={y} strokeWidth={1.1} />;
          })}
          {waves && WAVE.map((d) => <path key={d} d={d} strokeWidth={2.6} strokeLinecap="round" />)}
        </g>
      </svg>
      {playing && <span key={`shadow-${play.run}`} aria-hidden data-slot="moon-stamp-shadow" className="[grid-area:1/1]" />}
    </span>
  );
}
