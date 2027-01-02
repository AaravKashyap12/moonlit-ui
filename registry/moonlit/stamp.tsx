"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import { known, punch, type Punched } from "./punch";
import "./stamp.css";

/*
 * Stamp: a final status, punched through the document.
 *
 * Ink can be left off, copied or wiped away. A bank that had paid a cheque used to put it under a row of pins, and the
 * word was no longer on the paper but missing from it. That is what this is for: a thing that is done, and can’t be
 * made not to have been. What you see in the letters is what lies under the sheet.
 *
 * It goes through from left to right, as quick as it can be read, and what falls out is the paper the word was made of.
 */

export type StampInk = "oxblood" | "green" | "blue" | "graphite";
export type StampSize = "badge" | "sm" | "md" | "lg";

/** What lies under each common status word. Under anything else it is graphite. */
export const stampInks: Record<string, StampInk> = {
  paid: "blue",
  received: "blue",
  approved: "green",
  overdue: "oxblood",
  void: "oxblood",
  draft: "graphite",
};

const inkClass: Record<StampInk, string> = {
  oxblood: "text-(--moon-ink-oxblood)",
  green: "text-(--moon-ink-green)",
  blue: "text-(--moon-ink-blue)",
  graphite: "text-(--moon-ink-graphite)",
};

/** How tall a word is at each size, how wide it may be, and how long the line after it is, in px. */
const SIZES = { sm: { tall: 29, wide: 128, on: 60 }, md: { tall: 43, wide: 172, on: 92 }, lg: { tall: 63, wide: 252, on: 132 } };
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const r2 = (n: number) => Math.round(n * 100) / 100;
/** How long the pins take to go through a word, and how long what falls out is in the air, in ms. */
const THROUGH = 420;
const FALL = 1500;

type Hole = { x: number; y: number; r: number };
/** A round hole for every pin, moved and sized, as one path. */
const rounds = (holes: Hole[], down: number, size: number) =>
  holes.map(({ x, y, r }) => `M${r2(x - r * size)} ${r2(y + r * down)}a${r2(r * size)} ${r2(r * size)} 0 1 0 ${r2(r * size * 2)} 0a${r2(r * size)} ${r2(r * size)} 0 1 0 ${r2(-r * size * 2)} 0Z`).join("");

/** Where every hole is, for a word with a date under it. */
function plan(word: Punched, date: Punched | null, size: keyof typeof SIZES, line: boolean) {
  const { tall, wide, on } = SIZES[size];
  const pitch = Math.min(tall / word.down, wide / word.across);
  const holes: Hole[] = word.holes.map(([x, y]) => ({ x: (x + 0.5) * pitch, y: (y + 0.5) * pitch, r: pitch * 0.38 }));
  let w = word.across * pitch;
  let h = word.down * pitch;
  // a row of pins after the word, so that nothing can be added to it
  const after: Hole[] = [];
  if (line) for (let x = w + pitch * 1.5; x < w + on; x += pitch) after.push({ x: x + pitch * 0.5, y: h / 2, r: pitch * 0.38 });
  if (date) {
    const small = Math.min(pitch * 0.62, Math.max(w, tall * 2.6) / date.across);
    const top = h + Math.max(pitch * 1.25, 7);
    for (const [x, y] of date.holes) holes.push({ x: (x + 0.5) * small, y: top + (y + 0.5) * small, r: small * 0.37 });
    w = Math.max(w, date.across * small);
    h = top + date.down * small;
  }
  return { holes: [...holes, ...after], w: r2(w), h: r2(h) };
}

/** What falls out: a round of paper for every hole. Drawn while it falls, and then gone. */
function Bits({ holes, w, h, delay }: { holes: Hole[]; w: number; h: number; delay: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const all = useRef(holes);
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c || matchMedia("(prefers-reduced-motion: reduce)").matches) return setDone(true);
    const dpr = Math.min(2, devicePixelRatio || 1);
    [el.width, el.height] = [el.clientWidth * dpr, el.clientHeight * dpr];
    const [left, top] = [-el.offsetLeft, -el.offsetTop];
    // in a narrow place the word is drawn smaller than it was planned
    const face = el.parentElement?.querySelector("[data-slot=moon-stamp-face]");
    const scale = face ? Math.min(1, parseFloat(getComputedStyle(face).width) / w || 1) : 1;
    const look = getComputedStyle(el);
    const paper = look.color;
    const shade = look.getPropertyValue("--moon-stamp-shade").trim() || "rgb(12 13 30 / 0.3)";
    let seed = 7;
    const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const bits = all.current.map((p) => ({ ...p, at: (p.x / w) * THROUGH + chance() * 50, vx: (chance() - 0.5) * 62, vy: -20 - chance() * 46, spin: 5 + chance() * 11, turn: chance() * 6, tip: chance() * 3 }));
    const began = performance.now() + delay;
    let frame = 0;
    const step = (now: number) => {
      const t = now - began;
      if (t > THROUGH + FALL) return setDone(true);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, el.clientWidth, el.clientHeight);
      for (const b of bits) {
        const s = (t - b.at) / 1000;
        if (s < 0) continue;
        // it falls as paper does: not fast, and from side to side
        const y = b.y * scale + b.vy * s + 232 * s * s;
        const x = b.x * scale + b.vx * s + Math.sin(b.turn + s * 5.5) * 7 * s;
        c.save();
        c.globalAlpha = Math.min(1, Math.max(0, (FALL / 1000 - s) * 3.4));
        c.translate(left + x, top + y);
        c.rotate(b.tip + s * 1.4);
        c.scale(scale, scale * (0.28 + 0.72 * Math.abs(Math.cos(b.turn + s * b.spin))));
        c.fillStyle = shade;
        c.beginPath();
        c.arc(0.5, 1.3, b.r * 1.06, 0, 7);
        c.fill();
        c.fillStyle = paper;
        c.beginPath();
        c.arc(0, 0, b.r, 0, 7);
        c.fill();
        c.restore();
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      el.width = el.height = 0;
    };
    // what it says is settled before it falls, and a new word has bits of its own
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return done ? null : <canvas ref={canvas} aria-hidden data-slot="moon-stamp-bits" style={{ width: w + 120, height: h + 260 }} />;
}

export type StampProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The status word, written normally ("Paid"). */
  children: string;
  /** The day it was done. It is punched under the word, in smaller holes. */
  date?: string | Date;
  /** Who did it, or a name and a second line such as a reference. Set in small type under the holes. */
  around?: string | [top: string, bottom: string];
  /** A row of holes on from the word, so that nothing can be added after it. It takes no room in the layout. */
  waves?: boolean;
  /** What lies under the sheet. Goes by the word: blue under paid and received, green under approved, oxblood under overdue and void, graphite under the rest. */
  ink?: StampInk;
  /** `badge` is a small still mark for tables: one hole, with the same under it, and the word. */
  size?: StampSize;
  /** Rotation in degrees. */
  rotate?: number;
  /** Go through when it first mounts. A change of word, date or ink always goes through again. */
  appear?: boolean;
  /** Set false to never animate. */
  animate?: boolean;
  /** Wait before it does, in ms. For staggering several stamps. */
  delay?: number;
};

/** A final status, punched through a document: Paid, Approved, Received, Void. */
export function Stamp({ children, date, around, waves, ink, size = "md", rotate = 0, appear = true, animate = true, delay, className, style, ...props }: StampProps) {
  const text = children;
  const day = date instanceof Date ? dateFormat.format(date) : date;
  const resolvedInk = ink ?? stampInks[text.trim().toLowerCase()] ?? "graphite";
  const [top, bottom] = typeof around === "string" ? [around] : (around ?? []);

  // Replay whenever what the stamp says changes.
  const value = `${text}|${day ?? ""}|${resolvedInk}`;
  const [play, setPlay] = useState({ value, run: appear ? 1 : 0 });
  if (play.value !== value) setPlay({ value, run: play.run + 1 });
  const playing = animate && size !== "badge" && play.run > 0;

  // a writing these faces haven't got is read off a canvas, which takes a browser
  const needs = size !== "badge" && !(known(text) && known(day ?? "", true));
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  const { holes, w, h } = useMemo(() => {
    const none: Punched = { holes: [], across: 1, down: 7 };
    return plan(needs && !here && !known(text) ? none : punch(text), day ? (needs && !here && !known(day, true) ? null : punch(day, true)) : null, size === "badge" ? "sm" : size, !!waves);
  }, [text, day, size, waves, needs, here]);

  if (size === "badge")
    return (
      <span data-slot="moon-stamp" data-size="badge" data-ink={resolvedInk} className={cn("inline-flex items-center gap-1.5 align-middle whitespace-nowrap", inkClass[resolvedInk], className)} style={style} {...props}>
        <span aria-hidden data-slot="moon-stamp-dot" />
        <span data-slot="moon-stamp-word">{text}</span>
      </span>
    );

  return (
    <span
      data-slot="moon-stamp"
      data-size={size}
      data-ink={resolvedInk}
      data-playing={playing ? "" : undefined}
      role="status"
      className={cn("relative inline-block max-w-full align-middle select-none", inkClass[resolvedInk], className)}
      style={{ "--stamp-rotate": `${rotate}deg`, ...(delay ? { "--stamp-delay": `${delay}ms` } : null), ...style } as React.CSSProperties}
      {...props}
    >
      <span className="sr-only">{[text, day, top, bottom].filter(Boolean).join(", ")}</span>
      <svg key={`face-${play.run}`} data-slot="moon-stamp-face" aria-hidden focusable="false" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {/* the edge of the paper, lit from above; the shade it throws in the hole; and what lies under it */}
        <path data-layer="edge" d={rounds(holes, 0.14, 1)} />
        <path data-layer="shade" d={rounds(holes, 0, 1)} />
        <path data-layer="under" d={rounds(holes, 0.13, 0.83)} />
      </svg>
      {top && (
        <span aria-hidden data-slot="moon-stamp-by">
          {top}
          {bottom && `, ${bottom}`}
        </span>
      )}
      {playing && holes.length > 0 && <Bits key={`bits-${play.run}`} holes={holes} w={w} h={h} delay={delay ?? 0} />}
    </span>
  );
}
