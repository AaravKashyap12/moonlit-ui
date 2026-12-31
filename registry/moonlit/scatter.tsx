"use client";

import { animate, useInView } from "motion/react";
import type { Format } from "@number-flow/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, compact, LANE, PAD, PlotAxis, PlotGrid, PlotReading, PlotTable, PlotTicks, roundScale, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./scatter.css";

/*
 * Scatter that helps you choose.
 *
 * When each dot is something you could have, most of them are never worth having: another one
 * is better both ways. Those go pale. What is left is a real choice, and the choice depends on
 * you. So there is a ruler. It is laid against the dots from the good corner, and the first one
 * it touches is the best there is. Tilt it, to say how much one thing is worth to you beside
 * the other, and it rolls round to the next.
 *
 * It says so in words, in your own units, and the strip under it shows how long each one stays
 * the best, so a choice that hangs on a hair looks like one.
 */

export type ScatterPoint = { id: string; label: string; x: number; y: number };
export type ScatterAxis = {
  label: string;
  /** Which way is better. */
  better: "less" | "more";
  format?: Format;
  /** One step the better way, in words, such as "one more hour". Used to say what it is worth. */
  one?: string;
  formatTick?: (value: number) => string;
};

export type ScatterProps = Omit<React.ComponentProps<"figure">, "children"> & {
  points: ScatterPoint[];
  /** What it costs, along the bottom. */
  x: ScatterAxis;
  /** What you get for it, up the side. */
  y: ScatterAxis;
  /** Names the chart for assistive technology. */
  label: string;
  height?: number;
  locale?: string;
  /** What matters: 0 is only what is along the bottom, 1 is only what is up the side. Controlled. */
  weight?: number;
  defaultWeight?: number;
  onWeightChange?: (weight: number, best: ScatterPoint | undefined) => void;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const TILT = { type: "spring", stiffness: 170, damping: 25 } as const;
const STEPS = 480;

/**
 * Things to choose between, by two measures. Tilt the ruler, or slide the strip under it, to say what matters.
 */
export function Scatter({ points, x: ax, y: ay, label, height = 260, locale = "en-GB", weight: weightProp, defaultWeight = 0.5, onWeightChange, className, ...props }: ScatterProps) {
  const still = useStill();
  const uid = `sc${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const figure = useRef<HTMLElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.3 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const n = points.length;
  const sayX = useMemo(() => new Intl.NumberFormat(locale, (ax.format ?? DEFAULT_FORMAT) as Intl.NumberFormatOptions), [locale, ax.format]);
  const sayY = useMemo(() => new Intl.NumberFormat(locale, (ay.format ?? DEFAULT_FORMAT) as Intl.NumberFormatOptions), [locale, ay.format]);

  const scale = useMemo(() => {
    const round = (v: number[]) => {
      const [lo, hi] = [Math.min(...v), Math.max(...v)];
      const air = (hi - lo || 1) * 0.06;
      return roundScale(lo - air, hi + air, { rows: 5, zero: false });
    };
    return n ? { x: round(points.map((p) => p.x)), y: round(points.map((p) => p.y)) } : { x: roundScale(0, 1), y: roundScale(0, 1) };
  }, [points, n]);
  const ux = w / (scale.x.max - scale.x.min);
  const uy = (height - PAD - 1) / (scale.y.max - scale.y.min);
  const px = (v: number) => (v - scale.x.min) * ux;
  const py = (v: number) => PAD + (scale.y.max - v) * uy;
  const sx = ax.better === "less" ? -1 : 1;
  const sy = ay.better === "less" ? -1 : 1;

  /* ---- what is never worth it: another is as good both ways, and better one ---- */
  const beatenBy = useMemo(
    () =>
      points.map((p) => {
        const better = points.filter((q) => q !== p && (q.x - p.x) * sx >= 0 && (q.y - p.y) * sy >= 0 && (q.x !== p.x || q.y !== p.y));
        // the one that beats it by most, both ways counted alike
        const by = (q: ScatterPoint) => ((q.x - p.x) * sx) / (scale.x.max - scale.x.min) + ((q.y - p.y) * sy) / (scale.y.max - scale.y.min);
        return better.sort((a, b) => by(b) - by(a))[0];
      }),
    [points, sx, sy, scale],
  );

  /* ---- the ruler ---- */
  /** How much of y one step of x is worth, when the ruler lies at a tilt from 0 to 1. */
  const trade = (t: number) => Math.tan((clamp(1 - t, 0.02, 0.98) * Math.PI) / 2) * ((scale.y.max - scale.y.min) / (scale.x.max - scale.x.min));
  const winner = (t: number) => {
    const k = trade(t);
    let best = -1;
    let top = -Infinity;
    points.forEach((p, i) => {
      const v = p.y * sy + p.x * sx * k;
      if (v > top + 1e-9) [best, top] = [i, v];
    });
    return best;
  };
  const zones = useMemo(() => {
    const out: { i: number; from: number; to: number }[] = [];
    if (!n) return out;
    for (let s = 0; s <= STEPS; s++) {
      const i = winner(s / STEPS);
      const last = out[out.length - 1];
      if (last?.i === i) last.to = s / STEPS;
      else out.push({ i, from: last ? s / STEPS : 0, to: s / STEPS });
    }
    out.forEach((z, k) => (z.to = out[k + 1]?.from ?? 1));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, sx, sy, scale]);
  const [own, setOwn] = useState(defaultWeight);
  const weight = clamp(weightProp ?? own, 0, 1);
  const [dragging, setDragging] = useState(false);
  const [now = weight] = useGlide([weight], { still: still || dragging, spring: TILT });
  const set = (t: number) => {
    const next = clamp(Number(t.toFixed(4)), 0, 1);
    if (weightProp === undefined) setOwn(next);
    if (next !== weight) onWeightChange?.(next, points[winner(next)]);
  };
  const best = n ? winner(now) : -1;
  const top = points[best];
  const slope = Math.atan((trade(now) * sx * uy) / (sy * ux || 1));
  // which side of its edge the ruler lies on: the good side, where there is nothing
  const outside = (() => {
    const [nx, ny] = [-Math.sin(slope), Math.cos(slope)];
    return trade(now) * sx * (nx / ux) - sy * (ny / uy) > 0 ? 1 : -1;
  })();
  const [laid, setLaid] = useState(0);
  useEffect(() => {
    if (!seen || still || laid >= 1) return;
    const c = animate(laid, 1, { duration: 0.95, delay: 0.25, ease: [0.3, 0, 0.12, 1], onUpdate: setLaid });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);
  const down = still ? 1 : laid;

  /* ---- reading a dot ---- */
  const [over, setOver] = useState<number | null>(null);
  const byKeys = useRef(false);
  const byX = useMemo(() => points.map((_, i) => i).sort((a, b) => points[a]!.x - points[b]!.x || points[a]!.y - points[b]!.y), [points]);
  const nearest = (cx: number, cy: number, reach: number) => {
    const box = stage.current!.getBoundingClientRect();
    const [mx, my] = [cx - box.left, cy - box.top - LANE];
    let near: number | null = null;
    let far = reach;
    points.forEach((p, i) => {
      const d = Math.hypot(px(p.x) - mx, py(p.y) - my);
      if (d < far) [near, far] = [i, d];
    });
    return near;
  };
  const read = over ?? best;
  const point = points[read];
  const rival = over !== null ? beatenBy[over] : undefined;
  const span = zones.filter((z) => z.i === over);
  /** What one step of y is worth, in x. */
  const worth = (t: number) => {
    const v = 1 / trade(t);
    const step = 10 ** Math.floor(Math.log10(Math.max(1e-9, v)) - 1);
    return sayX.format(Math.round(v / step) * step);
  };
  const one = ay.one ?? `one ${ay.better === "more" ? "more" : "less"} of ${ay.label.toLowerCase()}`;
  const words = !n
    ? ""
    : over === null
      ? top
        ? `If ${one} is worth ${worth(weight)} to you, it’s ${points[winner(weight)]!.label}.`
        : ""
      : rival
        ? `${points[over]!.label} is never the one. ${better(points[over]!, rival)}.`
        : span.length
          ? span[0]!.from <= 0.001
            ? `${points[over]!.label} is the one if ${one} is worth less than ${worth(span[0]!.to)}.`
            : span[0]!.to >= 0.999
              ? `${points[over]!.label} is the one if ${one} is worth more than ${worth(span[0]!.from)}.`
              : `${points[over]!.label} is the one if ${one} is worth ${worth(span[0]!.from)} to ${worth(span[0]!.to)}.`
          : `${points[over]!.label} is a fair choice, but always just behind another.`;
  /** How the other one is better, as a person would say it. */
  function better(p: ScatterPoint, q: ScatterPoint) {
    const [dx, dy] = [`${sayX.format(Math.abs(q.x - p.x))} ${ax.better}`, `${sayY.format(Math.abs(q.y - p.y))} ${ay.better}`];
    if (q.x === p.x) return `${q.label} is ${dy} for the same ${ax.label.toLowerCase()}`;
    if (q.y === p.y) return `${q.label} is ${dx} for the same ${ay.label.toLowerCase()}`;
    return `${q.label} is better both ways, ${dx} and ${dy}`;
  }

  const onPlotKey = (e: React.KeyboardEvent) => {
    const at = over === null ? -1 : byX.indexOf(over);
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at < 0 ? n - 1 : at - 1, ArrowDown: at < 0 ? n - 1 : at - 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === "Escape" && over !== null) setOver(null);
    else if (to !== undefined && n) {
      byKeys.current = true;
      setOver(byX[clamp(to, 0, n - 1)]!);
    } else return;
    e.preventDefault();
  };
  /** Tilts the ruler so that its edge runs from the dot it rests on to the pointer. */
  const tiltTo = (cx: number, cy: number) => {
    if (!top) return;
    const box = stage.current!.getBoundingClientRect();
    const dx = (cx - box.left - px(top.x)) / ux;
    const dy = -(cy - box.top - LANE - py(top.y)) / uy;
    // along the edge, sy·dy + sx·k·dx = 0
    const k = -(dy * sy) / (dx * sx || 1e-6);
    if (!Number.isFinite(k) || Math.hypot(cx - box.left - px(top.x), cy - box.top - LANE - py(top.y)) < 24) return;
    const angle = Math.atan(Math.max(0, k) / ((scale.y.max - scale.y.min) / (scale.x.max - scale.x.min)));
    set(1 - (angle * 2) / Math.PI);
  };
  const bar = useRef<HTMLDivElement>(null);
  const slide = (clientX: number) => {
    const box = bar.current!.getBoundingClientRect();
    return clamp((clientX - box.left) / box.width, 0, 1);
  };
  const onBarKey = (e: React.KeyboardEvent) => {
    const here = zones.findIndex((z) => z.i === winner(weight));
    const mid = (k: number) => zones[k] && (zones[k]!.from + zones[k]!.to) / 2;
    const to = { ArrowRight: weight + 0.02, ArrowUp: weight + 0.02, ArrowLeft: weight - 0.02, ArrowDown: weight - 0.02, PageUp: mid(here + 1), PageDown: mid(here - 1), Home: 0, End: 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    set(to);
  };
  const table = useMemo(() => points.map((p, i) => [p.label, sayX.format(p.x), sayY.format(p.y), beatenBy[i] ? `no: ${beatenBy[i]!.label} is better both ways` : "yes"]), [points, sayX, sayY, beatenBy]);
  /** Where each name is written: its left edge, its baseline and how wide it is. The ruler comes from the good corner, so names keep to the other side. */
  const names = useMemo(
    () =>
      points.map((p) => {
        const wide = p.label.length * 6.6;
        const [dx, dy] = [px(p.x), py(p.y)];
        const away = sx < 0 ? 8 : -8 - wide;
        const under = sy > 0 ? 16 : -8;
        const places = [
          [dx + away, dy + under],
          [dx + away * 1.25, dy + (sy > 0 ? 7 : 2)],
          [dx + away * 0.5, dy + under * 1.45],
          [dx + away * 1.6, dy + under * 1.8],
        ].map(([x, y]) => {
          const inside = clamp(x!, 1, Math.max(1, w - wide - 1));
          // pushed back in from the edge, it goes further off, to pass under its dot
          return { x: inside, y: clamp(Math.abs(inside - x!) > 6 && sy > 0 ? Math.max(y!, dy + 19) : Math.abs(inside - x!) > 6 ? Math.min(y!, dy - 11) : y!, PAD + 10, height - 5) };
        });
        // the first with no dot under it, or with the least; never across the dot, where the ruler comes
        const hidden = (at: { x: number; y: number }) => points.reduce((sum, q, j) => sum + (px(q.x) > at.x - 5 && px(q.x) < at.x + wide + 5 && py(q.y) > at.y - 14 && py(q.y) < at.y + 6 ? (beatenBy[j] ? 1 : 3) : 0), 0);
        const free = places.reduce((best, at) => (hidden(at) < hidden(best) ? at : best));
        return { ...free, wide };
      }),
    [points, scale, w, height, sx, sy, beatenBy], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const long = w + height;
  const xTicks = scale.x.ticks.map((v) => ({ key: String(v), x: px(v), text: (ax.formatTick ?? compact)(v) }));

  return (
    <figure ref={figure} data-slot="moon-scatter" className={cn("moon-plot moon-scatter m-0 min-w-0", className)} aria-label={label} {...props}>
      <div dir="ltr" className="grid min-w-0 grid-cols-[minmax(0,1fr)_40px]">
        <div
          ref={stage}
          className="moon-plot-stage moon-scatter-stage"
          style={{ paddingTop: LANE }}
          role="slider"
          tabIndex={n ? 0 : -1}
          aria-label={`${label}. Arrow keys read each one.`}
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={over === null ? 0 : byX.indexOf(over) + 1}
          aria-valuetext={over === null ? words : `${point!.label}: ${ax.label} ${sayX.format(point!.x)}, ${ay.label} ${sayY.format(point!.y)}. ${words}`}
          onKeyDown={onPlotKey}
          onBlur={() => setOver(null)}
          onPointerMove={(e) => {
            if (dragging || e.pointerType !== "mouse") return;
            byKeys.current = false;
            setOver(nearest(e.clientX, e.clientY, 26));
          }}
          onPointerDown={(e) => e.pointerType !== "mouse" && setOver(nearest(e.clientX, e.clientY, 34))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setOver(null)}
        >
          {!n && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing to choose from yet</p>}
          <svg className="block" width="100%" height={height} aria-hidden focusable="false">
            <defs>
              <clipPath id={`${uid}-plot`}>
                <rect x={0} y={0} width={w} height={height} />
              </clipPath>
              <pattern id={`${uid}-marks`} width="40" height="11" patternUnits="userSpaceOnUse">
                <path className="moon-scatter-marks" d="M0.5 0V7M8.5 0V4M16.5 0V4M24.5 0V4M32.5 0V4" />
              </pattern>
            </defs>
            <PlotGrid ticks={scale.y.ticks.slice(1)} y={py} width={w} base={height - 1} />
            {w > 0 && top && (
              <g clipPath={`url(#${uid}-plot)`}>
                {rival && point && <line className="moon-scatter-beaten" x1={px(point.x)} y1={py(point.y)} x2={px(rival.x)} y2={py(rival.y)} />}
                <g transform={`translate(${px(top.x).toFixed(2)} ${py(top.y).toFixed(2)}) rotate(${((slope * 180) / Math.PI).toFixed(3)}) translate(0 ${(outside * (6 + (1 - down) * 130)).toFixed(2)}) scale(1 ${outside})`} style={{ opacity: clamp(down * 2.4, 0, 1) }}>
                  <rect className="moon-scatter-ruler" x={-long} y={0} width={long * 2} height={18} />
                  <rect x={-long} y={0} width={long * 2} height={11} fill={`url(#${uid}-marks)`} />
                  <line className="moon-scatter-edge" x1={-long} x2={long} y1={0} y2={0} />
                </g>
              </g>
            )}
            {w > 0 &&
              points.map((p, i) => (
                <circle
                  key={p.id}
                  className="moon-scatter-dot"
                  data-beaten={beatenBy[i] ? "" : undefined}
                  data-best={(i === best && down > 0.9) || undefined}
                  data-over={over === i || undefined}
                  cx={px(p.x)}
                  cy={py(p.y)}
                  r={i === best && down > 0.9 ? 6 : beatenBy[i] ? 4 : 4.5}
                />
              ))}
            {w > 0 &&
              points.map((p, i) => {
                if (beatenBy[i] && over !== i) return null;
                if (rival && rival !== p && over !== i && i !== best) return null;
                const name = names[i]!;
                return (
                  <text key={p.id} className="moon-scatter-name" data-best={i === best || undefined} data-quiet={(tooClose(i) && i !== best && over !== i) || undefined} x={name.x} y={name.y}>
                    {p.label}
                  </text>
                );
              })}
          </svg>
          {w > 0 && top && <RulerGrip x={px(top.x)} y={LANE + py(top.y)} slope={slope} outside={outside} width={w} height={LANE + height} clear={(gx, gy) => points.every((p, i) => (beatenBy[i] ? Math.hypot(px(p.x) - gx, py(p.y) - gy) > 14 : !(gx > names[i]!.x - 20 && gx < names[i]!.x + names[i]!.wide + 20 && gy > names[i]!.y - 22 && gy < names[i]!.y + 12)))} onTilt={tiltTo} onHold={(held) => (held && setOver(null), setDragging(held))} />}
          {w > 0 && point && (
            <PlotReading x={px(point.x)} width={w} reading={over !== null} instant={still || byKeys.current}>
              <strong>{point.label}</strong>
              <span>{sayX.format(point.x)}</span>
              <span>{sayY.format(point.y)}</span>
            </PlotReading>
          )}
        </div>
        <div aria-hidden className="relative" style={{ marginTop: LANE }}>
          <PlotTicks ticks={scale.y.ticks} y={py} format={ay.formatTick ?? compact} />
        </div>
        <PlotAxis labels={w ? xTicks.filter((_, k) => k % Math.max(1, Math.ceil(xTicks.length / Math.max(2, w / 54))) === 0) : []} width={w} />
      </div>
      {n > 0 && (
        <>
          <div dir="ltr" className="moon-scatter-sides">
            <span>{ax.label} matters most</span>
            <span>{ay.label} matters most</span>
          </div>
          <div
            ref={bar}
            dir="ltr"
            className="moon-scatter-bar"
            data-held={dragging || undefined}
            role="slider"
            tabIndex={0}
            aria-label={`What matters, from ${ax.label.toLowerCase()} to ${ay.label.toLowerCase()}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(weight * 100)}
            aria-valuetext={`If ${one} is worth ${worth(weight)} to you, it’s ${points[winner(weight)]!.label}.`}
            onKeyDown={onBarKey}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              // a dot tapped before gives way: from here the sentence is about the ruler
              setOver(null);
              set(slide(e.clientX));
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              setDragging(true);
              set(slide(e.clientX));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          >
            {zones.map((z) => {
              const wide = points[z.i]!.label.length * 6.8;
              const [a, b, hand] = [z.from * w, z.to * w, now * w];
              if (b - a <= wide + 12) return <i key={`${z.i}-${z.from}`} aria-hidden data-on={z.i === best || undefined} data-over={over === z.i || undefined} style={{ flexGrow: z.to - z.from }} />;
              // the name steps aside for the handle, to whichever side has the room
              const under = hand > a && hand < b && Math.abs(hand - (a + b) / 2) < wide / 2 + 9;
              const [l, r] = !under ? [a, b] : hand - a > b - hand ? [a, hand - 5] : [hand + 5, b];
              return (
                <i key={`${z.i}-${z.from}`} aria-hidden data-on={z.i === best || undefined} data-over={over === z.i || undefined} style={{ flexGrow: z.to - z.from }}>
                  <span data-under={(under && r - l < wide + 4) || undefined} style={{ translate: `${((l + r - a - b) / 2).toFixed(1)}px 0` }}>
                    {points[z.i]!.label}
                  </span>
                </i>
              );
            })}
            <b aria-hidden style={{ left: `${now * 100}%` }} />
          </div>
          <p className="moon-scatter-words">{words}</p>
        </>
      )}
      <PlotTable caption={label} head={["Name", ax.label, ay.label, "Worth considering"]} rows={table} />
    </figure>
  );

  /** Two names that would run into each other: the one that is best for less of the strip gives way. */
  function tooClose(i: number) {
    const mine = names[i]!;
    const own = zones.filter((z) => z.i === i).reduce((s, z) => s + z.to - z.from, 0);
    return points.some((_, j) => {
      if (j === i || beatenBy[j]) return false;
      const theirs = zones.filter((z) => z.i === j).reduce((s, z) => s + z.to - z.from, 0) + (j === best ? 9 : 0);
      return (theirs > own || (theirs === own && j < i)) && Math.abs(names[j]!.y - mine.y) < 13 && names[j]!.x < mine.x + mine.wide + 4 && names[j]!.x + names[j]!.wide + 4 > mine.x;
    });
  }
}

/** Two places to take hold of the ruler, one each side of the dot it rests on. */
function RulerGrip({ x, y, slope, outside, width, height, clear, onTilt, onHold }: { x: number; y: number; slope: number; outside: number; width: number; height: number; clear: (x: number, y: number) => boolean; onTilt: (x: number, y: number) => void; onHold: (held: boolean) => void }) {
  const [cos, sin] = [Math.cos(slope), Math.sin(slope)];
  return [-1, 1].map((way) => {
    const lift = 15 * outside;
    // as far out along the edge as it stays in sight, and never on top of a name
    const spot = (far: number) => [x + cos * way * far - sin * lift, y + sin * way * far + cos * lift] as const;
    let far = 220;
    while (far > 34) {
      const [gx, gy] = spot(far);
      if (gx > 16 && gx < width - 16 && gy > LANE + 6 && gy < height - 10 && clear(gx, gy - LANE)) break;
      far -= 5;
    }
    if (far <= 34) return null;
    return (
      <span
        key={way}
        aria-hidden
        className="moon-scatter-grip"
        style={{ transform: `translate(${(x + cos * way * far - sin * lift).toFixed(1)}px, ${(y + sin * way * far + cos * lift).toFixed(1)}px) rotate(${slope}rad)` }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onHold(true);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.stopPropagation();
            onTilt(e.clientX + sin * lift, e.clientY - cos * lift);
          }
        }}
        onPointerUp={() => onHold(false)}
        onPointerCancel={() => onHold(false)}
      />
    );
  });
}
