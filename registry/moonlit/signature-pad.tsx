"use client";

import { Undo2 } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./signature-pad.css";

/*
 * Signature pad: one ruled line with an "×", and ink that behaves like a nib.
 *
 * The stroke is a filled outline built from the pointer's path: smooth
 * quadratic curves through the midpoints, never a polyline. Its width moves
 * only a little (about ±12%): slower and, with a pen, harder strokes lay a
 * touch more ink, and the stroke thins slightly as the pen lifts. Points come
 * from coalesced pointer events under pointer capture, so a fast flourish
 * stays round, and `touch-action: none` is set on the drawing surface only.
 *
 * Undo lifts the last stroke off (a 440 ms fade); Clear lifts them all together.
 * "Type your name instead" swaps in a typed signature on the same line; both
 * are kept, so switching back loses nothing. The consequence of signing is
 * printed under the line, in the flow of the sheet: it wraps onto as many
 * lines as it needs and is never cut off, in either mode. It is also the
 * description of the whole field.
 */

export type SignaturePoint = { x: number; y: number; w: number };

export type SignatureValue =
  | {
      kind: "drawn";
      /** A standalone SVG document of the strokes, cropped to the ink. */
      svg: string;
      /** The same SVG as a data URL, ready for an <img> or an upload. */
      dataUrl: string;
      strokes: SignaturePoint[][];
    }
  | { kind: "typed"; name: string; svg: string; dataUrl: string };

export type SignaturePadProps = {
  /** Visible label for the field. Default "Signature". */
  label?: React.ReactNode;
  /** What signing does, printed under the line: "Signing approves INV-2041". It wraps; put amounts and IDs in `<span className="inline-block max-w-full">` to keep each whole on one line while it fits. */
  consequence: React.ReactNode;
  /** Called with the signature after every stroke, undo, clear or typed change; `null` when empty. */
  onChange?: (value: SignatureValue | null) => void;
  /** Offer "Type your name instead". Default true. */
  allowTyped?: boolean;
  /** Start in typed mode. */
  defaultMode?: "draw" | "type";
  /** Typed name to start with. */
  defaultName?: string;
  /** The ink in the exported SVG. Defaults to the paper theme's ink, so a signature made in dark mode still prints dark. */
  exportInk?: string;
  /** Font family written into the exported typed signature. */
  exportFont?: string;
  disabled?: boolean;
  className?: string;
};

/** Nib width in px at rest. */
const NIB = 2.3;
/** Lifted ink is taken away once it has faded over --moon-tempo-leave. */
const LIFT_MS = 440;

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/**
 * The outline of a stroke of varying width, as an SVG path: both edges are
 * quadratic curves through the midpoints of the offset points, joined by
 * round caps. A single point is a round dot.
 */
export function strokeOutline(pts: SignaturePoint[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) {
    const { x, y, w } = pts[0];
    const r = w / 2;
    return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  }
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x;
    let ty = b.y - a.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const h = pts[i].w / 2;
    left.push([pts[i].x - ty * h, pts[i].y + tx * h]);
    right.push([pts[i].x + ty * h, pts[i].y - tx * h]);
  }
  const side = (s: [number, number][]) => {
    let d = "";
    for (let i = 1; i < s.length - 1; i++) {
      const mx = (s[i][0] + s[i + 1][0]) / 2;
      const my = (s[i][1] + s[i + 1][1]) / 2;
      d += `Q${f(s[i][0])} ${f(s[i][1])} ${f(mx)} ${f(my)}`;
    }
    const last = s[s.length - 1];
    return d + `L${f(last[0])} ${f(last[1])}`;
  };
  const rEnd = pts[n - 1].w / 2;
  const rStart = pts[0].w / 2;
  const back = [...right].reverse();
  return (
    `M${f(left[0][0])} ${f(left[0][1])}` +
    side(left) +
    `A${f(rEnd)} ${f(rEnd)} 0 0 0 ${f(back[0][0])} ${f(back[0][1])}` +
    side(back) +
    `A${f(rStart)} ${f(rStart)} 0 0 0 ${f(left[0][0])} ${f(left[0][1])}Z`
  );
}

const escapeXml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const toDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function drawnValue(strokes: Stroke[], ink: string): SignatureValue | null {
  if (!strokes.length) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const s of strokes)
    for (const p of s.pts) {
      x0 = Math.min(x0, p.x - p.w);
      y0 = Math.min(y0, p.y - p.w);
      x1 = Math.max(x1, p.x + p.w);
      y1 = Math.max(y1, p.y + p.w);
    }
  const w = Math.ceil(x1 - x0);
  const h = Math.ceil(y1 - y0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${f(x0)} ${f(y0)} ${w} ${h}"><path fill="${escapeXml(ink)}" d="${strokes.map((s) => s.d).join("")}"/></svg>`;
  return { kind: "drawn", svg, dataUrl: toDataUrl(svg), strokes: strokes.map((s) => s.pts) };
}

function typedValue(name: string, ink: string, font: string): SignatureValue | null {
  const text = name.trim();
  if (!text) return null;
  const w = Math.ceil(text.length * 17 + 24);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="56" viewBox="0 0 ${w} 56"><text x="12" y="40" font-family="${escapeXml(font)}" font-style="italic" font-size="32" fill="${escapeXml(ink)}">${escapeXml(text)}</text></svg>`;
  return { kind: "typed", name: text, svg, dataUrl: toDataUrl(svg) };
}

type Stroke = { id: number; pts: SignaturePoint[]; d: string; /** Lifted off, and fading. */ leaving?: boolean };

/** Builds a stroke from pointer samples: light smoothing, a min step, and a nib that responds a little. */
function createPen() {
  let pts: SignaturePoint[] = [];
  let last: { x: number; y: number; t: number } | null = null;
  let w = NIB * 0.92;
  return {
    get points() {
      return pts;
    },
    add(x: number, y: number, t: number, pressure: number | null, final = false) {
      if (!last) {
        last = { x, y, t };
        pts.push({ x, y, w });
        return;
      }
      // smooth the hand's tremor, a little: half way to the new sample
      const sx = final ? x : last.x + (x - last.x) * 0.55;
      const sy = final ? y : last.y + (y - last.y) * 0.55;
      const dist = Math.hypot(sx - last.x, sy - last.y);
      if (dist < 1.2 && !final) return;
      const speed = dist / Math.max(1, t - last.t); // px per ms
      const bySpeed = 1.1 - 0.24 * Math.min(1, speed / 2.2); // slow 1.10, fast 0.86
      const byPressure = pressure == null ? 1 : 0.84 + 0.32 * pressure; // a pen at half pressure is 1.0
      const target = NIB * bySpeed * byPressure;
      w += (target - w) * 0.3;
      last = { x: sx, y: sy, t };
      pts.push({ x: sx, y: sy, w });
    },
    /** The pen lifts: the last few points thin a touch. */
    finish() {
      const k = [0.84, 0.9, 0.96];
      for (let i = 0; i < k.length && i < pts.length - 1; i++) {
        const p = pts[pts.length - 1 - i];
        pts[pts.length - 1 - i] = { ...p, w: p.w * k[i] };
      }
      const out = pts;
      pts = [];
      last = null;
      w = NIB * 0.92;
      return out;
    },
  };
}

/** Pressure only means something from a pen (mouse reports a constant 0.5). */
const pressureOf = (e: PointerEvent) => (e.pointerType === "pen" && e.pressure > 0 ? e.pressure : null);

/**
 * A signature field. Draw with a mouse, pen or finger on one ruled line, or
 * type a name instead. Undo and Clear are always visible; the consequence of
 * signing is printed under the line and describes the field. `onChange`
 * receives the signature as an SVG document and a data URL (or `null`).
 */
export function SignaturePad({
  label = "Signature",
  consequence,
  onChange,
  allowTyped = true,
  defaultMode = "draw",
  defaultName = "",
  exportInk = "#1c1917",
  exportFont = "Inter, ui-sans-serif, sans-serif",
  disabled,
  className,
}: SignaturePadProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const consequenceId = `${id}-consequence`;
  const [mode, setMode] = useState<"draw" | "type">(allowTyped ? defaultMode : "draw");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState(defaultName);
  const [drawing, setDrawing] = useState(false);
  const [said, setSaid] = useState("");

  const pad = useRef<HTMLDivElement>(null);
  const live = useRef<SVGPathElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const pen = useRef(createPen());
  const active = useRef<{ id: number; box: DOMRect } | null>(null);
  const frame = useRef(0);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);
  const focusName = useRef(false);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const kept = strokes.filter((s) => !s.leaving);
  const empty = mode === "draw" ? kept.length === 0 : name.trim() === "";

  // report the signature whenever what it is changes (not on mount, not when a leaving stroke is removed)
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const reported = useRef<string | null>(null);
  const key = mode === "draw" ? `d:${kept.map((s) => s.id).join(",")}` : `t:${name.trim()}`;
  useEffect(() => {
    if (reported.current === null) {
      reported.current = key;
      return;
    }
    if (reported.current === key) return;
    reported.current = key;
    onChangeRef.current?.(mode === "draw" ? drawnValue(kept, exportInk) : typedValue(name, exportInk, exportFont));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (mode === "type" && focusName.current) {
      focusName.current = false;
      nameInput.current?.focus();
    }
  }, [mode]);

  // a long name is written smaller, so all of it stays on the line
  const ruler = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = nameInput.current;
    const r = ruler.current;
    if (mode !== "type" || !el || !r) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      setFit(Math.max(0.52, Math.min(1, room / Math.max(1, r.offsetWidth))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, name]);

  const paintLive = () => {
    frame.current = 0;
    live.current?.setAttribute("d", strokeOutline(pen.current.points));
  };

  const sample = (e: PointerEvent, final = false) => {
    const box = active.current!.box;
    pen.current.add(e.clientX - box.left, e.clientY - box.top, e.timeStamp, pressureOf(e), final);
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || active.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // the keyboard comes along, so that Cmd or Ctrl and Z take back what was just drawn
    pad.current?.focus({ preventScroll: true });
    active.current = { id: e.pointerId, box: e.currentTarget.getBoundingClientRect() };
    sample(e.nativeEvent);
    paintLive();
    setDrawing(true);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!active.current || e.pointerId !== active.current.id) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) sample(ev);
    if (!frame.current) frame.current = requestAnimationFrame(paintLive);
  };

  const end = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!active.current || e.pointerId !== active.current.id) return;
    if (e.type === "pointerup") sample(e.nativeEvent, true);
    active.current = null;
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    const pts = pen.current.finish();
    live.current?.setAttribute("d", "");
    setDrawing(false);
    if (!pts.length) return;
    setStrokes((s) => [...s, { id: nextId.current++, pts, d: strokeOutline(pts) }]);
  };

  const lift = (ids: number[]) => {
    setStrokes((s) => s.map((x) => (ids.includes(x.id) ? { ...x, leaving: true } : x)));
    timers.current.push(window.setTimeout(() => setStrokes((s) => s.filter((x) => !ids.includes(x.id))), LIFT_MS));
  };

  const undo = useCallback(() => {
    if (mode !== "draw") return;
    const last = [...strokes].reverse().find((s) => !s.leaving);
    if (!last) return;
    lift([last.id]);
    setSaid(kept.length === 1 ? "Last stroke removed. The signature is empty." : "Last stroke removed.");
  }, [mode, strokes, kept.length]);

  const clear = () => {
    if (mode === "type") {
      setName("");
      nameInput.current?.focus();
      setSaid("Typed name cleared.");
      return;
    }
    lift(kept.map((s) => s.id));
    setSaid("Signature cleared.");
  };

  const switchMode = () => {
    const next = mode === "draw" ? "type" : "draw";
    focusName.current = next === "type";
    setMode(next);
    setSaid(next === "type" ? "" : "Drawing. Use a mouse, pen or finger above the line.");
  };

  return (
    <div
      data-slot="moon-signature-pad"
      data-mode={mode}
      data-disabled={disabled || undefined}
      role="group"
      ref={pad}
      tabIndex={-1}
      aria-labelledby={labelId}
      aria-describedby={consequenceId}
      onKeyDown={(e) => {
        // Cmd/Ctrl+Z undoes a stroke while focus is in the field (the name input keeps its own undo)
        if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && mode === "draw") {
          e.preventDefault();
          undo();
        }
      }}
      className={cn("grid w-full gap-2 outline-none", className)}
    >
      <span id={labelId} data-slot="moon-signature-label" className="text-sm font-medium text-foreground">
        {label}
      </span>

      <div data-slot="moon-signature-sheet" className="moon-signature-sheet relative overflow-hidden rounded-[12px] bg-card">
        {mode === "draw" ? (
          <svg
            role="img"
            aria-label={kept.length ? `Signature drawn, ${kept.length} ${kept.length === 1 ? "stroke" : "strokes"}` : "Signature drawing area, empty"}
            data-slot="moon-signature-surface"
            className="moon-signature-surface absolute inset-0 size-full text-foreground"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
          >
            {strokes.map((s) => (
              <path
                key={s.id}
                d={s.d}
                data-slot="moon-signature-stroke"
                data-leaving={s.leaving ? "" : undefined}
              />
            ))}
            <path ref={live} data-slot="moon-signature-stroke" />
          </svg>
        ) : (
          <>
          <span ref={ruler} aria-hidden className="moon-signature-name pointer-events-none invisible absolute top-0 left-0 whitespace-pre">
            {name}
          </span>
          <input
            ref={nameInput}
            style={{ "--fit": fit } as React.CSSProperties}
            data-slot="moon-signature-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={disabled}
            autoComplete="name"
            spellCheck={false}
            aria-label="Type your full name"
            aria-describedby={consequenceId}
            placeholder="Your full name"
            className="moon-signature-name absolute inset-x-0 top-[87px] h-11 bg-transparent pr-6 pl-12 text-foreground outline-none"
          />
          </>
        )}

        {/* the ruled part of the sheet; the drawing surface spans the whole sheet, so a descender can fall below the line */}
        <div aria-hidden className="moon-signature-field">
          <span data-slot="moon-signature-hint" data-hidden={mode !== "draw" || drawing || kept.length > 0 || undefined} className="moon-signature-hint">
            Sign above the line
          </span>
          <span data-slot="moon-signature-mark" className="moon-signature-x">
            ×
          </span>
          <span data-slot="moon-signature-rule" className="moon-signature-rule" />
        </div>
        <p id={consequenceId} data-slot="moon-signature-consequence" className="moon-signature-consequence">
          {consequence}
        </p>
      </div>

      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {allowTyped ? (
          <button type="button" data-slot="moon-signature-switch" onClick={switchMode} disabled={disabled} className="moon-signature-switch text-left">
            {mode === "draw" ? "Type your name instead" : "Draw it instead"}
          </button>
        ) : (
          <span />
        )}
        <div className="-mr-3 ml-auto flex flex-wrap items-center justify-end gap-1">
          {/* focusable when disabled, so focus stays put after the last stroke goes */}
          <Button variant="ghost" size="sm" onClick={undo} disabled={disabled || mode !== "draw" || kept.length === 0} focusableWhenDisabled>
            <Undo2 aria-hidden />
            Undo
          </Button>
          <Button variant="ghost" size="sm" onClick={clear} disabled={disabled || empty} focusableWhenDisabled>
            Clear
          </Button>
        </div>
      </div>

      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
