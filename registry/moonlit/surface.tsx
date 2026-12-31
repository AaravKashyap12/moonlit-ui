"use client";

import { animate, useInView } from "motion/react";
import type { Format } from "@number-flow/react";
import { Box, ChartArea } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, compact, LANE, PlotReading, PlotTable, roundScale, thin, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./surface.css";

/*
 * Surface you can cut.
 *
 * A landscape shows at a glance where the busy parts are, and is hopeless for reading a
 * number. So this one is solid, and can be cut. Slide the cut and everything in front of
 * it is taken away, leaving a clean face with its own outline. Then look at it straight
 * on: the block turns, the face fills the frame, and it is an ordinary area chart with a
 * scale down the side. It was the same shape all along.
 *
 * Drag to turn it. It is drawn in SVG from the far side to the near one, so it takes its
 * colours from the theme and needs no 3D library.
 */

export type SurfaceProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** One name for each line of values, from the back to the front, such as the days of a week. */
  rows: string[];
  /** One name for each value along a line, such as the hours of a day. */
  columns: string[];
  /** values[row][column]. Zero or more. */
  values: number[][];
  /** What is measured. Names the chart for assistive technology. */
  label: string;
  format?: Format;
  locale?: string;
  formatTick?: (value: number) => string;
  height?: number;
  /** Which row the cut is at. Controlled. */
  cut?: number;
  defaultCut?: number;
  onCutChange?: (row: number) => void;
  /** Looking straight at the cut. */
  facing?: boolean;
  defaultFacing?: boolean;
  onFacingChange?: (facing: boolean) => void;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 0 };
const GUTTER = 40;
const DEEP = 0.78;
const TURN = { type: "spring", stiffness: 90, damping: 20 } as const;
const CUT = { type: "spring", stiffness: 190, damping: 27 } as const;
const START = { yaw: -0.6, pitch: 0.46 };
/** How thick the ground is, so that it is a block and not a sheet. */
const THICK = 0.17;
/** How high the hills stand, beside a block two wide. */
const TALL = 0.86;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A smooth curve through four neighbours, so a few rows still make a landscape. Never below zero. */
function between(a: number, b: number, c: number, d: number, t: number) {
  return Math.max(0, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3));
}

type View = { yaw: number; pitch: number; tall: number; scale: number; cx: number; base: number };
/** From the block's own space (x across, y up, z towards you, each about -1 to 1) to the page. */
function place(v: View, x: number, y: number, z: number): [number, number] {
  const across = x * Math.cos(v.yaw) + z * Math.sin(v.yaw);
  const near = z * Math.cos(v.yaw) - x * Math.sin(v.yaw);
  return [v.cx + across * v.scale, v.base - y * v.tall * v.scale * Math.cos(v.pitch) + near * v.scale * Math.sin(v.pitch)];
}
const pt = ([x, y]: [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The block behind the cut. Kept apart, so reading along the face never draws it again. */
const Land = memo(function Land({ view, depth, heights, at }: { view: View; depth: number[]; heights: number[][]; at: number }) {
  const n = heights[0]?.length ?? 0;
  const xOf = (c: number) => (n < 2 ? 0 : (c / (n - 1)) * 2 - 1);
  // within one strip, the far end first
  const order = Array.from({ length: n - 1 }, (_, c) => (view.yaw > 0 ? n - 2 - c : c));
  const quads: React.ReactNode[] = [];
  for (let r = 0; r + 1 < depth.length && depth[r]! < at - 1e-6; r++) {
    const z0 = depth[r]!;
    const z1 = Math.min(at, depth[r + 1]!);
    const share = (z1 - z0) / (depth[r + 1]! - z0);
    for (const c of order) {
      const a = heights[r]![c]!;
      const b = heights[r]![c + 1]!;
      const d = mix(a, heights[r + 1]![c]!, share);
      const e = mix(b, heights[r + 1]![c + 1]!, share);
      const high = (a + b + d + e) / 4;
      // the light comes from the back left: slopes that turn away from it are a little darker
      const away = clamp((a - b + (a - d) * -0.6) * 60, 0, 15);
      quads.push(
        <polygon
          key={`${r}.${c}`}
          points={`${pt(place(view, xOf(c), a, z0))} ${pt(place(view, xOf(c + 1), b, z0))} ${pt(place(view, xOf(c + 1), e, z1))} ${pt(place(view, xOf(c), d, z1))}`}
          style={{ "--high": `${Math.round(12 + high ** 0.72 * 84)}%`, "--away": `${Math.round(away)}%` } as React.CSSProperties}
        />,
      );
    }
  }
  return <g className="moon-surface-land">{quads}</g>;
});

/**
 * Values over two things at once, such as days and hours, as a block that can be turned and cut.
 */
export function Surface({
  rows,
  columns,
  values,
  label,
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  formatTick = compact,
  height: tallest = 280,
  cut: cutProp,
  defaultCut,
  onCutChange,
  facing: facingProp,
  defaultFacing = false,
  onFacingChange,
  className,
  ...props
}: SurfaceProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.35 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const height = w ? Math.min(tallest, Math.max(190, Math.round(w * 0.8))) : tallest; // narrow, a tall frame would only hold air
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const many = rows.length;
  const n = columns.length;
  const last = Math.max(0, many - 1);
  const top = Math.max(1e-9, ...values.flat());
  const scale = useMemo(() => roundScale(0, top, { rows: 4 }), [top]);

  /* ---- the land: more lines than were given, on a curve between them ---- */
  const fine = many < 2 ? 1 : clamp(Math.floor(20 / (many - 1)), 1, 4);
  const { depth, heights } = useMemo(() => {
    const row = (r: number) => values[clamp(r, 0, last)] ?? [];
    const depth: number[] = [];
    const heights: number[][] = [];
    for (let r = 0; r <= last; r++)
      for (let k = 0; k < (r === last ? 1 : fine); k++) {
        const t = k / fine;
        depth.push(last ? ((r + t) / last) * 2 * DEEP - DEEP : 0);
        heights.push(columns.map((_, c) => between(row(r - 1)[c] ?? 0, row(r)[c] ?? 0, row(r + 1)[c] ?? 0, row(r + 2)[c] ?? 0, t) / scale.max));
      }
    return { depth, heights };
  }, [values, columns, last, fine, scale.max]);

  /* ---- the cut ---- */
  const [ownCut, setOwnCut] = useState(defaultCut ?? last);
  const cut = clamp(cutProp ?? ownCut, 0, last);
  const [sliding, setSliding] = useState<number | null>(null);
  const [cutNow = last] = useGlide([sliding ?? cut], { still: still || sliding !== null, spring: CUT });
  const moveCut = (to: number) => {
    const next = clamp(Math.round(to), 0, last);
    if (cutProp === undefined) setOwnCut(next);
    if (next !== cut) onCutChange?.(next);
  };
  const zCut = last ? (cutNow / last) * 2 * DEEP - DEEP : 0;

  /* ---- the way it is turned ---- */
  const [ownFacing, setOwnFacing] = useState(defaultFacing);
  const facing = facingProp ?? ownFacing;
  const [turned, setTurned] = useState(START);
  const [toFace = 0] = useGlide([facing ? 1 : 0], { still, spring: TURN });
  const face = (next: boolean) => {
    if (facingProp === undefined) setOwnFacing(next);
    if (next !== facing) onFacingChange?.(next);
  };
  const [grown, setGrown] = useState(0);
  useEffect(() => {
    if (!seen || still || grown >= 1) return;
    const c = animate(grown, 1, { duration: 1, ease: [0.2, 0.8, 0.12, 1], onUpdate: setGrown });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);
  const up = still ? 1 : grown;

  const f = clamp(toFace, 0, 1.05);
  const plot = Math.max(1, w - GUTTER);
  const view = useMemo<View>(() => {
    const yaw = turned.yaw * (1 - f);
    const pitch = Math.max(0, turned.pitch * (1 - f));
    const t = clamp(f, 0, 1);
    // measured where it stands: the whole block, cut or not, always fills the frame and never leaves it
    const n = heights[0]?.length ?? 0;
    const measure = (tall: number) => {
      const plain: View = { yaw, pitch, tall, scale: 1, cx: 0, base: 0 };
      const out = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      const see = (x: number, y: number, z: number) => {
        const [px, py] = place(plain, x, y, z);
        out.x0 = Math.min(out.x0, px);
        out.x1 = Math.max(out.x1, px);
        out.y0 = Math.min(out.y0, py);
        out.y1 = Math.max(out.y1, py);
      };
      heights.forEach((row, r) => row.forEach((v, c) => see(n < 2 ? 0 : (c / (n - 1)) * 2 - 1, v, depth[r]!)));
      for (const x of [-1, 1]) for (const z of [-DEEP, DEEP]) see(x, (-THICK * TALL) / tall, z);
      return out;
    };
    // where the width is what limits it, the hills are drawn higher until the frame is full
    const wide = (w - 20) / (measure(TALL).x1 - measure(TALL).x0);
    let tallNow = TALL;
    for (let step = 0; step < 10 && tallNow < 1.9; step++) {
      const m = measure(tallNow + 0.1);
      if ((m.y1 - m.y0) * wide > height - 4) break;
      tallNow += 0.1;
    }
    const { x0, x1, y0, y1 } = measure(tallNow);
    const fit = Math.min(wide, (height - 4) / (y1 - y0));
    const flatTall = ((height - 10) * 2) / plot;
    return {
      yaw,
      pitch,
      tall: mix(tallNow, flatTall, t) * up,
      scale: mix(fit, plot / 2, t),
      cx: mix(w / 2 - ((x0 + x1) / 2) * fit, plot / 2, t),
      base: mix(height / 2 - ((y0 + y1) / 2) * fit, height - 1, t),
    };
  }, [turned, f, plot, w, height, up, heights, depth]);

  /** The outline at the cut: the values themselves when it stands on a row. */
  const profile = useMemo(() => {
    const r = clamp(Math.floor(cutNow * fine), 0, heights.length - 1);
    const next = Math.min(r + 1, heights.length - 1);
    const t = cutNow * fine - r;
    return columns.map((_, c) => mix(heights[r]?.[c] ?? 0, heights[next]?.[c] ?? 0, t));
  }, [heights, columns, cutNow, fine]);
  const xOf = (c: number) => (n < 2 ? 0 : (c / (n - 1)) * 2 - 1);
  const edge = profile.map((v, c) => place(view, xOf(c), v, zCut));
  const foot = [place(view, 1, 0, zCut), place(view, -1, 0, zCut)];
  const floor = -THICK * (1 - clamp(f, 0, 1)) * (TALL / Math.max(0.05, view.tall));
  const near = view.yaw > 0 ? -1 : 1; // the end of the block that faces you
  const side = useMemo(() => {
    const c = near > 0 ? n - 1 : 0;
    const points: [number, number][] = [];
    for (let r = 0; r < depth.length && depth[r]! < zCut; r++) points.push(place(view, near, heights[r]![c] ?? 0, depth[r]!));
    points.push(place(view, near, profile[c] ?? 0, zCut), place(view, near, floor, zCut), place(view, near, floor, -DEEP));
    return points.map(pt).join(" ");
  }, [view, depth, heights, profile, zCut, near, n, floor]);

  /* ---- reading along the face ---- */
  const [at, setAt] = useState<number | null>(null);
  const byKeys = useRef(false);
  const day = clamp(Math.round(sliding ?? cut), 0, last);
  const line = values[day] ?? [];
  const highest = line.indexOf(Math.max(...line));
  const shown = at ?? Math.max(0, highest);
  const spot = edge[shown] ?? [0, 0];
  const grab = useRef<{ x: number; y: number; from: typeof START; moved: boolean } | null>(null);
  const read = (clientX: number) => {
    const px = clientX - (stage.current?.getBoundingClientRect().left ?? 0);
    let best = 0;
    edge.forEach((p, c) => {
      if (Math.abs(p[0] - px) < Math.abs(edge[best]![0] - px)) best = c;
    });
    byKeys.current = false;
    setAt(best);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: shown + 1, ArrowLeft: shown - 1, Home: 0, End: n - 1, PageUp: shown + Math.ceil(n / 6), PageDown: shown - Math.ceil(n / 6) }[e.key];
    const other = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (to !== undefined) {
      byKeys.current = true;
      setAt(clamp(at === null ? shown : to, 0, n - 1));
    } else if (other) moveCut(cut + other);
    else if (e.key === "Enter" || e.key === " ") face(!facing);
    else if (e.key === "Escape" && at !== null) setAt(null);
    else return;
    e.preventDefault();
  };

  const bar = useRef<HTMLDivElement>(null);
  const slide = (clientX: number) => {
    const box = bar.current!.getBoundingClientRect();
    return clamp(((clientX - box.left) / box.width) * many - 0.5, 0, last);
  };
  const labels = thin(columns.map((_, c) => c).filter((c) => c % Math.max(1, Math.round(n / 6)) === 0), plot, 56);
  const table = useMemo(() => values.map((r, i) => [rows[i] ?? "", ...r.map((v) => written.format(v))]), [values, rows, written]);
  const facingNow = clamp(f, 0, 1);

  return (
    <figure ref={figure} data-slot="moon-surface" className={cn("moon-plot moon-surface m-0 min-w-0", className)} aria-label={label} {...props}>
      <div
        ref={stage}
        dir="ltr"
        className="moon-plot-stage moon-surface-stage"
        style={{ paddingTop: LANE }}
        role="slider"
        tabIndex={0}
        aria-label={`${label}. Left and right read along the cut, up and down move it, Enter ${facing ? "steps back" : "looks straight at it"}.`}
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={shown + 1}
        aria-valuetext={`${rows[day]}, ${columns[shown]}: ${written.format(line[shown] ?? 0)}`}
        onKeyDown={onKeyDown}
        onBlur={() => setAt(null)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          grab.current = { x: e.clientX, y: e.clientY, from: turned, moved: false };
          if (facing) read(e.clientX);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const g = grab.current;
          if (g && !facing) {
            if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
            g.moved = true;
            setAt(null);
            setTurned({ yaw: clamp(g.from.yaw + (e.clientX - g.x) / 190, -1.15, 1.15), pitch: clamp(g.from.pitch + (e.pointerType === "mouse" ? (e.clientY - g.y) / 220 : 0), 0.16, 1.2) });
          } else if (e.pointerType === "mouse" || g) read(e.clientX);
        }}
        onPointerUp={(e) => {
          grab.current = null;
          if (e.pointerType !== "mouse") setAt(null);
        }}
        onPointerCancel={() => (grab.current = null)}
        onPointerLeave={() => !grab.current && setAt(null)}
        data-facing={facing || undefined}
      >
        <div className="relative" style={{ height }}>
          {w > 0 && (
            <>
              <svg className="absolute inset-0 block overflow-visible" width={w} height={height} aria-hidden focusable="false">
                {/* the ground, and where each row was before the cut took it away */}
                <g style={{ opacity: 1 - facingNow }}>
                  <polygon className="moon-surface-ground" points={[place(view, -1, floor, -DEEP), place(view, 1, floor, -DEEP), place(view, 1, floor, DEEP), place(view, -1, floor, DEEP)].map(pt).join(" ")} />
                </g>
                <g style={{ opacity: facingNow }}>
                  {scale.ticks.map((v) => {
                    const y = place(view, 0, v / scale.max, zCut)[1];
                    return <line key={v} className={v ? "moon-plot-grid" : "moon-plot-base"} x1={0} x2={plot} y1={Math.round(y) + 0.5} y2={Math.round(y) + 0.5} />;
                  })}
                </g>
                {facingNow < 0.995 && (
                  <g style={{ opacity: 1 - facingNow }}>
                    <Land view={view} depth={depth} heights={heights} at={zCut} />
                    {Math.abs(view.yaw) > 0.01 && <polygon className="moon-surface-side" points={side} />}
                    <polygon className="moon-surface-earth" points={[...foot, place(view, -1, floor, zCut), place(view, 1, floor, zCut)].map(pt).join(" ")} />
                  </g>
                )}
                <polygon className="moon-surface-face" style={{ "--clear": `${Math.round(facingNow * 100)}%` } as React.CSSProperties} points={[...edge, ...foot].map(pt).join(" ")} />
                <g style={{ opacity: 1 - facingNow }}>
                  {rows.map((r, i) => {
                    if (i <= cutNow + 0.05) return null;
                    const z = (i / last) * 2 * DEEP - DEEP;
                    return <polyline key={r} className="moon-surface-gone" points={columns.map((_, c) => pt(place(view, xOf(c), (values[i]?.[c] ?? 0) / scale.max, z))).join(" ")} />;
                  })}
                </g>
                <polyline className="moon-surface-edge" points={edge.map(pt).join(" ")} />
                <line className="moon-surface-rule" data-shown={at !== null || undefined} x1={spot[0]} x2={spot[0]} y1={-6} y2={place(view, xOf(shown), 0, zCut)[1]} />
                {/* at rest it marks the highest, which is what the words over it tell */}
                <circle className="moon-surface-dot" data-shown={at !== null || up > 0.98 || undefined} cx={spot[0]} cy={spot[1]} r={3.5} />
              </svg>
              {scale.ticks.map((v) => (
                <span key={v} aria-hidden className="moon-plot-tick" style={{ left: plot + 10, opacity: facingNow, transform: `translateY(${Math.round(place(view, 0, v / scale.max, zCut)[1])}px)` }}>
                  <span>{formatTick(v)}</span>
                </span>
              ))}
              {labels.map((c) => {
                const [x, y] = place(view, xOf(c), floor, zCut);
                return (
                  <span key={c} aria-hidden className="moon-plot-axis" style={{ top: 7, transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(${c === 0 && facingNow > 0.5 ? "0%" : "-50%"})` }}>
                    {columns[c]}
                  </span>
                );
              })}
            </>
          )}
        </div>
        <div className="h-6" />
        {w > 0 && (
          <PlotReading x={spot[0]} width={w} reading={at !== null} instant={still || byKeys.current || f > 0.01 !== f > 0.99 || sliding !== null}>
            <span>
              {rows[day]} {columns[shown]}
            </span>
            <strong>{written.format(line[shown] ?? 0)}</strong>
            {at === null && <span>at its highest</span>}
          </PlotReading>
        )}
      </div>
      <div className="moon-surface-tools">
        <div
          ref={bar}
          dir="ltr"
          className="moon-surface-cut"
          role="slider"
          tabIndex={0}
          aria-label="Cut at"
          aria-valuemin={1}
          aria-valuemax={many}
          aria-valuenow={cut + 1}
          aria-valuetext={rows[cut]}
          data-sliding={sliding !== null || undefined}
          onKeyDown={(e) => {
            const to = { ArrowRight: cut + 1, ArrowUp: cut + 1, ArrowLeft: cut - 1, ArrowDown: cut - 1, Home: 0, End: last }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            moveCut(to);
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = { x: e.clientX, y: 0, from: turned, moved: false };
          }}
          onPointerMove={(e) => {
            const g = grab.current;
            if (!g) return;
            if (Math.abs(e.clientX - g.x) > 3) g.moved = true;
            if (g.moved) setSliding(slide(e.clientX));
          }}
          onPointerUp={(e) => {
            if (grab.current) moveCut(slide(e.clientX));
            grab.current = null;
            setSliding(null);
          }}
          onPointerCancel={() => {
            grab.current = null;
            setSliding(null);
          }}
        >
          <i aria-hidden style={{ width: `${100 / many}%`, transform: `translateX(${cutNow * 100}%)` }} />
          {rows.map((r, i) => (
            <span key={r} aria-hidden data-on={i === day || undefined}>
              {r}
            </span>
          ))}
        </div>
        <button type="button" className="moon-surface-face-button moon-target" aria-pressed={facing} onClick={() => face(!facing)}>
          {facing ? <Box aria-hidden /> : <ChartArea aria-hidden />}
          {facing ? "Step back" : "Look straight at it"}
        </button>
      </div>
      <PlotTable caption={label} head={["Row", ...columns]} rows={table} />
    </figure>
  );
}
