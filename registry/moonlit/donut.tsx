"use client";

import { animate, useInView } from "motion/react";
import { AlignLeft, CircleDashed } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Format } from "@number-flow/react";
import { cn } from "@/lib/utils";
import { clamp, PlotTable, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./donut.css";

/*
 * Donut that unrolls.
 *
 * A ring shows that these are the parts of one whole. It is poor at saying which part is
 * bigger, because nobody can compare two curves. So the ring opens: it uncurls into a
 * strip, and each piece drops into the row beside its own name, where they all start from
 * the same edge and can be compared by length. Press again and it rolls back up.
 *
 * It is one shape all the way. A piece keeps its length along the curve in proportion at
 * every moment, so nothing is swapped for another picture, and the whole thing can be
 * pulled open by hand and left anywhere on the way. The names never move.
 */

export type DonutDatum = {
  key: string;
  label: string;
  value: number;
  /** Left out, pieces go from the brand colour towards paper in the order given. */
  color?: string;
};

export type DonutProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** Largest first reads best. */
  data: DonutDatum[];
  /** What the whole is. Names the chart for assistive technology. */
  label: string;
  /** What is written in the middle, under the total. */
  totalLabel?: string;
  /** Number format for the values. */
  format?: Format;
  locale?: string;
  /** The pieces are lined up in rows. Controlled. */
  flat?: boolean;
  defaultFlat?: boolean;
  onFlatChange?: (flat: boolean) => void;
  /** How thick the ring is, in pixels. */
  thickness?: number;
  /** Controlled reading, as an index; null for none. */
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Hide the button that opens and closes it; the ring can still be pressed. */
  hideButton?: boolean;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const BAR = 16;
/** The whole journey, ring to rows, in seconds. */
const OPEN = 1.15;
/** Parts taking new sizes. */
const RESHAPE = { duration: 0.64, ease: [0.2, 0.8, 0.12, 1] } as const;
const DRAW = { duration: 1, ease: [0.5, 0, 0.12, 1] } as const;
/** Soft at both ends: something with weight being unrolled. */
const roll = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const settle = (t: number) => 1 - (1 - t) ** 3.4;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** From the brand colour towards paper, and never so pale that it's lost. */
const ink = (i: number, n: number) => {
  const share = n < 2 ? 100 : 100 - (Math.min(i, 6) / Math.max(3, Math.min(n - 1, 6))) * 76;
  return `color-mix(in oklab, var(--plot-live) ${share.toFixed(0)}%, var(--plot-surface))`;
};

type Curl = { x: number; y: number; bend: number };
/** A point along a strip that starts level and curls clockwise by `bend` for every pixel. */
function along({ x, y, bend }: Curl, s: number, off: number) {
  const a = bend * s;
  const flat = Math.abs(bend) < 1e-5;
  const px = flat ? s : Math.sin(a) / bend;
  const py = flat ? 0 : (1 - Math.cos(a)) / bend;
  return [x + px + Math.sin(a) * off, y + py - Math.cos(a) * off] as const;
}
/** One piece of the strip, from s0 to s1, drawn as an outline that its stroke then rounds. */
function piece(curl: Curl, s0: number, s1: number, thick: number, round: number) {
  const half = Math.max(0.1, thick / 2 - round);
  const steps = Math.abs(curl.bend) < 1e-5 ? 1 : Math.max(2, Math.ceil((s1 - s0) / 3));
  const out: string[] = [];
  const back: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = mix(s0, s1, i / steps);
    out.push(along(curl, s, half).map((v) => v.toFixed(2)).join(" "));
    back.push(along(curl, s, -half).map((v) => v.toFixed(2)).join(" "));
  }
  return `M${out.join("L")}L${back.reverse().join("L")}Z`;
}

/**
 * The parts of a whole, as a ring or lined up in rows. Press the ring, or pull it, to open it.
 */
export function Donut({
  data,
  label,
  totalLabel = "Total",
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  flat: flatProp,
  defaultFlat = false,
  onFlatChange,
  thickness = 26,
  active: activeProp,
  onActiveChange,
  hideButton,
  className,
  ...props
}: DonutProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.4 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const n = data.length;
  // few parts get taller rows, so the ring always has room
  const ROW = Math.round(clamp(168 / Math.max(1, n), 38, 56));
  const h = Math.max(n, 2) * ROW;
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0);
  const empty = total <= 0;
  // a part keeps its key, so when the period changes it grows or shrinks where it is, and a new one opens out of its seam
  const gliding = useGlideMap(
    useMemo(() => new Map(data.map((d) => [d.key, [empty ? 0 : Math.max(0, d.value) / total]])), [data, empty, total]),
    { still, spring: RESHAPE, born: () => [0] },
  );
  const shares = data.map((d) => gliding.get(d.key)?.[0] ?? 0);

  /* ---- open and shut ---- */
  const [own, setOwn] = useState(defaultFlat);
  const flat = flatProp ?? own;
  const [t, setT] = useState(flat ? 1 : 0);
  const at = useRef(t);
  const run = useRef<{ stop: () => void } | null>(null);
  const pull = useRef<{ x: number; from: number; moved: boolean; last: number; way: number } | null>(null);
  const put = (v: number) => {
    at.current = v;
    setT(v);
  };
  const go = (to: 0 | 1) => {
    run.current?.stop();
    if (still) return put(to);
    run.current = animate(at.current, to, { duration: Math.max(0.35, OPEN * Math.abs(to - at.current)), ease: "linear", onUpdate: put });
  };
  const goRef = useRef(go);
  goRef.current = go;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!pull.current) goRef.current(flat ? 1 : 0);
  }, [flat]);
  useEffect(() => () => run.current?.stop(), []);
  const turn = (next: boolean) => {
    if (flatProp === undefined) setOwn(next);
    if (next !== flat) onFlatChange?.(next);
  };

  /* ---- drawn once ---- */
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    if (!seen || still || drawn >= 1) return;
    const c = animate(drawn, 1, { ...DRAW, onUpdate: setDrawn });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);
  const grown = still ? 1 : drawn;

  /* ---- reading ---- */
  const [ownActive, setOwnActive] = useState<number | null>(null);
  const raw = activeProp !== undefined ? activeProp : ownActive;
  const active = raw === null || empty || raw < 0 || raw >= n ? null : raw;
  const read = (i: number | null) => {
    if (activeProp === undefined) setOwnActive(i);
    if (i !== raw) onActiveChange?.(i);
  };
  const [pinned, setPinned] = useState<string | null>(null);
  const pinnedAt = pinned === null ? -1 : data.findIndex((d) => d.key === pinned);
  /** The part that is lit: the one pointed at, or else the one that was picked. */
  const lit = active ?? (pinnedAt < 0 ? null : pinnedAt);
  const shown = lit === null ? undefined : data[lit];
  const say = (d: DonutDatum) => `${d.label}: ${written.format(d.value)}, ${percent.format(empty ? 0 : d.value / total)}`;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const now = active ?? -1;
    const to = { ArrowRight: now + 1, ArrowDown: now + 1, ArrowLeft: now - 1, ArrowUp: now - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined && !empty) {
      e.preventDefault();
      read(clamp(to, 0, n - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      turn(!flat);
    } else if (e.key === "Escape" && lit !== null) {
      e.preventDefault();
      read(null);
      setPinned(null);
    }
  };

  /* ---- the shape at this moment ---- */
  const size = Math.min(w, h, 220);
  const thick = Math.min(thickness, size * 0.17);
  const radius = Math.max(1, size / 2 - thick / 2 - 3);
  const hole = Math.max(0, (radius - thick / 2) * 2 - 12);
  // the figure is as large as its own length lets it be: it never runs into the ring
  const long = written.format(total).length;
  const uncurl = roll(clamp(t / 0.62, 0, 1));
  // it shortens sooner than it straightens, and never hangs lower than the rows, so it opens inside its own space
  const sooner = 1 - (1 - uncurl) ** 2;
  const turned = 2 * Math.PI * (1 - uncurl);
  const drop = turned >= Math.PI ? 2 : 1 - Math.cos(turned);
  const hangs = mix(h / 2 - radius, ROW / 2, uncurl);
  const reach = mix(h / 2 + radius, h - ROW / 2, uncurl) - hangs;
  const length = Math.min(mix(2 * Math.PI * radius, w, sooner), drop > 0.01 ? (reach * turned) / drop : Infinity);
  const curl: Curl = { x: mix(w / 2, 0, sooner), y: hangs, bend: turned / length };
  // in rows the longest fills the width, and the rest keep the same scale
  const stretch = mix(1, 1 / Math.max(0.01, ...shares), settle(clamp((t - 0.72) / 0.28, 0, 1)));
  let s = 0;
  const pieces = shares.map((share, i) => {
    const s0 = s * length;
    s += share;
    const s1 = s * length;
    // each drops to its own row once the strip is nearly straight, one a little behind the last, then slides home
    const deal = settle(clamp((t - 0.5 - i * 0.02) / 0.32, 0, 1));
    const slide = roll(clamp((t - 0.6 - i * 0.02) / 0.28, 0, 1));
    const end = s0 + (Math.min(s1, grown * length) - s0) * stretch;
    const size = mix(thick, BAR, deal);
    const round = clamp((s1 - s0 - 2) / 2, 0.2, mix(4, 4, deal));
    if (end - s0 < 0.6) return null;
    return {
      d: piece(curl, s0 + 1 + round, Math.max(s0 + 1 + round + 0.1, end - 1 - round), size, round),
      round,
      move: `translate(${(-s0 * slide).toFixed(2)} ${(i * ROW * deal).toFixed(2)})`,
    };
  });

  const table = useMemo(() => data.map((d) => [d.label, written.format(d.value), percent.format(empty ? 0 : d.value / total)]), [data, written, percent, empty, total]);

  return (
    <figure ref={figure} data-slot="moon-donut" className={cn("moon-plot moon-donut m-0 min-w-0", className)} aria-label={label} {...props}>
      <div className="moon-donut-body" style={{ "--row": `${ROW}px` } as React.CSSProperties}>
        <ul className="moon-donut-list" onPointerLeave={() => read(null)}>
          {data.map((d, i) => (
            <li key={d.key} data-dim={(lit !== null && lit !== i) || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && read(i)}>
              <button type="button" aria-pressed={pinned === d.key} disabled={empty} onClick={() => setPinned((p) => (p === d.key ? null : d.key))}>
                <i aria-hidden style={{ background: d.color ?? ink(i, n) }} />
                <span className="moon-donut-name">{d.label}</span>
                <span className="moon-donut-value">{written.format(d.value)}</span>
                <span className="moon-donut-share">{percent.format(empty ? 0 : d.value / total)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div
          ref={stage}
          data-slot="moon-donut-stage"
          className="moon-plot-stage moon-donut-stage"
          style={{ height: h }}
          role="slider"
          tabIndex={empty ? -1 : 0}
          aria-label={`${label}. Arrow keys read each part, Enter ${flat ? "rolls it up" : "lines them up"}.`}
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={lit === null ? 0 : lit + 1}
          aria-valuetext={shown ? say(shown) : `${totalLabel} ${written.format(total)}, in ${n} parts`}
          onKeyDown={onKeyDown}
          onBlur={() => read(null)}
          onPointerDown={(e) => {
            if (e.button !== 0 || empty) return;
            run.current?.stop();
            pull.current = { x: e.clientX, from: at.current, moved: false, last: e.clientX, way: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const p = pull.current;
            if (p) {
              const far = e.clientX - p.x;
              if (!p.moved && Math.abs(far) < 5) return;
              p.moved = true;
              if (e.clientX !== p.last) p.way = Math.sign(e.clientX - p.last);
              p.last = e.clientX;
              put(clamp(p.from + far / (w * 0.9), 0, 1));
              return;
            }
            if (e.pointerType !== "mouse") return;
            const box = e.currentTarget.getBoundingClientRect();
            const hit = (e.target as Element).getAttribute("data-piece");
            const row = Math.floor((e.clientY - box.top) / ROW);
            read(hit ? Number(hit) : t > 0.98 && row >= 0 && row < n ? row : null);
          }}
          onPointerUp={() => {
            const p = pull.current;
            pull.current = null;
            if (!p) return;
            const next = p.moved ? (p.way ? p.way > 0 : at.current > 0.5) : !flat;
            go(next ? 1 : 0);
            turn(next);
          }}
          onPointerCancel={() => {
            pull.current = null;
            go(flat ? 1 : 0);
          }}
          onPointerLeave={() => !pull.current && read(null)}
        >
          <svg className="absolute inset-0 block overflow-visible" width="100%" height={h} aria-hidden focusable="false">
            {w > 0 && data.slice(1).map((d, i) => <line key={d.key} className="moon-plot-grid" x1={0} x2={w} y1={(i + 1) * ROW - 0.5} y2={(i + 1) * ROW - 0.5} style={{ opacity: clamp((t - 0.7) / 0.3, 0, 1) }} />)}
            {w > 0 && empty && <circle className="moon-donut-nothing" cx={w / 2} cy={h / 2} r={radius} strokeWidth={thick} />}
            {w > 0 &&
              pieces.map((p, i) => {
                const d = data[i];
                if (!p || !d) return null;
                const colour = d.color ?? ink(i, n);
                return (
                  <path
                    key={d.key}
                    data-piece={i}
                    className="moon-donut-piece"
                    data-active={lit === i || undefined}
                    data-dim={(lit !== null && lit !== i) || undefined}
                    d={p.d}
                    transform={p.move}
                    style={{ fill: colour, stroke: colour, "--round": `${(p.round * 2).toFixed(2)}px` } as React.CSSProperties}
                  />
                );
              })}
          </svg>
          <div aria-hidden className="moon-donut-middle" style={{ opacity: clamp(1 - t / 0.22, 0, 1), maxWidth: hole, fontSize: clamp(Math.min(hole / 5.2, (hole - 4) / (long * 0.6)), 11.5, 20) }}>
            {hole > 96 && <span>{shown ? shown.label : totalLabel}</span>}
            <strong>{written.format(shown ? shown.value : total)}</strong>
            {shown && hole > 60 && <span>{percent.format(shown.value / total)}</span>}
          </div>
        </div>
      </div>
      {!hideButton && !empty && (
        <button type="button" className="moon-donut-turn moon-target" aria-pressed={flat} onClick={() => turn(!flat)}>
          {flat ? <CircleDashed aria-hidden /> : <AlignLeft aria-hidden />}
          {flat ? "Roll it up" : "Line them up"}
        </button>
      )}
      <PlotTable caption={label} head={["Part", "Amount", "Share"]} rows={table} />
    </figure>
  );
}
