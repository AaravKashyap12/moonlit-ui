"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./xy-pad.css";

/*
 * XY pad that is a map of what you would get.
 *
 * Two numbers in one drag is an old idea, and the pad has always been an empty square: you learn what is in the
 * corner by going there. Here the square is filled with samples. Each is drawn with the two numbers of its own
 * place, so you see every result at once, go to the one you like, and then find the exact spot between.
 *
 * Press a sample for exactly that one. Drag for anything in between, and the samples make room.
 */

export type PadAxis = { label: string; min: number; max: number; step?: number; unit?: string };
export type PadValue = { x: number; y: number };
export type XYPadProps = {
  /** Across, from the left. */
  x: PadAxis;
  /** Up, from the bottom. */
  y: PadAxis;
  /** Draws the result for two numbers, about 40 px across. */
  sample: (x: number, y: number) => React.ReactNode;
  value?: PadValue;
  defaultValue?: PadValue;
  onValueChange?: (value: PadValue) => void;
  /** When it is let go. */
  onValueCommit?: (value: PadValue) => void;
  /** How many samples across and up. */
  across?: number;
  up?: number;
  label?: string;
  disabled?: boolean;
  className?: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, a: PadAxis) => {
  const step = a.step ?? 1;
  return Number(clamp(a.min + Math.round((v - a.min) / step) * step, a.min, a.max).toFixed(4));
};
const share = (v: number, a: PadAxis) => (v - a.min) / (a.max - a.min || 1);
const PAD = 34;

export function XYPad({ x, y, sample, value: valueProp, defaultValue, onValueChange, onValueCommit, across = 7, up = 5, label = "Pad", disabled, className }: XYPadProps) {
  const [own, setOwn] = useState<PadValue>(defaultValue ?? { x: round((x.min + x.max) / 2, x), y: round((y.min + y.max) / 2, y) });
  const value = valueProp ?? own;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 256 });
  const [held, setHeld] = useState(false);
  const from = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const now = useRef(value);
  now.current = value;

  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    if (box.current) seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  /** On a phone fewer fit, and they are drawn as large as ever. */
  const cols = Math.max(3, Math.min(across, Math.floor((size.w - 20) / 46)));
  const cells = useMemo(
    () =>
      Array.from({ length: cols * up }, (_, i) => {
        const [c, r] = [i % cols, Math.floor(i / cols)];
        // evenly set out, whatever their numbers round to
        return { x: round(x.min + ((x.max - x.min) * c) / (cols - 1), x), y: round(y.max - ((y.max - y.min) * r) / (up - 1), y), across: c / (cols - 1), down: r / (up - 1) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cols, up, x.min, x.max, x.step, y.min, y.max, y.step],
  );
  const drawn = useMemo(() => cells.map((c) => sample(c.x, c.y)), [cells, sample]);

  const at = (v: PadValue) => ({ x: PAD + share(v.x, x) * (size.w - 2 * PAD), y: size.h - PAD - share(v.y, y) * (size.h - 2 * PAD) });
  const spot = (c: { across: number; down: number }) => ({ x: PAD + c.across * (size.w - 2 * PAD), y: PAD + c.down * (size.h - 2 * PAD) });
  const set = (v: PadValue) => {
    if (v.x === now.current.x && v.y === now.current.y) return;
    now.current = v;
    if (valueProp === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const place = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const k = r.width / box.current!.clientWidth;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };
  const read = (p: { x: number; y: number }) => ({
    x: round(x.min + clamp((p.x - PAD) / (size.w - 2 * PAD), 0, 1) * (x.max - x.min), x),
    y: round(y.max - clamp((p.y - PAD) / (size.h - 2 * PAD), 0, 1) * (y.max - y.min), y),
  });
  const puck = at(value);

  return (
    <div className={cn("moon-pad", className)} data-slot="moon-pad" role="group" aria-label={label} data-held={held ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      <div
        ref={box}
        dir="ltr"
        className="moon-pad-field"
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = { ...place(e), moved: false };
          setHeld(true);
        }}
        onPointerMove={(e) => {
          const f = from.current;
          if (!f) return;
          const p = place(e);
          if (!f.moved && Math.hypot(p.x - f.x, p.y - f.y) < 5) return;
          f.moved = true;
          set(read(p));
        }}
        onPointerUp={(e) => {
          const f = from.current;
          from.current = null;
          setHeld(false);
          if (!f) return;
          if (!f.moved) {
            // a press is for the sample it is on
            const p = place(e);
            const near = cells.map((c) => ({ c, d: Math.hypot(spot(c).x - p.x, spot(c).y - p.y) })).sort((a, b) => a.d - b.d)[0];
            set({ x: near.c.x, y: near.c.y });
          }
          onValueCommit?.(now.current);
        }}
        onPointerCancel={() => {
          from.current = null;
          setHeld(false);
        }}
      >
        <span className="moon-pad-cross" aria-hidden style={{ left: puck.x }} data-axis="y" />
        <span className="moon-pad-cross" aria-hidden style={{ top: puck.y }} data-axis="x" />
        {cells.map((c, i) => {
          const p = spot(c);
          const d = Math.hypot(p.x - puck.x, p.y - puck.y);
          // those by the puck stand aside for it
          const k = clamp((d - 20) / 34, 0, 1);
          return (
            <span key={i} aria-hidden className="moon-pad-sample" style={{ left: p.x, top: p.y, opacity: k, scale: 0.55 + 0.45 * k }}>
              {drawn[i]}
            </span>
          );
        })}
        <span className="moon-pad-puck" aria-hidden style={{ transform: `translate(${puck.x}px, ${puck.y}px) translate(-50%, -50%)` }}>
          <span>{sample(value.x, value.y)}</span>
        </span>
      </div>
      <div className="moon-pad-foot">
        {([["x", x], ["y", y]] as const).map(([k, a]) => (
          <label key={k} data-axis={k}>
            <span>{a.label}</span>
            <b>
              {value[k].toLocaleString("en-GB")}
              {a.unit && ` ${a.unit}`}
            </b>
            {/* underneath it is two sliders, and that is what a keyboard and a screen reader find */}
            <input
              type="range"
              aria-label={a.label}
              aria-valuetext={`${value[k]}${a.unit ? ` ${a.unit}` : ""}`}
              min={a.min}
              max={a.max}
              step={a.step ?? 1}
              value={value[k]}
              disabled={disabled}
              onChange={(e) => set({ ...now.current, [k]: Number(e.target.value) })}
              onKeyUp={() => onValueCommit?.(now.current)}
              onKeyDown={(e) => {
                // on the way across, up and down belong to the other one
                const [mine, other] = k === "x" ? [["ArrowLeft", "ArrowRight"], ["ArrowDown", "ArrowUp"]] : [["ArrowDown", "ArrowUp"], ["ArrowLeft", "ArrowRight"]];
                const i = other.indexOf(e.key);
                const j = mine.indexOf(e.key);
                if (i < 0 && j < 0) return;
                e.preventDefault();
                const [key, axis, way] = i >= 0 ? [k === "x" ? "y" : "x", k === "x" ? y : x, i ? 1 : -1] : [k, a, j ? 1 : -1];
                const by = (axis.step ?? 1) * (e.shiftKey ? 10 : 1) * way;
                set({ ...now.current, [key]: round(now.current[key as "x" | "y"] + by, axis) });
              }}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
