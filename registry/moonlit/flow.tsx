"use client";

import { animate, useInView } from "motion/react";
import type { Format } from "@number-flow/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, PlotTable, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./flow.css";

/*
 * Flow: where it comes from, where it goes, and what happens if some of it stops.
 *
 * Every ribbon keeps the colours of the sources it came from, however many places it has
 * been through, so the end of the picture still says whose money it was. And the sources
 * are taps. Pull one down and less runs through everything it feeds. Each place is full
 * from the floor up, like a tank: its empty part stays drawn over it, so what is missing
 * can be seen as well as read.
 *
 * What a place receives it passes on in the proportions you gave. Nothing else moves
 * while a tap is turned: each place keeps the room it had when everything was running.
 */

export type FlowNode = {
  id: string;
  label: string;
  /** For a source: the colour of everything that comes from it. */
  color?: string;
};
export type FlowLink = { from: string; to: string; value: number };

export type FlowProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** In the order they should stand, top to bottom. Columns are worked out from the links. */
  nodes: FlowNode[];
  links: FlowLink[];
  /** Names the chart for assistive technology. */
  label: string;
  height?: number;
  format?: Format;
  locale?: string;
  /** How far each source is turned on, by id, from 0 to 1. Controlled. */
  levels?: Record<string, number>;
  defaultLevels?: Record<string, number>;
  onLevelsChange?: (levels: Record<string, number>) => void;
  /** The line under the chart before anything is turned. false hides the row. */
  hint?: React.ReactNode | false;
};

const DEFAULT_FORMAT: Format = { maximumFractionDigits: 0 };
const BAR = 10;
/** The least room a place gets, so two names never touch. */
const PITCH = 36;
/** Sources without a colour of their own take these in turn. */
const HUES = ["var(--flow-1)", "var(--flow-2)", "var(--flow-3)", "var(--flow-4)", "var(--flow-5)"];
const TURN = { type: "spring", stiffness: 210, damping: 28 } as const;

type Place = { node: FlowNode; column: number; y: number; h: number; base: number };
type Ribbon = { key: string; link: number; source: number; d: string };

/** Works out the columns, and how much room everything takes when it is all running. */
function arrange(nodes: FlowNode[], links: FlowLink[], height: number) {
  const ids = new Map(nodes.map((n, i) => [n.id, i]));
  const real = links.filter((l) => l.value > 0 && ids.has(l.from) && ids.has(l.to) && l.from !== l.to);
  const column = nodes.map(() => 0);
  // the longest way to each place; a loop in the data stops it after one pass for each node
  for (let pass = 0; pass < nodes.length; pass++) {
    let changed = false;
    for (const l of real) {
      const next = column[ids.get(l.from)!]! + 1;
      if (next > column[ids.get(l.to)!]! && next < nodes.length) {
        column[ids.get(l.to)!] = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  const into = nodes.map((n) => real.filter((l) => l.to === n.id).reduce((s, l) => s + l.value, 0));
  const out = nodes.map((n) => real.filter((l) => l.from === n.id).reduce((s, l) => s + l.value, 0));
  const base = nodes.map((_, i) => Math.max(into[i]!, out[i]!));
  const columns = Math.max(1, ...column.map((c) => c + 1));
  const inColumn = Array.from({ length: columns }, (_, c) => nodes.map((_, i) => i).filter((i) => column[i] === c));
  const tall = (list: number[], k: number) => list.reduce((s, i) => s + Math.max(base[i]! * k + 12, PITCH), 0) - 12;
  let lo = 0;
  let hi = height / Math.max(1, ...inColumn.map((list) => list.reduce((s, i) => s + base[i]!, 0)));
  for (let i = 0; i < 30; i++) {
    const k = (lo + hi) / 2;
    if (inColumn.every((list) => tall(list, k) <= height)) lo = k;
    else hi = k;
  }
  const places: Place[] = nodes.map((node, i) => ({ node, column: column[i]!, y: 0, h: base[i]! * lo, base: base[i]! }));
  for (const list of inColumn) {
    let y = (height - tall(list, lo)) / 2;
    for (const i of list) {
      const room = Math.max(places[i]!.h + 12, PITCH);
      places[i]!.y = y + (room - 12 - places[i]!.h) / 2;
      y += room;
    }
  }
  const order = nodes.map((_, i) => i).sort((a, b) => column[a]! - column[b]!);
  return { places, links: real, ids, columns, scale: lo, order, sources: nodes.map((_, i) => i).filter((i) => !into[i] && out[i]!) };
}

/**
 * A flow diagram whose sources can be turned down. Pull a source, or use the arrow keys on it.
 */
export function Flow({
  nodes,
  links: given,
  label,
  height = 300,
  format = DEFAULT_FORMAT,
  locale = "en-GB",
  levels: levelsProp,
  defaultLevels,
  onLevelsChange,
  hint = "Pull a source down to see what runs dry",
  className,
  ...props
}: FlowProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const keep = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.3 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const written = useMemo(() => new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions), [locale, format]);
  const plan = useMemo(() => arrange(nodes, given, height), [nodes, given, height]);
  const { places, links, ids, columns, scale, order, sources } = plan;

  /* ---- the taps ---- */
  const [own, setOwn] = useState<Record<string, number>>(defaultLevels ?? {});
  const levels = levelsProp ?? own;
  const levelOf = (i: number) => clamp(levels[nodes[i]!.id] ?? 1, 0, 1);
  const [held, setHeld] = useState<number | null>(null);
  const now = useGlide(sources.map(levelOf), { still: still || held !== null, spring: TURN });
  const turn = (i: number, to: number) => {
    const next = { ...levels, [nodes[i]!.id]: clamp(Number(to.toFixed(3)), 0, 1) };
    if (levelsProp === undefined) setOwn(next);
    onLevelsChange?.(next);
  };
  const turned = sources.some((i) => levelOf(i) < 0.999);
  const reset = () => {
    if (levelsProp === undefined) setOwn({});
    onLevelsChange?.({});
  };

  /* ---- what runs through each place, source by source ---- */
  const run = (tap: (k: number) => number) => {
    const inside = nodes.map(() => sources.map(() => 0));
    sources.forEach((i, k) => (inside[i]![k] = places[i]!.base * tap(k)));
    const carried = links.map(() => sources.map(() => 0));
    for (const i of order)
      links.forEach((l, j) => {
        if (ids.get(l.from) !== i || !places[i]!.base) return;
        sources.forEach((_, k) => {
          const v = (inside[i]![k]! * l.value) / places[i]!.base;
          carried[j]![k] = v;
          inside[ids.get(l.to)!]![k]! += v;
        });
      });
    return { inside, carried };
  };
  const { inside, carried } = run((k) => now[k] ?? 1);
  /** Where a place is full to: it empties from the top. */
  const brim = (i: number) => places[i]!.y + places[i]!.h - inside[i]!.reduce((s, v) => s + v, 0) * scale;
  // figures are written from where the taps are going, not from half-way there
  const settled = run((k) => levelOf(sources[k]!));
  const amount = (i: number) => settled.inside[i]!.reduce((s, v) => s + v, 0);

  const tight = w < 420;
  const xOf = (column: number) => (columns < 2 ? 0 : (column / (columns - 1)) * (w - BAR));
  const ribbons = useMemo(() => {
    const out: Ribbon[] = [];
    if (!w) return out;
    const leave = places.map((_, i) => brim(i));
    const reach = places.map((_, i) => brim(i));
    const at = new Map<string, [number, number]>();
    const byTarget = links.map((_, j) => j).sort((a, b) => ids.get(links[a]!.to)! - ids.get(links[b]!.to)!);
    const bySource = links.map((_, j) => j).sort((a, b) => ids.get(links[a]!.from)! - ids.get(links[b]!.from)!);
    for (const j of byTarget)
      sources.forEach((_, k) => {
        const i = ids.get(links[j]!.from)!;
        at.set(`${j}.${k}`, [leave[i]!, 0]);
        leave[i]! += carried[j]![k]! * scale;
      });
    for (const j of bySource)
      sources.forEach((_, k) => {
        const i = ids.get(links[j]!.to)!;
        at.get(`${j}.${k}`)![1] = reach[i]!;
        reach[i]! += carried[j]![k]! * scale;
      });
    links.forEach((l, j) =>
      sources.forEach((source, k) => {
        const thick = carried[j]![k]! * scale;
        if (thick < 0.05) return;
        const [y0, y1] = at.get(`${j}.${k}`)!;
        const x0 = xOf(places[ids.get(l.from)!]!.column) + BAR + 1;
        const x1 = xOf(places[ids.get(l.to)!]!.column) - 1;
        const m = (x0 + x1) / 2;
        const f = (v: number) => v.toFixed(2);
        out.push({
          key: `${j}.${k}`,
          link: j,
          source,
          d: `M${f(x0)} ${f(y0)}C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${f(x1)} ${f(y1)}V${f(y1 + thick)}C${f(m)} ${f(y1 + thick)} ${f(m)} ${f(y0 + thick)} ${f(x0)} ${f(y0 + thick)}Z`,
        });
      }),
    );
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, w, now.join()]);

  /* ---- following one place ---- */
  const [over, setOver] = useState<number | null>(null);
  const follow = held ?? over;
  /** A ribbon is lit if it can be reached from the place, or leads to it. From a source, only that source's own share. */
  const lit = useMemo(() => {
    if (follow === null) return null;
    const down = new Set([follow]);
    const up = new Set([follow]);
    for (const i of order) if (down.has(i)) links.forEach((l) => ids.get(l.from) === i && down.add(ids.get(l.to)!));
    for (const i of [...order].reverse()) if (up.has(i)) links.forEach((l) => ids.get(l.to) === i && up.add(ids.get(l.from)!));
    const tap = sources.includes(follow);
    const feeds = new Set(sources.filter((i) => up.has(i)));
    return { nodes: new Set([...down, ...up]), ribbon: (r: Ribbon) => (tap ? r.source === follow : feeds.has(r.source) && ((down.has(ids.get(links[r.link]!.from)!) && down.has(ids.get(links[r.link]!.to)!)) || (up.has(ids.get(links[r.link]!.from)!) && up.has(ids.get(links[r.link]!.to)!)))) };
  }, [follow, links, order, ids, sources]);
  const colour = (source: number) => nodes[source]!.color ?? HUES[sources.indexOf(source) % HUES.length]!;

  /* ---- drawn once, from left to right ---- */
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    if (!seen || still || drawn >= 1) return;
    const c = animate(drawn, 1, { duration: 1.1, ease: [0.5, 0, 0.12, 1], onUpdate: setDrawn });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);
  const shown = still ? 1 : drawn;

  /* ---- in words ---- */
  const isEnd = (i: number) => !links.some((l) => ids.get(l.from) === i);
  /** How wide a name may be in a column. */
  const most = (column: number) => Math.max(tight ? 84 : 60, (w / Math.max(1, columns - 1)) * (column === 0 || column === columns - 1 ? 0.52 : 0.6));
  /** Narrow, a name in the middle can meet one at the end: it goes up or down along its own place until it doesn't. */
  const aside = (i: number) => {
    const p = places[i]!;
    if (!tight || p.column === 0 || p.column === columns - 1) return 0;
    const box = (k: number, own: number) => {
      const lines = Math.max(1, Math.ceil((nodes[k]!.label.length * 7 + 12) / most(places[k]!.column)));
      const wide = lines > 1 ? most(places[k]!.column) : nodes[k]!.label.length * 7 + 12;
      return { wide, half: (lines * 15 + own) / 2, y: places[k]!.y + places[k]!.h / 2 };
    };
    const mine = box(i, 4);
    const others = places.flatMap((q, k) => (q.base && q.column === columns - 1 ? [box(k, 19)] : [])).filter((o) => xOf(p.column) + BAR + 3 + mine.wide > w - BAR - 3 - o.wide);
    const free = (by: number) => others.every((o) => Math.abs(o.y - mine.y - by) >= o.half + mine.half + 1);
    const far = Math.max(0, p.h / 2 - mine.half);
    for (let by = 0; by <= far; by += 4) for (const way of [1, -1]) if (free(by * way)) return by * way;
    return 0;
  };
  const made = (i: number) =>
    sources
      .map((s, k) => ({ name: nodes[s]!.label, share: amount(i) ? settled.inside[i]![k]! / amount(i) : 0 }))
      .filter((p) => p.share > 0.004)
      .sort((a, b) => b.share - a.share)
      .map((p) => `${Math.round(p.share * 100)}% ${p.name}`)
      .join(", ");
  const lost = sources.reduce((s, i) => s + places[i]!.base * (1 - levelOf(i)), 0);
  const hardest = turned
    ? nodes
        .map((node, i) => ({ node, i, gone: places[i]!.base ? 1 - amount(i) / places[i]!.base : 0 }))
        .filter((p) => isEnd(p.i))
        .sort((a, b) => b.gone - a.gone)[0]
    : undefined;
  const whatIf = turned && hardest ? `${written.format(lost)} less comes in. ${hardest.node.label} ${hardest.gone > 0.995 ? "runs dry" : `loses the most, down ${Math.round(hardest.gone * 100)}%`}.` : "";

  const pull = useRef<{ y: number; level: number } | null>(null);
  const onTapKey = (e: React.KeyboardEvent, i: number) => {
    const by = e.shiftKey ? 0.25 : 0.05;
    const to = { ArrowUp: levelOf(i) + by, ArrowRight: levelOf(i) + by, ArrowDown: levelOf(i) - by, ArrowLeft: levelOf(i) - by, PageUp: levelOf(i) + 0.25, PageDown: levelOf(i) - 0.25, Home: 0, End: 1, Escape: 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    turn(i, to);
  };
  const table = useMemo(() => links.map((l) => [nodes[ids.get(l.from)!]!.label, nodes[ids.get(l.to)!]!.label, written.format(l.value)]), [links, nodes, ids, written]);

  return (
    <figure ref={keep} data-slot="moon-flow" data-tight={tight || undefined} className={cn("moon-plot moon-flow m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-flow-stage" style={{ height }} onPointerLeave={() => setOver(null)}>
        {w > 0 && (
          <svg className="absolute inset-0 block" width={w} height={height} aria-hidden focusable="false" style={{ clipPath: shown < 1 ? `inset(-8px ${((1 - shown) * 100).toFixed(2)}% -8px 0)` : undefined }}>
            {ribbons.map((r) => (
              <path key={r.key} className="moon-flow-ribbon" data-lit={lit?.ribbon(r) || undefined} data-dim={(lit && !lit.ribbon(r)) || undefined} d={r.d} style={{ fill: colour(r.source) }} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(r.source)} />
            ))}
            {places.map((p, i) => {
              if (!p.base) return null;
              let y = brim(i);
              return (
                <g key={p.node.id} className="moon-flow-place" data-dim={(lit && !lit.nodes.has(i)) || undefined} transform={`translate(${xOf(p.column).toFixed(2)} 0)`}>
                  <rect className="moon-flow-room" y={p.y} width={BAR} height={Math.max(2, p.h)} rx={3} />
                  {sources.map((s, k) => {
                    const h = inside[i]![k]! * scale;
                    const top = y;
                    y += h;
                    return h > 0.05 ? <rect key={s} y={top} width={BAR} height={h} style={{ fill: colour(s) }} /> : null;
                  })}
                </g>
              );
            })}
          </svg>
        )}
        {w > 0 &&
          places.map((p, i) => {
            if (!p.base) return null;
            const tap = sources.includes(i);
            const end = p.column === columns - 1 && columns > 1;
            const gone = amount(i) - p.base;
            const x = xOf(p.column);
            const level = now[sources.indexOf(i)] ?? 1;
            const text = (
              <>
                <span className="moon-flow-label">{p.node.label}</span>
                {(!tight || tap || end) && (
                  <span className="moon-flow-value">
                    {/* narrow, there is room for one figure: what has gone, once something has */}
                    {!(tight && gone < -0.5) && written.format(amount(i))}
                    {gone < -0.5 && <em>{`${tight ? "" : " "}−${written.format(-gone)}`}</em>}
                  </span>
                )}
              </>
            );
            const place = { top: p.y + p.h / 2 + aside(i), [end ? "right" : "left"]: end ? w - x + 3 : x + BAR + 3, maxWidth: most(p.column) };
            const seenBy = { onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setOver(i), onFocus: () => setOver(i), onBlur: () => setOver(null) };
            return (
              <div key={p.node.id} className="contents">
                {tap ? (
                  <>
                    <div className="moon-flow-name" data-dim={(lit && !lit.nodes.has(i)) || undefined} style={place}>
                      {text}
                    </div>
                    <div
                      role="slider"
                      tabIndex={0}
                      className="moon-flow-tap"
                      data-held={held === i || undefined}
                      aria-label={p.node.label}
                      aria-orientation="vertical"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(levelOf(i) * 100)}
                      aria-valuetext={`${written.format(amount(i))}, ${Math.round(levelOf(i) * 100)}% on. ${whatIf}`}
                      style={{ left: x, top: p.y, height: Math.max(8, p.h), "--tap": colour(i) } as React.CSSProperties}
                      onKeyDown={(e) => onTapKey(e, i)}
                      {...seenBy}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        pull.current = { y: e.clientY, level: levelOf(i) };
                        setHeld(i);
                      }}
                      onPointerMove={(e) => {
                        const from = pull.current;
                        if (!from) return;
                        let to = from.level - (e.clientY - from.y) / Math.max(40, p.h);
                        if (to > 0.97) to = 1;
                        if (to < 0.03) to = 0;
                        turn(i, to);
                      }}
                      onPointerUp={() => {
                        pull.current = null;
                        setHeld(null);
                      }}
                      onPointerCancel={() => {
                        pull.current = null;
                        setHeld(null);
                      }}
                      onDoubleClick={() => turn(i, 1)}
                    >
                      <i style={{ transform: `translateY(${((1 - level) * p.h).toFixed(2)}px)` }} />
                    </div>
                  </>
                ) : (
                  <button type="button" className="moon-flow-name" data-end={end || undefined} data-dim={(lit && !lit.nodes.has(i)) || undefined} style={place} {...seenBy} onClick={() => setOver((o) => (o === i ? null : i))}>
                    {text}
                    <span className="sr-only">, {made(i) || "empty"}</span>
                  </button>
                )}
              </div>
            );
          })}
        {!links.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing flows yet</p>}
      </div>
      {hint !== false && links.length > 0 && (
        <div className="moon-flow-foot">
          <p>{follow !== null && held === null && !sources.includes(follow) ? `${nodes[follow]!.label} is ${made(follow) || "empty"}` : turned ? whatIf : hint}</p>
          <button type="button" className="moon-flow-reset moon-target" data-shown={turned || undefined} tabIndex={turned ? 0 : -1} onClick={reset}>
            Turn it all back on
          </button>
        </div>
      )}
      <PlotTable caption={label} head={["From", "To", "Amount"]} rows={table} />
    </figure>
  );
}
