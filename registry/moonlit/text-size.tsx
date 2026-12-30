"use client";

import { AArrowDown, AArrowUp } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./text-size.css";

/*
 * Text size, set by an optician's chart.
 *
 * Small, medium and large are somebody else's guess. What size you need depends on your eyes, your screen and how far
 * away you hold it, and there is a quick way to find out all three at once: press the smallest line you can read.
 * People read with ease at about twice the size of the smallest print they can make out, so that is what it sets.
 */

export type TextSizeProps = {
  /** In pixels. */
  value?: number;
  defaultValue?: number;
  /** The size, and what that is of the page's own: 1.25. */
  onValueChange?: (px: number, times: number) => void;
  /** The page's own size, and the smallest it will go. */
  base?: number;
  max?: number;
  /** What they are going to read, to see it in. */
  children?: React.ReactNode;
  /** The chart, from the largest down. Short words that can't be guessed from one another. */
  lines?: string[];
  label?: string;
  className?: string;
};

const LINES = ["candle river", "seven green apple", "north table window", "copper morning salt", "paper garden eleven stone", "yellow button harbour quiet", "thimble orange station cloud", "walnut silver evening bridge pencil", "feather market violet compass lantern"];
const FIRST = 24;
const STEP = 1.21;
/** How large the lines are, in pixels. */
export const chartSizes = (n: number) => Array.from({ length: n }, (_, i) => FIRST / STEP ** i);

export function TextSize({ value: valueProp, defaultValue, onValueChange, base = 16, max = 40, children, lines = LINES, label = "Text size", className }: TextSizeProps) {
  const [own, setOwn] = useState(defaultValue ?? base);
  const value = valueProp ?? own;
  const [read, setRead] = useState<number | null>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const sizes = chartSizes(lines.length);

  const set = (px: number) => {
    const v = Math.min(max, Math.max(base, Math.round(px)));
    if (valueProp === undefined) setOwn(v);
    if (v !== value) onValueChange?.(v, Math.round((v / base) * 100) / 100);
    return v;
  };
  const choose = (i: number) => {
    setRead(i);
    set(sizes[i] * 2);
  };
  const twice = read === null ? null : sizes[read] * 2;
  const says =
    read === null ? "Hold it as far away as you usually do" : twice! <= base ? "This page is large enough for you as it is" : twice! >= max ? "That is as large as it goes" : Math.round(twice!) === value ? "Twice the smallest you can read. That is the size people read with ease" : "Set by hand";

  return (
    <div role="group" aria-label={label} className={cn("moon-text-size", className)} data-slot="moon-text-size">
      <div className="moon-text-size-chart" role="radiogroup" aria-label="The smallest line you can read" aria-describedby={`${id}-says`} data-read={read !== null ? "" : undefined}>
        <p aria-hidden>Press the smallest line you can read</p>
        {lines.map((l, i) => (
          <button
            key={l}
            ref={(el) => void (rows.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={read === i}
            tabIndex={i === (read ?? 0) ? 0 : -1}
            // read, and too small to read
            data-past={read !== null && i > read ? "" : undefined}
            style={{ "--k": sizes[i] / 20, height: Math.max(21, sizes[i] * 1.72) } as React.CSSProperties}
            onClick={() => choose(i)}
            onKeyDown={(e) => {
              const by = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (!by) return;
              e.preventDefault();
              const to = Math.min(lines.length - 1, Math.max(0, i + by));
              rows.current[to]?.focus();
              choose(to);
            }}
          >
            {/* drawn at 20 and made smaller, since some browsers won't set type below a certain size */}
            <span>{l}</span>
          </button>
        ))}
      </div>
      {children && (
        <div className="moon-text-size-page" style={{ fontSize: value }}>
          {children}
        </div>
      )}
      <div className="moon-text-size-foot">
        <p id={`${id}-says`} role="status">
          <b>{value} px</b>
          <span>{says}</span>
        </p>
        <button type="button" className="moon-target" aria-label="Smaller" disabled={value <= base} onClick={() => set(value - 1)}>
          <AArrowDown aria-hidden />
        </button>
        <button type="button" className="moon-target" aria-label="Larger" disabled={value >= max} onClick={() => set(value + 1)}>
          <AArrowUp aria-hidden />
        </button>
      </div>
    </div>
  );
}
