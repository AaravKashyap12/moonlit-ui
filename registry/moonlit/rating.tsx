"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./rating.css";

/*
 * Rating, inked like a proof.
 *
 * The marks are two layers with the same geometry: hairline outlines, and a
 * still row of solid marks over them that a clip-path reveals. Only the clip
 * edge travels, so ink spreads along the row toward the pointer as you hover
 * and draws back, more slowly, when you leave (280 ms out, 440 ms back; a
 * transition, so it turns around mid-way). Committing presses the chosen mark on
 * pointerdown (scale .9, 160 ms; a glyph-sized mark goes deeper than a control)
 * and lets it back up over 260 ms, the library's one press. The keyboard moves in
 * half steps and the ink moves at once.
 *
 * Semantics are native radios in one group, one per step, so Tab, Space,
 * forms and screen readers behave as they expect. Pointer entry is whole
 * marks; half steps come from the keyboard. Under reduced motion the ink
 * moves at once and nothing scales.
 */

const STAR = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 4.55 : 10;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(3)} ${(12.6 + r * Math.sin(a)).toFixed(3)}`);
  }
  return `M${pts.join("L")}Z`;
})();

function Mark({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("moon-rating-mark", className)} {...props}>
      <path d={STAR} />
    </svg>
  );
}

/**
 * Where the ink edge sits, as CSS: `w` whole marks, then either a fraction of the next mark or,
 * on a whole value, back over the last gap. The size and gap stay CSS variables, so a coarse
 * pointer can widen the gap for 44 px targets without touching this.
 */
function edgeVars(value: number) {
  const v = Math.max(0, value);
  const w = Math.floor(v);
  const f = v - w;
  return { "--ink-w": w, "--ink-f": f, "--ink-t": f || w === 0 ? 0 : 1 } as React.CSSProperties;
}

function Marks({ max, ink, pressed, instant }: { max: number; ink: number; pressed?: number | null; instant?: boolean }) {
  return (
    <>
      <span aria-hidden data-slot="moon-rating-outline" className="moon-rating-row moon-rating-outline">
        {Array.from({ length: max }, (_, i) => (
          <Mark key={i} data-pressed={pressed === i + 1 ? "" : undefined} />
        ))}
      </span>
      <span
        aria-hidden
        data-slot="moon-rating-ink"
        data-instant={instant ? "" : undefined}
        className="moon-rating-row moon-rating-ink"
        style={edgeVars(ink)}
      >
        {Array.from({ length: max }, (_, i) => (
          <Mark key={i} data-pressed={pressed === i + 1 ? "" : undefined} />
        ))}
      </span>
    </>
  );
}

export type RatingProps = {
  /** Number of marks. */
  max?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** The mark under the pointer, or null once it leaves. Use it to say what that mark means before it is chosen. */
  onPreviewChange?: (value: number | null) => void;
  /** Keyboard step. 0.5 (default) adds half steps; the pointer always picks whole marks. */
  step?: 0.5 | 1;
  /** Mark size in px. */
  size?: number;
  name?: string;
  disabled?: boolean;
  /** Accessible name for each value. Defaults to "3.5 stars". */
  getValueLabel?: (value: number, max: number) => string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

const defaultLabel = (v: number) => `${v} ${v === 1 ? "star" : "stars"}`;

/**
 * A rating input with radio semantics. Ink spreads along the marks toward the pointer on hover;
 * a click settles the chosen mark; arrow keys move in half steps.
 */
export function Rating({
  max = 5,
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  onPreviewChange,
  step = 0.5,
  size = 22,
  name,
  disabled,
  getValueLabel = defaultLabel,
  className,
  ...aria
}: RatingProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [hover, setHovered] = useState<number | null>(null);
  const setHover = (v: number | null) => {
    if (v === hover) return;
    setHovered(v);
    onPreviewChange?.(v);
  };
  const [pressed, setPressed] = useState<number | null>(null);
  const [instant, setInstant] = useState(false);
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const autoName = useId();
  const gap = Math.round(size * 0.3);

  const set = (v: number) => {
    if (v === value) return;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };

  // a press ends wherever the pointer is released
  useEffect(() => {
    if (pressed === null) return;
    const up = () => setPressed(null);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [pressed]);

  const values: number[] = [];
  for (let v = step; v <= max + 1e-9; v += step) values.push(Math.round(v * 2) / 2);

  return (
    <div
      role="radiogroup"
      data-slot="moon-rating"
      aria-label={aria["aria-label"]}
      aria-labelledby={aria["aria-labelledby"]}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-hovering={hover !== null ? "" : undefined}
      className={cn("moon-rating", className)}
      style={{ "--rating-size": `${size}px`, "--rating-gap-fine": `${gap}px` } as React.CSSProperties}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        const dir =
          e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
        let next: number | null = null;
        if (dir) next = Math.min(max, Math.max(step, value + dir * step));
        else if (e.key === "Home") next = step;
        else if (e.key === "End") next = max;
        if (next === null) return;
        e.preventDefault();
        setInstant(true);
        setHover(null);
        set(next);
        inputs.current.get(next)?.focus();
      }}
    >
      <span className="moon-rating-stage">
        <Marks max={max} ink={hover ?? value} pressed={pressed} instant={instant} />
        <span className="moon-rating-row moon-rating-hits">
          {Array.from({ length: max }, (_, i) => {
            const whole = i + 1;
            const half = whole - 0.5;
            const radio = (v: number) => (
              <input
                ref={(el) => {
                  if (el) inputs.current.set(v, el);
                  else inputs.current.delete(v);
                }}
                type="radio"
                className="sr-only"
                name={name ?? autoName}
                value={v}
                checked={value === v}
                disabled={disabled}
                aria-label={getValueLabel(v, max)}
                onChange={() => set(v)}
              />
            );
            return (
              <span key={i} data-slot="moon-rating-item" className="moon-rating-item">
                {step === 0.5 && radio(half)}
                <label
                  className="moon-rating-hit"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "touch" || disabled) return;
                    setInstant(false);
                    setHover(whole);
                  }}
                  onPointerDown={(e) => {
                    if (disabled || e.button !== 0) return;
                    setInstant(false);
                    setPressed(whole);
                  }}
                >
                  {radio(whole)}
                </label>
              </span>
            );
          })}
        </span>
      </span>
    </div>
  );
}

export type RatingDisplayProps = {
  /** Any value from 0 to max; fractions are drawn exactly (3.7 inks 70% of the fourth mark). */
  value: number;
  max?: number;
  size?: number;
  /** Accessible name. Defaults to "Rated 3.7 out of 5". */
  label?: string;
  className?: string;
};

/** A read-only rating: the same marks, inked to an exact fraction, read as one image. */
export function RatingDisplay({ value, max = 5, size = 16, label, className }: RatingDisplayProps) {
  const gap = Math.round(size * 0.3);
  const v = Math.min(max, Math.max(0, value));
  return (
    <span
      role="img"
      data-slot="moon-rating-display"
      aria-label={label ?? `Rated ${Math.round(v * 10) / 10} out of ${max}`}
      className={cn("moon-rating moon-rating-display", className)}
      style={{ "--rating-size": `${size}px`, "--rating-gap-fine": `${gap}px` } as React.CSSProperties}
    >
      <span className="moon-rating-stage">
        <Marks max={max} ink={v} instant />
      </span>
    </span>
  );
}
