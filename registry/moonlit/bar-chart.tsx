"use client";

import NumberFlow, { type Format } from "@number-flow/react";
import { animate, useInView } from "motion/react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, compact, has, LANE, minus, PAD, PlotAxis, PlotGrid, PlotReading, PlotTable, PlotTicks, roundScale, thin, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./bar-chart.css";

/*
 * Bar chart whose baseline moves.
 *
 * Bars are easy to compare with nothing and hard to compare with each other. So the
 * line they stand on can be picked up: pull it off the floor, or press a bar to bring
 * it level with that one, and every bar is measured from there. What stands above the
 * line inks up, what falls short shows the gap, and the difference is written on each.
 * Nothing else moves: the bars and the scale stay where they are, so the picture stays true.
 *
 * It takes the same data as Line chart, and is read in the same way: point or use the
 * arrow keys, and the value is written in the margin over the plot.
 */

export type BarChartSeries = {
  key: string;
  label: string;
  /** Drawn in quiet ink: last year, a target, whatever the first is held against. */
  quiet?: boolean;
};

export type BarChartDatum = {
  /** Stable identity, such as an ISO date. A bar keeps its place in the hand when the data changes. */
  key: string;
  /** Full label for the margin and screen readers, such as "Week of 14 Dec 2026". */
  label: string;
  /** Short label under the bar. Leave it out to keep the axis quiet there. */
  axisLabel?: string;
  /** One value per series key. null or missing leaves a space, never a zero. */
  values: Record<string, number | null | undefined>;
  /** Still filling up, such as this week so far: the bar is hatched. */
  partial?: boolean;
};

export type BarChartProps = Omit<React.ComponentProps<"figure">, "children"> & {
  data: BarChartDatum[];
  /** One or two measures. Two stand side by side. */
  series: BarChartSeries[];
  /** What is measured. Names the chart for assistive technology. */
  label: string;
  /** Plot height in pixels; the width follows the container. */
  height?: number;
  /** Number format for the reading and the data table. */
  format?: Format;
  locale?: string;
  /** Formats the value axis and the differences. Defaults to a compact number such as 1.2K. */
  formatTick?: (value: number) => string;
  /** Header of the first column in the screen-reader table. */
  categoryLabel?: string;
  /** What every bar is measured from. Controlled. */
  baseline?: number;
  defaultBaseline?: number;
  onBaselineChange?: (value: number) => void;
  /** The line under the chart's name that says what the baseline is for. false hides the row. */
  hint?: React.ReactNode | false;
  /** Controlled reading, as an index; null for none. */
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 1 };
const ROLL = { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
/** Bars that change value or place: off at once, a long settle. */
const RESHAPE = { duration: 0.64, ease: [0.2, 0.8, 0.12, 1] } as const;
/** The baseline going to a bar, or home. */
const RAISE = { type: "spring", stiffness: 210, damping: 27 } as const;
/** Growing in, once: how long one bar takes, and how far behind the last it starts, in ms. */
const GROW = 720;
const LAG = 22;
const settle = (t: number) => 1 - (1 - t) ** 4;
/** How near the line must come to a bar's top to catch on it, in pixels. */
const CATCH = 5;

type Spot = { x: number; w: number; v: number };

/** A bar from one height to another, rounded at the end it reaches. */
function slab({ x, w }: { x: number; w: number }, from: number, to: number) {
  const h = Math.abs(to - from);
  if (h < 0.4) return "";
  const r = Math.min(4, w / 2.6, h);
  const s = to < from ? 1 : -1; // up the screen, or down it
  return `M${x} ${from}V${to + s * r}Q${x} ${to} ${x + r} ${to}H${x + w - r}Q${x + w} ${to} ${x + w} ${to + s * r}V${from}Z`;
}

/**
 * Bars for one or two measures. Press a bar, or pull the baseline up, to measure every
 * bar from there; Escape or Clear puts it back on the floor.
 */
export function BarChart({
  data,
  series,
  label,
  height = 200,
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  formatTick = compact,
  categoryLabel = "Date",
  baseline,
  defaultBaseline = 0,
  onBaselineChange,
  hint = "Press a bar to measure from it",
  active: activeProp,
  onActiveChange,
  className,
  ...props
}: BarChartProps) {
  const still = useStill();
  const uid = `bc${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const figure = useRef<HTMLElement>(null);
  const keep = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.3 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const n = data.length;
  const last = Math.max(0, n - 1);
  const written = useMemo(() => {
    const by = new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions);
    return { format: (v: number) => minus(by.format(v)) };
  }, [locale, format]);
  const signs = (format as Intl.NumberFormatOptions).signDisplay !== undefined;
  const all = useMemo(() => data.flatMap((d) => series.map((s) => d.values[s.key]).filter(has)), [data, series]);
  const empty = !all.length;

  /* ---- the scale ---- */
  const scale = useMemo(() => roundScale(Math.min(...all, 0), Math.max(...all, empty ? 1 : 0), { rows: height < 140 ? 3 : 5 }), [all, empty, height]);
  const [min = 0, max = 1] = useGlide([scale.min, scale.max], { still });
  const y = (v: number) => PAD + (1 - (v - min) / (max - min || 1)) * (height - PAD - 1);
  const valueAt = (py: number) => min + (1 - (py - PAD) / (height - PAD - 1)) * (max - min);

  /* ---- where each bar stands ---- */
  const band = n ? w / n : 0;
  const places = useMemo(() => {
    const out = new Map<string, Spot>();
    if (!w) return out;
    const gap = series.length > 1 ? 2 : 0;
    const group = Math.min(band * 0.7, 46 * series.length);
    const one = Math.max(1.5, (group - gap * (series.length - 1)) / series.length);
    data.forEach((d, i) =>
      series.forEach((s, k) => {
        const v = d.values[s.key];
        if (has(v)) out.set(`${d.key}|${s.key}`, { x: band * (i + 0.5) - group / 2 + k * (one + gap), w: one, v });
      }),
    );
    return out;
  }, [data, series, band, w]);
  const [spots, setSpots] = useState(places);
  const shown = useRef(spots);
  const known = useRef({ data, w });
  useLayoutEffect(() => {
    const put = (next: Map<string, Spot>) => {
      shown.current = next;
      setSpots(next);
    };
    const fresh = known.current.data !== data && known.current.w === w && w > 0;
    known.current = { data, w };
    if (!fresh || still) return put(places);
    const from = shown.current;
    const run = animate(0, 1, {
      ...RESHAPE,
      onUpdate: (t) =>
        put(
          new Map(
            [...places].map(([key, to]) => {
              const was = from.get(key) ?? { ...to, v: 0 };
              return [key, { x: was.x + (to.x - was.x) * t, w: was.w + (to.w - was.w) * t, v: was.v + (to.v - was.v) * t }];
            }),
          ),
        ),
      onComplete: () => put(places),
    });
    return () => run.stop();
  }, [places, data, w, still]);

  /* ---- growing in, once ---- */
  const whole = GROW + LAG * last;
  const [clock, setClock] = useState(0);
  const grown = still ? whole : clock;
  useEffect(() => {
    if (!seen || still || empty || !w || clock >= whole) return;
    const run = animate(clock, whole, { duration: (whole - clock) / 1000, ease: "linear", onUpdate: setClock });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still, empty, w > 0]);
  const rise = (i: number) => settle(clamp((grown - i * LAG) / GROW, 0, 1));

  /* ---- the baseline ---- */
  const [own, setOwn] = useState(defaultBaseline);
  const from = baseline ?? own;
  const [dragging, setDragging] = useState(false);
  const [line = 0] = useGlide([from], { still: still || dragging, spring: RAISE });
  const measuring = from !== 0;
  const measure = (v: number) => {
    if (baseline === undefined) setOwn(v);
    if (v !== from) onBaselineChange?.(v);
  };
  const level = measuring ? data.find((d) => series.some((s) => d.values[s.key] === from)) : undefined;
  const lead = series[0];
  const counted = data.map((d) => (lead ? d.values[lead.key] : null)).filter(has);
  const over = counted.filter((v) => v > from).length;
  const signed = (d: number, say: (v: number) => string) => `${d > 0 ? "+" : d < 0 ? "−" : "±"}${say(Math.abs(d))}`;

  /* ---- reading ---- */
  const [ownActive, setOwnActive] = useState<number | null>(null);
  const raw = activeProp !== undefined ? activeProp : ownActive;
  const active = raw === null || empty || raw < 0 || raw > last ? null : raw;
  const byKeys = useRef(false);
  const read = (i: number | null, keys = false) => {
    byKeys.current = keys;
    if (activeProp === undefined) setOwnActive(i);
    if (i !== raw) onActiveChange?.(i);
  };
  const filled = (i: number) => series.some((s) => has(data[i]?.values[s.key]));
  let rest = last;
  while (rest > 0 && !filled(rest)) rest--;
  const at = active ?? rest;
  const reading = data[at];
  const nearest = (clientX: number) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box?.width) return null;
    const i = clamp(Math.floor(((clientX - box.left) / box.width) * n), 0, last);
    return filled(i) ? i : null;
  };
  /** The bar of a group nearest to a point across the plot. */
  const barAt = (i: number, clientX: number) => {
    const px = clientX - (stage.current?.getBoundingClientRect().left ?? 0);
    let best: Spot | undefined;
    for (const s of series) {
      const spot = places.get(`${data[i]?.key}|${s.key}`);
      if (spot && (!best || Math.abs(spot.x + spot.w / 2 - px) < Math.abs(best.x + best.w / 2 - px))) best = spot;
    }
    return best;
  };

  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (empty) return;
    const step = (dir: 1 | -1) => {
      let i = at + dir;
      while (i >= 0 && i <= last && !filled(i)) i += dir;
      return i < 0 || i > last ? at : i;
    };
    const page = Math.max(1, Math.round(n / 6));
    const go: Record<string, () => void> = {
      ArrowRight: () => read(active === null ? rest : step(1), true),
      ArrowLeft: () => read(active === null ? rest : step(-1), true),
      PageUp: () => read(clamp(at + page, 0, last), true),
      PageDown: () => read(clamp(at - page, 0, last), true),
      Home: () => read(0, true),
      End: () => read(rest, true),
      Escape: () => (measuring ? measure(0) : read(null, true)),
    };
    const pick = () => {
      const v = lead && reading?.values[lead.key];
      if (has(v)) measure(v === from ? 0 : v);
    };
    go.Enter = go[" "] = pick;
    const act = go[e.key];
    if (!act || (e.key === "Escape" && !measuring && active === null)) return;
    e.preventDefault();
    act();
  };

  /* ---- pulling the line ---- */
  const pull = useRef<{ y: number; line: number; moved: boolean } | null>(null);
  const onPull = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 || empty) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pull.current = { y: e.clientY, line: y(line), moved: false };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = pull.current;
      if (!p) return;
      if (!p.moved && Math.abs(e.clientY - p.y) < 3) return;
      if (!p.moved) setDragging(true);
      p.moved = true;
      const py = clamp(p.line + e.clientY - p.y, y(scale.max), y(scale.min));
      let v = valueAt(py);
      // the line catches on zero and on each bar's top, so "level with" is easy to hit
      let near = CATCH;
      for (const top of [0, ...all]) {
        const off = Math.abs(y(top) - py);
        if (off < near) [near, v] = [off, top];
      }
      const unit = 10 ** Math.floor(Math.log10((scale.max - scale.min) / 100));
      measure(near < CATCH ? v : Math.round(v / unit) * unit);
    },
    onPointerUp: () => {
      setDragging(false);
      if (press.current && pull.current?.moved) press.current.moved = true;
      pull.current = null;
    },
    onPointerCancel: () => {
      setDragging(false);
      pull.current = null;
    },
  };
  const onLineKey = (e: React.KeyboardEvent) => {
    const step = (scale.max - scale.min) / (e.shiftKey ? 10 : 50);
    const to = {
      ArrowUp: from + step,
      ArrowRight: from + step,
      ArrowDown: from - step,
      ArrowLeft: from - step,
      PageUp: all.filter((v) => v > from).sort((a, b) => a - b)[0],
      PageDown: [0, ...all].filter((v) => v < from).sort((a, b) => b - a)[0],
      Home: 0,
      End: Math.max(...all),
      Escape: 0,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    measure(Number(clamp(to, scale.min, scale.max).toPrecision(6)));
  };

  /* ---- what is drawn ---- */
  const lineY = y(line);
  const raised = Math.abs(line) > (max - min) * 0.002;
  // the differences are written once the line has arrived, so none is read against the wrong place
  const arrived = measuring && (dragging || Math.abs(lineY - y(from)) < 1.5);
  // what the count said stays while it fades out
  const count = useRef({ over, from, level });
  if (measuring) count.current = { over, from, level };
  const counting = count.current;
  const tight = w < 330;
  // "−£7.4k" is 37 px wide: with less than that to a bar, two of them would meet
  const roomy = band >= 40 && series.length === 1;
  const say = (v: number | null | undefined) => (has(v) ? written.format(v) : "no data");
  const told = (i: number) =>
    data[i]
      ? `${data[i].label}${data[i].partial ? ", so far" : ""}: ${series
          .map((s) => {
            const v = data[i]!.values[s.key];
            const gap = measuring && has(v) ? `, ${signed(v - from, (d) => written.format(d))}` : "";
            return `${series.length > 1 ? `${s.label} ` : ""}${say(v)}${gap}`;
          })
          .join("; ")}`
      : "";
  const table = useMemo(
    () => ({
      head: [categoryLabel, ...series.map((s) => s.label)],
      rows: data.map((d) => [`${d.label}${d.partial ? ", so far" : ""}`, ...series.map((s) => (has(d.values[s.key]) ? written.format(d.values[s.key]!) : "no data"))]),
    }),
    [data, series, categoryLabel, written],
  );
  const roll = !still && !byKeys.current && active === null;
  const labels = thin(data.flatMap((d, i) => (d.axisLabel ? [i] : [])), w, 52).map((i) => ({ key: data[i]!.key, x: band * (i + 0.5), text: data[i]!.axisLabel }));

  return (
    <figure ref={keep} data-slot="moon-bar-chart" className={cn("moon-plot moon-bar-chart m-0 grid min-w-0 gap-2", className)} aria-label={label} {...props}>
      {(series.length > 1 || hint !== false) && (
        <div className="flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 text-[13px]/[18px] text-muted-foreground">
          {series.length > 1 &&
            series.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <i aria-hidden className="moon-bar-chart-swatch" data-quiet={s.quiet || undefined} />
                {s.label}
              </span>
            ))}
          {hint !== false && (
            <span className="moon-bar-chart-status" data-measuring={measuring || undefined}>
              <span aria-hidden={measuring}>{hint}</span>
              <span aria-hidden={!measuring}>
                <b>{counting.over}</b> of {counted.length} above {counting.level ? <span className="moon-bar-chart-level">{counting.level.axisLabel ?? counting.level.label}</span> : formatTick(counting.from)}
                <button type="button" className="moon-bar-chart-clear moon-target" tabIndex={measuring ? 0 : -1} onClick={() => measure(0)}>
                  Clear
                </button>
              </span>
            </span>
          )}
        </div>
      )}
      <div dir="ltr" className="grid min-w-0 grid-cols-[minmax(0,1fr)_40px]">
        <div
          ref={stage}
          data-slot="moon-bar-chart-plot"
          className="moon-plot-stage moon-bar-chart-stage"
          style={{ paddingTop: LANE }}
          role="slider"
          tabIndex={empty ? -1 : 0}
          aria-label={`${label}. Arrow keys read each bar, Enter measures from it.`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={Math.max(1, n)}
          aria-valuenow={at + 1}
          aria-valuetext={told(at)}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !empty && active === null && read(rest, true)}
          onBlur={() => active !== null && read(null)}
          onPointerDown={(e) => {
            if (empty) return;
            press.current = { x: e.clientX, y: e.clientY, moved: false };
            read(nearest(e.clientX));
          }}
          onPointerMove={(e) => {
            if (empty) return;
            const p = press.current;
            if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) p.moved = true;
            if (e.pointerType === "mouse" || e.buttons) {
              const i = nearest(e.clientX);
              if (i !== active) read(i);
            }
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && read(null)}
          onPointerCancel={() => read(null)}
          onPointerLeave={(e) => e.pointerType === "mouse" && read(null)}
          onClick={(e) => {
            const i = nearest(e.clientX);
            const moved = press.current?.moved;
            press.current = null;
            if (empty || moved || i === null) return;
            const bar = barAt(i, e.clientX);
            if (bar) measure(bar.v === from ? 0 : bar.v);
          }}
        >
          <svg className="block overflow-visible" width="100%" height={height} aria-hidden focusable="false">
            <defs>
              <pattern id={`${uid}-short`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line className="moon-bar-chart-short" x1="0.5" x2="0.5" y1="0" y2="5" />
              </pattern>
              <pattern id={`${uid}-partial`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line className="moon-bar-chart-partial" x1="1" x2="1" y1="0" y2="6" />
              </pattern>
            </defs>
            <PlotGrid ticks={scale.ticks.filter((v) => v !== 0)} y={y} width={w} base={y(0)} />
            {data.map((d, i) => (
              <g key={d.key} className="moon-bar-chart-group" data-active={active === i || (active === null && i === rest) || undefined}>
                {series.map((s) => {
                  const spot = spots.get(`${d.key}|${s.key}`);
                  if (!spot) return null;
                  const top = y(spot.v * rise(i));
                  const floor = y(0);
                  const passes = spot.v >= line;
                  return (
                    <g key={s.key} data-quiet={s.quiet || undefined}>
                      {raised && <path className="moon-bar-chart-ghost" data-level={spot.v === from || undefined} d={slab(spot, floor, top)} />}
                      {raised && !passes && <path fill={`url(#${uid}-short)`} d={slab(spot, lineY, top)} />}
                      {(!raised || passes) && <path className="moon-bar-chart-bar" data-measured={raised || undefined} d={slab(spot, raised ? lineY : floor, top)} />}
                      {d.partial && !s.quiet && (!raised || passes) && <path fill={`url(#${uid}-partial)`} d={slab(spot, raised ? lineY : floor, top)} />}
                    </g>
                  );
                })}
              </g>
            ))}
            {roomy && lead && (
              <g className="moon-bar-chart-gaps">
                {data.map((d) => {
                  const spot = spots.get(`${d.key}|${lead.key}`);
                  const gap = spot ? spot.v - from : 0;
                  if (!spot || !arrived || Math.abs(gap) < 1e-9) return null;
                  const text = signed(gap, formatTick);
                  return (
                    // over the bar, or for one that falls short, over the line: nothing else stands there. The last keeps clear of the tag
                    <text key={d.key} x={Math.min(spot.x + spot.w / 2, w - 4 - text.length * 3.1)} y={Math.min(y(spot.v), lineY) - 6} data-over={gap > 0 || undefined}>
                      {text}
                    </text>
                  );
                })}
              </g>
            )}
          </svg>

          {!empty && w > 0 && (
            <div className="moon-bar-chart-line" data-raised={raised || undefined} data-held={dragging || undefined} style={{ transform: `translateY(${LANE + lineY}px)` }} {...onPull} />
          )}
          {w > 0 && !empty && (
            <PlotReading x={band * (at + 0.5)} width={w} reading={active !== null} instant={still || byKeys.current}>
              <span className="moon-bar-chart-date">
                {tight ? (reading?.axisLabel ?? reading?.label) : reading?.label}
                {reading?.partial && !tight ? ", so far" : ""}
              </span>
              {series.map((s) => {
                const v = reading?.values[s.key];
                return (
                  <span key={s.key} className="inline-flex items-center gap-1.5">
                    {series.length > 1 && <i className="moon-bar-chart-swatch" data-quiet={s.quiet || undefined} />}
                    {has(v) ? (
                      <strong>
                        {/* the sign is written by hand: the one it would put there is a hyphen */}
                        <NumberFlow value={signs ? v : Math.abs(v)} prefix={!signs && v < 0 ? "−" : undefined} format={format} locales={locale} animated={roll} transformTiming={ROLL} spinTiming={ROLL} opacityTiming={{ duration: 280, easing: "ease-out" }} />
                      </strong>
                    ) : (
                      "no data"
                    )}
                    {measuring && has(v) && v !== from && (
                      <span className="moon-bar-chart-gap" data-over={v > from || undefined}>
                        {signed(v - from, tight ? formatTick : (d) => written.format(d))}
                      </span>
                    )}
                  </span>
                );
              })}
            </PlotReading>
          )}
          {empty && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">No data</p>}
        </div>

        <div className="relative" style={{ marginTop: LANE }}>
          <div aria-hidden>
            <PlotTicks ticks={scale.ticks} y={y} format={formatTick} faint={(v) => (raised ? Math.abs(y(v) - lineY) < 15 : false)} />
          </div>
          {!empty && (
            <div
              className="moon-bar-chart-knob"
              data-raised={raised || undefined}
              data-held={dragging || undefined}
              style={{ transform: `translateY(${lineY}px)` }}
              role="slider"
              tabIndex={0}
              aria-label="Measure from"
              aria-orientation="vertical"
              aria-valuemin={scale.min}
              aria-valuemax={scale.max}
              aria-valuenow={from}
              aria-valuetext={measuring ? `${written.format(from)}${level ? `, level with ${level.label}` : ""}. ${over} of ${counted.length} are above.` : "Zero"}
              onKeyDown={onLineKey}
              {...onPull}
            >
              <span>{formatTick(arrived ? from : line)}</span>
            </div>
          )}
        </div>
        <PlotAxis labels={labels} width={w} />
      </div>
      <p className="sr-only" aria-live="polite">
        {measuring && !dragging ? `Measured from ${written.format(from)}. ${over} of ${counted.length} are above.` : ""}
      </p>
      {!empty && <PlotTable caption={label} head={table.head} rows={table.rows} />}
    </figure>
  );
}
