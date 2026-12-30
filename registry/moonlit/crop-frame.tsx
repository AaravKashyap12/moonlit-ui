"use client";

import { Check, RotateCcw, Scissors } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./crop-frame.css";

/*
 * Crop frame: draw round what matters, once.
 *
 * A picture is used in many shapes, and cropping it for each is the same decision made over and over. So make it
 * once, the way a picture editor marks a contact sheet: draw a loop round what has to stay. Every shape is then
 * cut to keep it, all at the same time, as the loop closes. A shape that can't hold it all says how much is lost.
 *
 * The loop can be moved and stretched, and any one cut can be pulled into place by hand. What comes out is plain
 * numbers, 0 to 1, for your server or for CSS.
 */

export type Box = { x: number; y: number; w: number; h: number };
export type CropShape = { id: string; label: string; /** Width over height: 16 / 9. */ ratio: number; round?: boolean };
export type CropValue = { keep: Box; crops: Record<string, Box> };
type Point = [number, number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const SHAPES: CropShape[] = [
  { id: "wide", label: "Banner", ratio: 16 / 9 },
  { id: "square", label: "Post", ratio: 1 },
  { id: "tall", label: "Story", ratio: 9 / 16 },
  { id: "round", label: "Avatar", ratio: 1, round: true },
];
const ROOM = { Close: 1.12, Medium: 1.5, Wide: 2.3 } as const;
type Room = keyof typeof ROOM;

/** Cuts one shape round what must stay, in a picture `ratio` wide for its height. `lost` is how much of it is cut off. */
export function cropTo(keep: Box, picture: number, shape: number, room = 1.5, nudge: Point = [0, 0]): Box & { lost: number } {
  // measured in heights of the picture, so that both ways are the same length
  const k = { w: keep.w * picture, h: keep.h, x: (keep.x + keep.w / 2) * picture, y: keep.y + keep.h / 2 };
  const most = Math.min(picture, shape);
  const w = Math.min(most, Math.max(k.w * room, k.h * room * shape, most * 0.12));
  const h = w / shape;
  const x = clamp(k.x - w / 2 + nudge[0] * w, 0, picture - w);
  const y = clamp(k.y - h / 2 + nudge[1] * h, 0, 1 - h);
  const seen = Math.max(0, Math.min(x + w, k.x + k.w / 2) - Math.max(x, k.x - k.w / 2)) * Math.max(0, Math.min(y + h, k.y + k.h / 2) - Math.max(y, k.y - k.h / 2));
  return { x: x / picture, y, w: w / picture, h, lost: clamp(1 - seen / (k.w * k.h || 1), 0, 1) };
}

/** A loop that hugs a box, for when none has been drawn: a little fuller than an oval, and not quite even. */
const oval = (b: Box): Point[] =>
  Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2 - 1.9;
    const fat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
    const drift = 1 + Math.sin(a * 2 + 1) * 0.02;
    return [b.x + b.w / 2 + fat(Math.cos(a)) * (b.w / 2) * drift, b.y + b.h / 2 + fat(Math.sin(a)) * (b.h / 2) * drift];
  });
const boxOf = (p: Point[]): Box => {
  const [x, y] = [p.map((q) => q[0]), p.map((q) => q[1])];
  return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) };
};
/** The hand's line with the shake taken out, as a closed curve. */
function smooth(points: Point[]) {
  const far = points.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
  const even: Point[] = [];
  for (let i = 1, gone = 0, next = 0; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next <= gone + d && d > 0) {
      const k = (next - gone) / d;
      even.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      next += far / 40;
    }
    gone += d;
  }
  let p = even;
  for (let pass = 0; pass < 3; pass++) p = p.map((q, i) => [0, 1].map((k) => (p[(i - 1 + p.length) % p.length][k] + q[k] * 2 + p[(i + 1) % p.length][k]) / 4) as Point);
  return p;
}
function pathOf(p: Point[], w: number, h: number, closed = true) {
  if (p.length < 2) return "";
  const at = (q: Point): Point => [q[0] * w, q[1] * h];
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = (q: Point) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  if (!closed) return p.map((q, i) => `${i ? "L" : "M"}${s(at(q))}`).join("");
  const last = at(p[p.length - 1]);
  let d = `M${s(mid(last, at(p[0])))}`;
  p.forEach((q, i) => (d += `Q${s(at(q))} ${s(mid(at(q), at(p[(i + 1) % p.length])))}`));
  return `${d}Z`;
}
const refit = (p: Point[], from: Box, to: Box): Point[] => p.map(([x, y]) => [to.x + ((x - from.x) / (from.w || 1)) * to.w, to.y + ((y - from.y) / (from.h || 1)) * to.h]);

export type CropFrameProps = {
  src: string;
  alt: string;
  shapes?: CropShape[];
  /** What must stay, 0 to 1 across and down. */
  keep?: Box;
  defaultKeep?: Box;
  onValueChange?: (value: CropValue) => void;
  /** The picture's width over its height, if you know it, so that nothing moves as it loads. */
  ratio?: number;
  className?: string;
};

const WHOLE: Box = { x: 0.3, y: 0.3, w: 0.4, h: 0.4 };

export function CropFrame({ src, alt, shapes = SHAPES, keep: keepProp, defaultKeep = WHOLE, onValueChange, ratio: known, className }: CropFrameProps) {
  const [ratio, setRatio] = useState(known ?? 1.5);
  const [own, setOwn] = useState(defaultKeep);
  const keep = keepProp ?? own;
  const [loop, setLoop] = useState<Point[]>(() => oval(keep));
  /** Two of these on a page each have their own choice. */
  const rooms = useId();
  const [room, setRoom] = useState<Room>("Medium");
  const [nudges, setNudges] = useState<Record<string, Point>>({});
  const [drawing, setDrawing] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const [wet, setWet] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  const pen = useRef<{ under: SVGPathElement | null; line: SVGPathElement | null }>({ under: null, line: null });
  const hand = useRef<{ kind: "draw" | "move" | "size"; points: Point[]; at: Point; from: Box; loop: Point[]; corner: Point } | null>(null);
  const sent = useRef(keep);

  const crops = useMemo(() => Object.fromEntries(shapes.map((s) => [s.id, cropTo(keep, ratio, s.ratio, ROOM[room], nudges[s.id])])), [shapes, keep, ratio, room, nudges]);
  const give = (next: Box, r = room, n = nudges) => {
    sent.current = next;
    if (keepProp === undefined) setOwn(next);
    onValueChange?.({ keep: next, crops: Object.fromEntries(shapes.map((s) => { const { lost: _, ...box } = cropTo(next, ratio, s.ratio, ROOM[r], n[s.id]); return [s.id, box]; })) });
  };
  useEffect(() => {
    if (!keepProp || keepProp === sent.current) return;
    if ((["x", "y", "w", "h"] as const).every((k) => Math.abs(keepProp[k] - sent.current[k]) < 1e-6)) return;
    sent.current = keepProp;
    setLoop(oval(keepProp));
    setWet((n) => n + 1);
  }, [keepProp]);

  const spot = (e: { clientX: number; clientY: number }): Point => {
    const b = sheet.current!.getBoundingClientRect();
    return [clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / b.height, 0, 1)];
  };
  const place = (box: Box, from = keep, line = loop) => {
    const w = clamp(box.w, 0.03, 1);
    const h = clamp(box.h, 0.03, 1);
    const to = { w, h, x: clamp(box.x, 0, 1 - w), y: clamp(box.y, 0, 1 - h) };
    setLoop(refit(line, from, to));
    give(to);
  };

  const W = 1000;
  const H = W / ratio;
  const line = pathOf(loop, W, H);
  const shown = over ? shapes.find((s) => s.id === over) : null;
  const frame = shown && crops[shown.id];
  const failing = shapes.filter((s) => crops[s.id].lost > 0.015);

  return (
    <div role="group" aria-label="Crop" data-slot="moon-crop" data-drawing={drawing ? "" : undefined} className={cn("moon-crop", className)}>
      <div className="moon-crop-panel">
        <div
          ref={sheet}
          className="moon-crop-sheet"
          style={{ aspectRatio: ratio }}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.preventDefault();
            const at = spot(e);
            const part = (e.target as HTMLElement).dataset;
            e.currentTarget.setPointerCapture(e.pointerId);
            const corner = part.corner?.split(",").map(Number) as Point | undefined;
            const kind = corner ? "size" : part.grip !== undefined ? "move" : "draw";
            hand.current = { kind, points: [at], at, from: keep, loop, corner: corner ?? [0, 0] };
            if (kind !== "draw") e.currentTarget.querySelector<HTMLElement>(".moon-crop-grip")?.focus({ preventScroll: true });
          }}
          onPointerMove={(e) => {
            const h = hand.current;
            if (!h) return;
            const at = spot(e);
            const [dx, dy] = [at[0] - h.at[0], at[1] - h.at[1]];
            if (h.kind === "move") return place({ ...h.from, x: h.from.x + dx, y: h.from.y + dy }, h.from, h.loop);
            if (h.kind === "size") {
              const [cx, cy] = h.corner;
              const x = cx ? h.from.x : Math.min(h.from.x + dx, h.from.x + h.from.w - 0.03);
              const y = cy ? h.from.y : Math.min(h.from.y + dy, h.from.y + h.from.h - 0.03);
              return place({ x, y, w: cx ? h.from.w + dx : h.from.x + h.from.w - x, h: cy ? h.from.h + dy : h.from.y + h.from.h - y }, h.from, h.loop);
            }
            const last = h.points[h.points.length - 1];
            if (Math.hypot((at[0] - last[0]) * ratio, at[1] - last[1]) < 0.004) return;
            h.points.push(at);
            if (h.points.length === 3) setDrawing(true);
            const d = pathOf(h.points, W, H, false);
            pen.current.under?.setAttribute("d", d);
            pen.current.line?.setAttribute("d", d);
          }}
          onPointerUp={() => {
            const h = hand.current;
            hand.current = null;
            setDrawing(false);
            if (h?.kind !== "draw" || h.points.length < 6) return;
            const next = smooth(h.points);
            const box = boxOf(next);
            // a slip of the hand is not a loop
            if (box.w * ratio < 0.05 || box.h < 0.05) return;
            setLoop(next);
            setNudges({});
            setWet((n) => n + 1);
            give(box, room, {});
          }}
          onPointerCancel={() => ((hand.current = null), setDrawing(false))}
        >
          <img src={src} alt={alt} draggable={false} onLoad={(e) => !known && setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.5)} ref={(el) => { if (el?.complete && !known && el.naturalWidth && Math.abs(el.naturalWidth / el.naturalHeight - ratio) > 0.001) setRatio(el.naturalWidth / el.naturalHeight); }} />
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden preserveAspectRatio="none">
            <path className="moon-crop-dim" fillRule="evenodd" d={frame ? `M0 0H${W}V${H}H0ZM${frame.x * W} ${frame.y * H}h${frame.w * W}v${frame.h * H}h${-frame.w * W}Z` : `M0 0H${W}V${H}H0Z${line}`} data-frame={frame ? "" : undefined} />
            <g key={wet} className="moon-crop-loop" data-wet={wet ? "" : undefined}>
              <path pathLength={1} d={line} />
              <path pathLength={1} d={line} />
            </g>
            <g className="moon-crop-pen">
              <path ref={(el) => void (pen.current.under = el)} />
              <path ref={(el) => void (pen.current.line = el)} />
            </g>
            {frame && <rect className="moon-crop-cut" x={frame.x * W} y={frame.y * H} width={frame.w * W} height={frame.h * H} rx={shown?.round ? (frame.w * W) / 2 : 6} />}
          </svg>
          <div
            className="moon-crop-grip"
            data-grip=""
            role="slider"
            tabIndex={0}
            aria-label="What must stay"
            aria-valuenow={Math.round((keep.x + keep.w / 2) * 100)}
            aria-valuetext={`${Math.round((keep.x + keep.w / 2) * 100)}% across, ${Math.round((keep.y + keep.h / 2) * 100)}% down, ${Math.round(keep.w * 100)} by ${Math.round(keep.h * 100)}%`}
            style={{ left: `${keep.x * 100}%`, top: `${keep.y * 100}%`, width: `${keep.w * 100}%`, height: `${keep.h * 100}%` }}
            onKeyDown={(e) => {
              const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
              if (!step) return;
              e.preventDefault();
              const [dx, dy] = step.map((v) => v * 0.02);
              if (e.shiftKey) place({ x: keep.x - dx / 2, y: keep.y + dy / 2, w: keep.w + dx, h: keep.h - dy });
              else place({ ...keep, x: keep.x + dx, y: keep.y + dy });
            }}
          >
            {[[0, 0], [1, 0], [0, 1], [1, 1]].map((c) => (
              <i key={c.join()} data-corner={c.join()} style={{ left: `${c[0] * 100}%`, top: `${c[1] * 100}%` }} />
            ))}
          </div>
        </div>
        <ul className="moon-crop-cuts">
          {shapes.map((s) => (
            <Cut key={s.id} shape={s} src={src} ratio={ratio} crop={crops[s.id]} still={drawing} onOver={setOver} onNudge={(by, start) => { const next = { ...nudges, [s.id]: by ? ([start[0] + by[0], start[1] + by[1]] as Point) : ([0, 0] as Point) }; setNudges(next); give(keep, room, next); }} nudge={nudges[s.id] ?? [0, 0]} />
          ))}
        </ul>
      </div>
      <div className="moon-crop-foot">
        <span aria-live="polite" data-lost={failing.length ? "" : undefined}>
          {failing.length ? (
            <>
              <Scissors aria-hidden /> {failing.length === 1 ? `${failing[0].label} can’t hold it all` : `${failing.length} can’t hold it all`}
            </>
          ) : (
            "Draw round what matters"
          )}
        </span>
        <span role="radiogroup" aria-label="Room round it" className="moon-crop-room">
          {(Object.keys(ROOM) as Room[]).map((r) => (
            <label key={r}>
              <input type="radio" name={rooms} className="sr-only" checked={room === r} onChange={() => (setRoom(r), give(keep, r))} />
              {r}
            </label>
          ))}
        </span>
      </div>
    </div>
  );
}

/* ---- one cut */

function Cut({ shape, src, ratio, crop, still, onOver, onNudge, nudge }: { shape: CropShape; src: string; ratio: number; crop: Box & { lost: number }; still: boolean; onOver: (id: string | null) => void; onNudge: (by: Point | null, start: Point) => void; nudge: Point }) {
  const held = useRef<{ x: number; y: number; start: Point } | null>(null);
  const [pulling, setPulling] = useState(false);
  const lost = crop.lost > 0.015;
  const moved = nudge[0] !== 0 || nudge[1] !== 0;
  const s = 1 / crop.w;
  return (
    <li className="moon-crop-cut-item" style={{ "--r": shape.ratio } as React.CSSProperties} data-lost={lost ? "" : undefined} data-still={still ? "" : undefined}>
      <div
        className="moon-crop-window"
        role="slider"
        tabIndex={0}
        aria-label={`${shape.label}, place by hand`}
        aria-valuenow={Math.round((crop.x + crop.w / 2) * 100)}
        aria-valuetext={`${Math.round((crop.x + crop.w / 2) * 100)}% across, ${Math.round((crop.y + crop.h / 2) * 100)}% down${lost ? `, cuts off ${Math.round(crop.lost * 100)}%` : ""}`}
        data-round={shape.round ? "" : undefined}
        data-pulling={pulling ? "" : undefined}
        onPointerEnter={(e) => e.pointerType !== "touch" && onOver(shape.id)}
        onPointerLeave={() => !held.current && onOver(null)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && onOver(shape.id)}
        onBlur={() => onOver(null)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = { x: e.clientX, y: e.clientY, start: nudge };
          onOver(shape.id);
        }}
        onPointerMove={(e) => {
          const h = held.current;
          if (!h) return;
          const b = e.currentTarget.getBoundingClientRect();
          setPulling(true);
          onNudge([-(e.clientX - h.x) / b.width, -(e.clientY - h.y) / b.height], h.start);
        }}
        onPointerUp={(e) => ((held.current = null), setPulling(false), e.pointerType === "touch" && onOver(null))}
        onPointerCancel={() => ((held.current = null), setPulling(false), onOver(null))}
        onKeyDown={(e) => {
          const step = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key] as Point | undefined;
          if (!step) return;
          e.preventDefault();
          onNudge(step, nudge);
        }}
      >
        <img src={src} alt="" draggable={false} style={{ aspectRatio: ratio, transform: `translate(${(-crop.x * s * 100).toFixed(3)}%, ${(-crop.y * s * 100).toFixed(3)}%) scale(${s.toFixed(4)})` }} />
        {lost && <b aria-hidden>−{Math.max(1, Math.round(crop.lost * 100))}%</b>}
      </div>
      <span className="moon-crop-label">
        {shape.label}
        {moved ? (
          <button type="button" className="moon-target" aria-label={`Put ${shape.label} back`} onClick={() => onNudge(null, nudge)}>
            <RotateCcw aria-hidden />
          </button>
        ) : (
          !lost && <Check aria-hidden />
        )}
      </span>
    </li>
  );
}
