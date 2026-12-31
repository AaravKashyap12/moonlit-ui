"use client";

import { useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, PlotTable, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./funnel.css";

/*
 * Funnel that knows which loss costs most.
 *
 * A funnel shows where most people leave, and everybody goes to mend that. But those who leave
 * early would mostly have left later anyway. So each dot is one person in a hundred, and among
 * those who go at each step, the ones who would have made it are drawn as rings: that many would
 * have got to the end, had they gone on as the others did. The step with the most rings is the one.
 *
 * Then try it: pull the end of a row to keep some of them, and they go on down the rows, losing a
 * few at each, and you see how many come out at the bottom.
 */

export type FunnelStep = { key: string; label: string; count: number };

export type FunnelProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** From the first to the last, each with how many got through it. */
  steps: FunnelStep[];
  /** Names the chart for assistive technology. */
  label: string;
  /** What getting to the end is, after "would have": "bought". */
  outcome?: string;
  /** How much of each loss is kept, by key, from 0 to 1. Controlled. */
  kept?: Record<string, number>;
  onKeptChange?: (kept: Record<string, number>, end: number) => void;
  locale?: string;
  /** Leave out the line of words under it. */
  hideWords?: boolean;
};

const DEEP = 3;
const DOTS = 102;
/** Room for the handle, between those who go on and those who leave. */
const GAP = 18;
const FLOW = { type: "spring", stiffness: 130, damping: 22 } as const;

/** Where people leave, and which of them would have got to the end. Pull a row to keep some. */
export function Funnel({ steps, label, outcome = "got to the end", kept: keptProp, onKeptChange, locale = "en-GB", hideWords, className, ...props }: FunnelProps) {
  const still = useStill();
  const figure = useRef<HTMLElement>(null);
  const holds = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.35 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const count = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const [own, setOwn] = useState<Record<string, number>>({});
  const kept = keptProp ?? own;
  const first = Math.max(1, steps[0]?.count ?? 1);

  /* ---- how many get how far, as it is and as it would be ---- */
  const rate = steps.map((s, k) => (k ? clamp(s.count / Math.max(1e-9, steps[k - 1]!.count), 0, 1) : 1));
  const flow = (keep: Record<string, number>) => {
    const out: number[] = [];
    steps.forEach((s, k) => {
      const come = k ? out[k - 1]! : s.count;
      out.push(k ? come * (rate[k]! + (1 - rate[k]!) * clamp(keep[s.key] ?? 0, 0, 1)) : come);
    });
    return out;
  };
  /** Of those who leave here, the ones who would have got to the end. */
  const would = steps.map((s, k) => (k ? (steps[k - 1]!.count - s.count) * rate.slice(k + 1).reduce((p, r) => p * r, 1) : 0));
  const lost = steps.map((s, k) => (k ? steps[k - 1]!.count - s.count : 0));
  const top = (list: number[]) => list.reduce((best, v, k) => (v > list[best]! + 1e-9 ? k : best), 0);
  const [most, dear] = [top(lost), top(would)];

  /* ---- shown once: the dear one gives a little, and the bottom answers ---- */
  const [peek, setPeek] = useState(0);
  const touched = useRef(false);
  // the first time they come in row by row; after that, a dot is there as soon as it is wanted
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!seen) return;
    const done = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(done);
  }, [seen]);
  useEffect(() => {
    if (!seen || still || keptProp !== undefined || steps.length < 3) return;
    const out = setTimeout(() => !touched.current && setPeek(0.45), 1300);
    const home = setTimeout(() => setPeek(0), 2300);
    return () => {
      clearTimeout(out);
      clearTimeout(home);
    };
  }, [seen, still, keptProp, steps.length]);
  const drawnKept = peek && steps[dear] ? { ...kept, [steps[dear].key]: peek } : kept;
  const [held, setHeld] = useState<number | null>(null);
  const now = useGlide(flow(drawnKept), { still: still || held !== null, spring: FLOW });
  const after = flow(kept);
  const end = after[after.length - 1] ?? 0;
  const gain = end - (steps[steps.length - 1]?.count ?? 0);
  const changed = steps.filter((s) => (kept[s.key] ?? 0) > 0.001);

  const keep = (k: number, share: number) => {
    touched.current = true;
    setPeek(0);
    const next = { ...kept, [steps[k]!.key]: clamp(share, 0, 1) };
    if (next[steps[k]!.key]! < 0.004) delete next[steps[k]!.key];
    if (keptProp === undefined) setOwn(next);
    const all = flow(next);
    onKeptChange?.(next, all[all.length - 1] ?? 0);
  };

  /* ---- places ---- */
  const tight = w < 520;
  const side = tight ? 0 : clamp(w * 0.25, 104, 172);
  const last = tight ? 0 : 62;
  const lane = Math.max(60, w - side - last - GAP - (tight ? 0 : 6));
  const pitch = lane / (DOTS / DEEP);
  const r = clamp(pitch * 0.36, 2, 4.6);
  const high = pitch * DEEP;
  const above = tight ? 24 : 0;
  const row = above + high + (tight ? 16 : 18);
  /** People to dots, and back. */
  const dots = (v: number) => (v / first) * DOTS;
  const edge = (v: number) => (dots(v) / DEEP) * pitch;

  const n = steps.length;
  const goneBefore = (k: number) => (k ? now[k - 1]! : first);
  const words = (() => {
    if (n < 2) return "";
    if (changed.length) {
      const c = changed.map((s) => {
        const k = steps.indexOf(s);
        return `${count.format((after[k - 1] ?? 0) * (1 - rate[k]!) * (kept[s.key] ?? 0))} at ${s.label}`;
      });
      return `Keep ${c.length < 2 ? c[0] : `${c.slice(0, -1).join(", ")} and ${c[c.length - 1]}`}, and ${count.format(gain)} more would have ${outcome}: ${count.format(end)}, not ${count.format(steps[n - 1]!.count)}.`;
    }
    if (!lost[most]) return "Nobody leaves on the way.";
    if (most === dear) return `${steps[most]!.label} costs most. Of the ${count.format(lost[most]!)} who leave there, ${count.format(would[most]!)} would have ${outcome}.`;
    return `Most leave at ${steps[most]!.label}, but ${steps[dear]!.label} costs more. Of the ${count.format(lost[dear]!)} who leave there, ${count.format(would[dear]!)} would have ${outcome}; of the ${count.format(lost[most]!)} at ${steps[most]!.label}, only ${count.format(would[most]!)}.`;
  })();
  const table = useMemo(() => steps.map((s, k) => [s.label, count.format(s.count), k ? count.format(lost[k]!) : "", k ? count.format(would[k]!) : ""]), [steps, count]); // eslint-disable-line react-hooks/exhaustive-deps

  const grab = useRef<{ x: number; v: number } | null>(null);
  return (
    <figure ref={holds} data-slot="moon-funnel" data-seen={seen || undefined} data-settled={settled || undefined} className={cn("moon-plot moon-funnel m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-funnel-stage" style={{ height: n ? n * row - 10 : 80 }}>
        {!n && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nobody has come yet</p>}
        {w > 0 &&
          steps.map((s, k) => {
            const come = goneBefore(k);
            const stay = now[k]!;
            const leave = come - stay;
            // of those still leaving, how many would have made it if they had stayed
            const ring = leave * rate.slice(k + 1).reduce((p, x) => p * x, 1);
            const [a, b, c, d] = [Math.round(dots(Math.min(s.count, stay))), Math.round(dots(stay)), Math.round(dots(stay + ring)), Math.round(dots(come))];
            return (
              <div key={s.key} className="moon-funnel-row" style={{ top: k * row, height: above + high }}>
                <span className="moon-funnel-name" style={tight ? { width: w } : { width: side - 12, height: high }}>
                  <span>{s.label}</span>
                  {(k > 0 || !tight) && <small>{k ? `${Math.round((stay / Math.max(1e-9, come)) * 100)}% go on` : "Everybody"}</small>}
                  {tight && <b data-more={stay - s.count > first / 1000 || undefined}>{count.format(stay)}</b>}
                </span>
                <svg aria-hidden className="absolute block overflow-visible" style={{ left: side, top: above, "--k": k } as React.CSSProperties} width={lane + GAP} height={high} focusable="false">
                  {Array.from({ length: Math.min(DOTS, d) }, (_, i) => (
                    <circle key={i} className="moon-funnel-dot" data-is={i < a ? "stay" : i < b ? "more" : i < c ? "would" : "gone"} cx={i < b ? (Math.floor(i / DEEP) + 0.5) * pitch : Math.max(edge(stay), Math.ceil(b / DEEP) * pitch - pitch * 0.4) + GAP + (Math.floor((i - b) / DEEP) + 0.5) * pitch} cy={(((i < b ? i : i - b) % DEEP) + 0.5) * pitch} r={i >= b && i < c ? r - 0.75 : r} style={{ "--i": Math.floor(i / DEEP) } as React.CSSProperties} />
                  ))}
                </svg>
                {k > 0 && lost[k]! > 0 && (
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`Keep at ${s.label}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((kept[s.key] ?? 0) * 100)}
                    aria-valuetext={`${Math.round((kept[s.key] ?? 0) * 100)}% of those who leave. ${words}`}
                    className="moon-funnel-pull"
                    data-held={held === k || undefined}
                    data-dear={(k === dear && !changed.length) || undefined}
                    style={{ left: side + Math.max(edge(stay), Math.ceil(b / DEEP) * pitch - pitch * 0.4) + GAP / 2, top: above + high / 2 }}
                    onKeyDown={(e) => {
                      const v = kept[s.key] ?? 0;
                      const to = { ArrowRight: v + 0.05, ArrowUp: v + 0.05, ArrowLeft: v - 0.05, ArrowDown: v - 0.05, PageUp: v + 0.25, PageDown: v - 0.25, Home: 0, End: 1 }[e.key];
                      if (to === undefined) return;
                      e.preventDefault();
                      keep(k, Math.round(to * 100) / 100);
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      grab.current = { x: e.clientX, v: after[k]! };
                      touched.current = true;
                      setPeek(0);
                      setHeld(k);
                    }}
                    onPointerMove={(e) => {
                      const g = grab.current;
                      if (!g || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                      const came = after[k - 1]!;
                      const base = came * rate[k]!;
                      keep(k, (g.v + ((e.clientX - g.x) / lane) * first - base) / Math.max(1e-9, came - base));
                    }}
                    onPointerUp={() => setHeld(null)}
                    onPointerCancel={() => setHeld(null)}
                  >
                    <i />
                  </div>
                )}
                {!tight && (
                  <span className="moon-funnel-count" style={{ width: last, height: high }}>
                    <b data-more={stay - s.count > first / 1000 || undefined}>{count.format(stay)}</b>
                    {k > 0 && <small>{leave >= 0.5 ? `−${count.format(leave)}` : "all"}</small>}
                  </span>
                )}
              </div>
            );
          })}
      </div>
      {n > 1 && (
        <div aria-hidden className="moon-funnel-key">
          <span>
            <i data-is="stay" /> Went on
          </span>
          <span>
            <i data-is="would" /> Left, but would have {outcome}
          </span>
          <span>
            <i data-is="gone" /> Left, and would have anyway
          </span>
        </div>
      )}
      {!hideWords && n > 1 && (
        <div className="moon-funnel-foot">
          <p aria-live={held !== null ? "off" : "polite"}>{words}</p>
          <button
            type="button"
            className="moon-funnel-back moon-target"
            data-shown={changed.length > 0 || undefined}
            tabIndex={changed.length ? 0 : -1}
            onClick={() => {
              if (keptProp === undefined) setOwn({});
              onKeptChange?.({}, steps[n - 1]!.count);
            }}
          >
            Back to how it is
          </button>
        </div>
      )}
      <PlotTable caption={label} head={["Step", "Got through", "Left here", `Of those, would have ${outcome}`]} rows={table} />
    </figure>
  );
}
