"use client";

import { animate } from "motion/react";
import type { Format } from "@number-flow/react";
import { Flag, Inbox, Maximize, Minus, Plus, Split, SquareCheckBig } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./workflow.css";

/*
 * Workflow canvas with something always going through it.
 *
 * Boxes and lines show every way a thing could go, which is not the question. The question is
 * where this one would go. So there is always one going through: change what it is, and the way
 * it takes changes under your hand, with each choice saying what it saw and what it decided.
 *
 * Under each amount is a strip of the ways it could go, so the places where it turns are marked
 * before you reach them. Steps can be moved, and joined up differently: drag from the point
 * under a step to another, or press the point and then the other step, which is how it is done
 * by keyboard and by touch as well.
 */

export type WorkflowField =
  | { id: string; label: string; kind: "number"; min: number; max: number; step?: number; format?: Format }
  | { id: string; label: string; kind: "choice"; options: string[] };
export type WorkflowTest = { field: string; is: "over" | "under" | "equal" | "not"; value: number | string };
export type WorkflowStep = {
  id: string;
  label: string;
  /** Where it begins, where it is asked something, where something is done, where it ends. */
  kind: "start" | "choice" | "do" | "end";
  /** A choice is decided by this. */
  test?: WorkflowTest;
  note?: string;
  /** Drawn in place of the usual mark. */
  icon?: React.ReactNode;
  /** Where it stands. Worked out if left out. */
  x?: number;
  y?: number;
};
/** A choice has two: one for yes, one for no. */
export type WorkflowLink = { from: string; to: string; when?: "yes" | "no" };
export type WorkflowSample = Record<string, number | string>;

export type WorkflowProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** Names the canvas for assistive technology. */
  label: string;
  steps?: WorkflowStep[];
  defaultSteps?: WorkflowStep[];
  onStepsChange?: (steps: WorkflowStep[]) => void;
  links?: WorkflowLink[];
  defaultLinks?: WorkflowLink[];
  onLinksChange?: (links: WorkflowLink[]) => void;
  /** What can be known about the thing going through. */
  fields: WorkflowField[];
  /** The thing going through. Controlled. */
  sample?: WorkflowSample;
  defaultSample?: WorkflowSample;
  onSampleChange?: (sample: WorkflowSample) => void;
  /** What the thing is called, such as "order". */
  thing?: string;
  height?: number;
  locale?: string;
};

const WIDE = 172;
const HIGH = 48;
const COL = 196;
const LINE = 92;
const MOVE = { type: "spring", stiffness: 210, damping: 27 } as const;
type Port = "yes" | "no" | undefined;

const marks = { start: Inbox, choice: Split, do: SquareCheckBig, end: Flag };

/** Rows from the start down, each step under what leads to it, yes to the left and no to the right. */
function stand(steps: WorkflowStep[], links: WorkflowLink[]) {
  const depth = new Map<string, number>();
  const start = steps.find((s) => s.kind === "start") ?? steps[0];
  const visit = (id: string, d: number, seen: string[]) => {
    if (seen.includes(id) || d > steps.length) return;
    if ((depth.get(id) ?? -1) < d) depth.set(id, d);
    else return;
    for (const l of links) if (l.from === id) visit(l.to, d + 1, [...seen, id]);
  };
  if (start) visit(start.id, 0, []);
  const deepest = Math.max(0, ...depth.values());
  for (const s of steps) if (!depth.has(s.id)) depth.set(s.id, deepest + 1);
  const at = new Map<string, { x: number; y: number }>();
  for (let d = 0; d <= deepest + 1; d++) {
    const row = steps.filter((s) => depth.get(s.id) === d);
    const want = row.map((s) => {
      const from = links.filter((l) => l.to === s.id && at.has(l.from));
      return from.length ? from.reduce((sum, l) => sum + at.get(l.from)!.x + (l.when === "yes" ? -COL / 2 : l.when === "no" ? COL / 2 : 0), 0) / from.length : 0;
    });
    const order = row.map((s, i) => ({ s, want: want[i]! })).sort((a, b) => a.want - b.want);
    // kept apart, and then moved back together over where they wanted to be
    let last = -Infinity;
    const xs = order.map((o) => (last = Math.max(o.want, last + COL)));
    const drift = order.reduce((sum, o, i) => sum + xs[i]! - o.want, 0) / Math.max(1, order.length);
    order.forEach((o, i) => at.set(o.s.id, { x: Math.round((xs[i]! - drift) / 4) * 4, y: d * LINE }));
  }
  return at;
}

/**
 * Steps and the ways between them, with one thing going through. Change it to see where it would go.
 */
export function Workflow({
  label,
  steps: stepsProp,
  defaultSteps,
  onStepsChange,
  links: linksProp,
  defaultLinks,
  onLinksChange,
  fields,
  sample: sampleProp,
  defaultSample,
  onSampleChange,
  thing = "one",
  height: tallest = 440,
  locale = "en-GB",
  className,
  ...props
}: WorkflowProps) {
  const still = useStill();
  const help = useId();
  const [ownSteps, setOwnSteps] = useState<WorkflowStep[]>(defaultSteps ?? []);
  const [ownLinks, setOwnLinks] = useState<WorkflowLink[]>(defaultLinks ?? []);
  const [ownSample, setOwnSample] = useState<WorkflowSample>(defaultSample ?? {});
  const steps = stepsProp ?? ownSteps;
  const links = linksProp ?? ownLinks;
  const given = sampleProp ?? ownSample;
  const sample: WorkflowSample = Object.fromEntries(fields.map((f) => [f.id, given[f.id] ?? (f.kind === "number" ? f.min : f.options[0]!)]));
  const change = (id: string, value: number | string) => {
    const next = { ...sample, [id]: value };
    if (sampleProp === undefined) setOwnSample(next);
    onSampleChange?.(next);
  };
  const byId = useMemo(() => new Map(steps.map((s) => [s.id, s])), [steps]);
  const say = (field: string, value: number | string) => {
    const f = fields.find((f) => f.id === field);
    return typeof value === "number" ? new Intl.NumberFormat(locale, (f?.kind === "number" ? (f.format ?? { maximumFractionDigits: 1 }) : {}) as Intl.NumberFormatOptions).format(value) : value;
  };

  /* ---- where it goes ---- */
  const passes = (t: WorkflowTest | undefined, s: WorkflowSample) => {
    if (!t) return true;
    const v = s[t.field];
    return t.is === "over" ? Number(v) > Number(t.value) : t.is === "under" ? Number(v) < Number(t.value) : t.is === "equal" ? v === t.value : v !== t.value;
  };
  const follow = (s: WorkflowSample) => {
    const way: { step: WorkflowStep; link?: WorkflowLink }[] = [];
    let step: WorkflowStep | undefined = steps.find((x) => x.kind === "start") ?? steps[0];
    while (step && way.length <= steps.length && !way.some((w) => w.step.id === step!.id)) {
      const port: Port = step.kind === "choice" ? (passes(step.test, s) ? "yes" : "no") : undefined;
      const link: WorkflowLink | undefined = links.find((l) => l.from === step!.id && (port ? l.when === port : true));
      way.push({ step, link });
      step = link ? byId.get(link.to) : undefined;
    }
    return way;
  };
  const way = follow(sample);
  const on = new Set(way.map((w) => w.step.id));
  const taken = new Set(way.map((w) => w.link).filter(Boolean));
  const last = way[way.length - 1]?.step;
  const stuck = !!last && last.kind !== "end";
  const key = (w: typeof way) => w.map((x) => x.step.id).join(">");

  /** For a number: every stretch of it that goes the same way, with the rest as it is. */
  const zonesOf = (f: Extract<WorkflowField, { kind: "number" }>) => {
    const by = f.step ?? (f.max - f.min) / 100;
    const out: { from: number; to: number; turn: number; key: string; end: string }[] = [];
    const count = Math.min(400, Math.round((f.max - f.min) / by));
    for (let i = 0; i <= count; i++) {
      const v = Number((f.min + ((f.max - f.min) * i) / count).toPrecision(10));
      const w = follow({ ...sample, [f.id]: v });
      const k = key(w);
      const z = out[out.length - 1];
      if (z?.key === k) z.to = v;
      else {
        // the figure to print is the one in the question, not the first step past it
        const asked = steps.map((s) => (s.test?.field === f.id ? Number(s.test.value) : NaN)).find((t) => z && t >= z.to && t <= v);
        out.push({ from: v, to: v, turn: asked ?? v, key: k, end: w[w.length - 1]?.step.label ?? "" });
      }
    }
    return out;
  };
  const zones = new Map(fields.map((f) => [f.id, f.kind === "number" ? zonesOf(f) : []]));
  /** The nearest place where it would turn. */
  const turn = fields
    .flatMap((f) => {
      if (f.kind !== "number") return [];
      const all = zones.get(f.id)!;
      const v = Number(sample[f.id]);
      const here = all.findIndex((z) => v >= z.from && v <= z.to);
      const [a, b] = [all[here - 1], all[here + 1]];
      return [a && { f, at: a.to, end: a.end, far: (v - a.to) / (f.max - f.min), word: "At" }, b && { f, at: b.from, end: b.end, far: (b.from - v) / (f.max - f.min), word: "From" }].filter((x) => !!x);
    })
    .filter((t) => t.end !== last?.label)
    .sort((a, b) => a.far - b.far)[0];
  const words = !last ? "" : stuck ? `This ${thing} stops at “${last.label}”. Nothing leads on from there.` : `This ${thing} ends at “${last.label}”.${turn ? ` ${turn.word} ${say(turn.f.id, turn.at)} it would be “${turn.end}”.` : ""}`;

  /* ---- where everything stands ---- */
  const auto = useMemo(() => stand(steps, links), [steps, links]);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const spots = useMemo(
    () => new Map(steps.map((s) => [s.id, drag?.id === s.id ? [drag.x, drag.y] : [s.x ?? auto.get(s.id)!.x, s.y ?? auto.get(s.id)!.y]])),
    [steps, auto, drag],
  );
  const live = useGlideMap(spots, { still: still || drag !== null, spring: MOVE });
  const at = (id: string) => live.get(id) ?? spots.get(id) ?? [0, 0];
  const place = (id: string, x: number, y: number) => {
    // every step keeps the place it has, so that moving one never moves the rest
    const next = steps.map((s) => ({ ...s, x: s.id === id ? x : spots.get(s.id)![0]!, y: s.id === id ? y : spots.get(s.id)![1]! }));
    if (stepsProp === undefined) setOwnSteps(next);
    onStepsChange?.(next);
  };

  /* ---- looking at it: moved, and nearer or further ---- */
  const [frame, w] = useWidth<HTMLDivElement>();
  const [view, setView] = useState<{ x: number; y: number; k: number } | null>(null);
  // narrow, a small drawing in a tall frame is mostly nothing: the frame comes down to it
  const deep = Math.max(...[...auto.values()].map((s) => s.y), 0) + HIGH;
  const broad = Math.max(...[...auto.values()].map((s) => s.x), 0) - Math.min(...[...auto.values()].map((s) => s.x), 0) + WIDE;
  /** What the buttons in the corner take up: nothing is drawn under them until somebody moves the view. */
  const foot = w < 420 ? 60 : 44;
  const height = w ? clamp(Math.ceil(deep * clamp((w - 32) / broad, 0.55, 1)) + foot + 32, 180, tallest) : tallest;
  const fit = (): { x: number; y: number; k: number } => {
    const all = [...spots.values()];
    const [x0, x1] = [Math.min(...all.map((s) => s[0]!)) - WIDE / 2, Math.max(...all.map((s) => s[0]!)) + WIDE / 2];
    const [y0, y1] = [Math.min(...all.map((s) => s[1]!)), Math.max(...all.map((s) => s[1]!)) + HIGH];
    const k = clamp(Math.min((w - 32) / (x1 - x0), (height - foot - 24) / (y1 - y0)), 0.55, 1);
    const wide = (x1 - x0) * k;
    // too wide to see at once: then at least the way through is in the middle
    const along = way.map((s) => spots.get(s.step.id)![0]!);
    const middle = wide > w - 12 ? (Math.min(...along) + Math.max(...along)) / 2 : (x0 + x1) / 2;
    return { x: w / 2 - middle * k, y: (y1 - y0) * k > height ? 20 : Math.max(16, (height - foot - (y1 - y0) * k) / 2) - y0 * k, k };
  };
  useLayoutEffect(() => {
    if (w && steps.length) setView(fit());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, height]);
  /** Once somebody has moved the view themselves, it is left where they put it. */
  const touched = useRef(false);
  const v = view ?? { x: w / 2, y: 20, k: 1 };
  const zoom = (by: number, cx = w / 2, cy = height / 2) => {
    touched.current = true;
    setView((o) => {
      const from = o ?? v;
      const k = clamp(from.k * by, 0.4, 1.6);
      return { k, x: cx - ((cx - from.x) / from.k) * k, y: cy - ((cy - from.y) / from.k) * k };
    });
  };
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const el = frame.current;
    // only with ctrl or cmd, or a pinch: a plain wheel is for the page
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const box = el!.getBoundingClientRect();
      zoomRef.current(Math.exp(-e.deltaY / 260), e.clientX - box.left, e.clientY - box.top);
    };
    el?.addEventListener("wheel", wheel, { passive: false });
    return () => el?.removeEventListener("wheel", wheel);
  }, [frame]);

  /* ---- joining one step to another ---- */
  const [joining, setJoining] = useState<{ from: string; port: Port; x?: number; y?: number } | null>(null);
  const join = (to: string) => {
    if (!joining || joining.from === to) return setJoining(null);
    const next = [...links.filter((l) => !(l.from === joining.from && l.when === joining.port)), { from: joining.from, to, ...(joining.port ? { when: joining.port } : {}) }];
    if (linksProp === undefined) setOwnLinks(next);
    onLinksChange?.(next);
    setJoining(null);
  };
  const hand = useRef<{ kind: "pan" | "step" | "join"; x: number; y: number; from: [number, number]; id?: string; moved: boolean } | null>(null);
  const toCanvas = (cx: number, cy: number): [number, number] => {
    const box = frame.current!.getBoundingClientRect();
    return [(cx - box.left - v.x) / v.k, (cy - box.top - v.y) / v.k];
  };
  const portX = (port: Port) => (port === "yes" ? -WIDE / 4 : port === "no" ? WIDE / 4 : 0);
  const line = (from: string, port: Port, x1: number, y1: number) => {
    const [fx, fy] = at(from) as [number, number];
    const [x0, y0] = [fx + portX(port), fy + HIGH];
    if (y1 < y0 + 14) {
      // back up the page, round the outside
      const side = Math.max(x0, x1) + WIDE / 2 + 18;
      return `M${x0} ${y0}V${y0 + 8}Q${x0} ${y0 + 16} ${x0 + 8} ${y0 + 16}H${side - 8}Q${side} ${y0 + 16} ${side} ${y0 + 8}V${y1 - 8}Q${side} ${y1 - 16} ${side - 8} ${y1 - 16}H${x1 + 8}Q${x1} ${y1 - 16} ${x1} ${y1 - 8}V${y1}`;
    }
    const mid = y1 - Math.min(22, (y1 - y0) / 2);
    const r = Math.min(8, Math.abs(x1 - x0) / 2, (y1 - y0) / 2);
    const s = Math.sign(x1 - x0);
    return `M${x0} ${y0}V${mid - r}Q${x0} ${mid} ${x0 + s * r} ${mid}H${x1 - s * r}Q${x1} ${mid} ${x1} ${mid + r}V${y1}`;
  };

  /* ---- the thing itself, going through once each time it changes ---- */
  const route = key(way);
  const dot = useRef<SVGCircleElement>(null);
  const paths = useRef(new Map<string, SVGPathElement>());
  const [settled, setSettled] = useState(false);
  // where it doesn't all fit, the view goes along with the way
  useEffect(() => {
    if (!view || touched.current) return;
    const to = fit();
    if (Math.abs(to.x - view.x) < 1 && Math.abs(to.y - view.y) < 1) return;
    if (still) return setView(to);
    const run = animate(0, 1, { ...MOVE, onUpdate: (t) => setView({ k: to.k, x: view.x + (to.x - view.x) * t, y: view.y + (to.y - view.y) * t }) });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);
  useEffect(() => {
    setSettled(false);
    if (still || !view) return;
    let run: { stop: () => void } | undefined;
    const wait = window.setTimeout(() => {
      const list = way.flatMap((s) => (s.link ? [paths.current.get(`${s.link.from}.${s.link.when ?? ""}`)] : [])).filter((p): p is SVGPathElement => !!p);
      const lengths = list.map((p) => p.getTotalLength());
      const total = lengths.reduce((a, b) => a + b, 0);
      if (!total) return;
      run = animate(0, total, {
        duration: clamp(total / 420, 0.5, 1.6),
        ease: [0.4, 0, 0.2, 1],
        onUpdate: (d) => {
          let i = 0;
          while (i < list.length - 1 && d > lengths[i]!) d -= lengths[i++]!;
          const p = list[i]!.getPointAtLength(Math.min(d, lengths[i]!));
          dot.current?.setAttribute("transform", `translate(${p.x} ${p.y})`);
          dot.current?.setAttribute("data-on", "");
        },
        onComplete: () => {
          dot.current?.removeAttribute("data-on");
          setSettled(true);
        },
      });
    }, 260);
    return () => {
      window.clearTimeout(wait);
      run?.stop();
      dot.current?.removeAttribute("data-on");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, still, view === null]);

  const question = (s: WorkflowStep) => {
    if (!s.test) return s.note;
    const value = sample[s.test.field] ?? "";
    return on.has(s.id) ? `${say(s.test.field, value)}, so ${passes(s.test, sample) ? "yes" : "no"}` : (s.note ?? fields.find((f) => f.id === s.test!.field)?.label);
  };
  const order = [...steps].sort((a, b) => spots.get(a.id)![1]! - spots.get(b.id)![1]! || spots.get(a.id)![0]! - spots.get(b.id)![0]!);

  return (
    <section data-slot="moon-workflow" aria-label={label} className={cn("moon-plot moon-workflow min-w-0", className)} {...props}>
      <div className="moon-workflow-body">
        <div className="moon-workflow-try">
          {fields.map((f) =>
            f.kind === "number" ? (
              <Amount key={f.id} field={f} value={Number(sample[f.id])} zones={zones.get(f.id)!} say={(n) => say(f.id, n)} onChange={(n) => change(f.id, n)} />
            ) : (
              <fieldset key={f.id} className="moon-workflow-field">
                <legend>{f.label}</legend>
                <div className="moon-workflow-options">
                  {f.options.map((o) => (
                    <label key={o}>
                      <input type="radio" name={`${help}-${f.id}`} checked={sample[f.id] === o} onChange={() => change(f.id, o)} />
                      <span>{o}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ),
          )}
          <p className="moon-workflow-words" aria-live="polite">
            {words}
          </p>
        </div>
        <div
          ref={frame}
          dir="ltr"
          className="moon-workflow-canvas"
          data-joining={joining ? "" : undefined}
          style={{ height, backgroundPosition: `${v.x}px ${v.y}px`, backgroundSize: `${22 * v.k}px ${22 * v.k}px` }}
          onPointerDown={(e) => {
            if (e.button !== 0 || e.target !== e.currentTarget) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setJoining(null);
            touched.current = true;
            hand.current = { kind: "pan", x: e.clientX, y: e.clientY, from: [v.x, v.y], moved: false };
          }}
          onPointerMove={(e) => {
            const h = hand.current;
            if (h?.kind === "pan") setView({ k: v.k, x: h.from[0] + e.clientX - h.x, y: h.from[1] + e.clientY - h.y });
          }}
          onPointerUp={() => hand.current?.kind === "pan" && (hand.current = null)}
          onPointerCancel={() => (hand.current = null)}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !joining) return;
            e.preventDefault();
            setJoining(null);
          }}
        >
          {!steps.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">No steps yet</p>}
          <div className="moon-workflow-sheet" style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.k})`, visibility: view ? undefined : "hidden" }}>
            <svg className="absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden focusable="false">
              {[...links]
                .sort((a, b) => Number(taken.has(a)) - Number(taken.has(b)))
                .map((l) => {
                  if (!byId.has(l.from) || !byId.has(l.to)) return null;
                  const [x, y] = at(l.to) as [number, number];
                  const id = `${l.from}.${l.when ?? ""}`;
                  return (
                    <path
                      key={id}
                      ref={(el) => {
                        if (el) paths.current.set(id, el);
                        else paths.current.delete(id);
                      }}
                      className="moon-workflow-link"
                      data-on={taken.has(l) || undefined}
                      d={line(l.from, l.when, x, y - 1)}
                    />
                  );
                })}
              {joining?.x !== undefined && <path className="moon-workflow-link" data-new="" d={line(joining.from, joining.port, joining.x, joining.y!)} />}
              <circle ref={dot} className="moon-workflow-dot" r={5} />
            </svg>
            {order.map((s) => {
              const [x, y] = at(s.id) as [number, number];
              const Mark = marks[s.kind];
              const ports: Port[] = s.kind === "end" ? [] : s.kind === "choice" ? ["yes", "no"] : [undefined];
              return (
                <div key={s.id} className="moon-workflow-step" data-step={s.id} data-kind={s.kind} data-on={on.has(s.id) || undefined} data-end={(last?.id === s.id && (settled || still)) || undefined} data-held={drag?.id === s.id || undefined} style={{ transform: `translate(${(x - WIDE / 2).toFixed(1)}px, ${y.toFixed(1)}px)` }}>
                  <button
                    type="button"
                    className="moon-workflow-card"
                    aria-describedby={help}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      hand.current = { kind: "step", id: s.id, x: e.clientX, y: e.clientY, from: [x, y], moved: false };
                    }}
                    onPointerMove={(e) => {
                      const h = hand.current;
                      if (h?.kind !== "step" || h.id !== s.id) return;
                      if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
                      h.moved = true;
                      setDrag({ id: s.id, x: h.from[0] + (e.clientX - h.x) / v.k, y: h.from[1] + (e.clientY - h.y) / v.k });
                    }}
                    onPointerUp={(e) => {
                      const h = hand.current;
                      if (h?.kind === "step" && h.moved) place(s.id, Math.round((h.from[0] + (e.clientX - h.x) / v.k) / 4) * 4, Math.round((h.from[1] + (e.clientY - h.y) / v.k) / 4) * 4);
                      setDrag(null);
                      // its own and no other: on a busy machine the next press can come first
                      window.setTimeout(() => hand.current === h && (hand.current = null), 0);
                    }}
                    onPointerCancel={() => {
                      hand.current = null;
                      setDrag(null);
                    }}
                    onKeyDown={(e) => {
                      const by = { ArrowUp: [0, -8], ArrowDown: [0, 8], ArrowLeft: [-8, 0], ArrowRight: [8, 0] }[e.key];
                      if (!by) return;
                      e.preventDefault();
                      place(s.id, spots.get(s.id)![0]! + by[0]!, spots.get(s.id)![1]! + by[1]!);
                    }}
                    onClick={() => !hand.current?.moved && joining && join(s.id)}
                  >
                    <span aria-hidden className="moon-workflow-mark">
                      {s.icon ?? <Mark />}
                    </span>
                    <span className="min-w-0">
                      <span className="moon-workflow-label">{s.label}</span>
                      {(s.test || s.note) && <span className="moon-workflow-note">{question(s)}</span>}
                    </span>
                    {joining && joining.from !== s.id && <span className="sr-only">, join it here</span>}
                  </button>
                  {ports.map((port) => (
                    <button
                      key={port ?? "next"}
                      type="button"
                      className="moon-workflow-port"
                      data-port={port}
                      data-on={(on.has(s.id) && (!port || passes(s.test, sample) === (port === "yes"))) || undefined}
                      data-open={!links.some((l) => l.from === s.id && l.when === port) || undefined}
                      aria-pressed={joining?.from === s.id && joining.port === port}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        hand.current = { kind: "join", id: s.id, x: e.clientX, y: e.clientY, from: [0, 0], moved: false };
                      }}
                      onPointerMove={(e) => {
                        const h = hand.current;
                        if (h?.kind !== "join" || h.id !== s.id) return;
                        if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
                        h.moved = true;
                        const [cx, cy] = toCanvas(e.clientX, e.clientY);
                        setJoining({ from: s.id, port, x: cx, y: cy });
                      }}
                      onPointerUp={(e) => {
                        const h = hand.current;
                        if (h?.kind === "join" && h.moved) {
                          const to = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest<HTMLElement>("[data-step]")?.dataset.step).find((id) => id && id !== s.id);
                          if (to) join(to);
                          else setJoining(null);
                        }
                        // its own and no other: on a busy machine the next press can come first
                        window.setTimeout(() => hand.current === h && (hand.current = null), 0);
                      }}
                      onPointerCancel={() => {
                        hand.current = null;
                        setJoining(null);
                      }}
                      onClick={() => {
                        if (hand.current?.moved) return;
                        setJoining((j) => (j?.from === s.id && j.port === port ? null : { from: s.id, port }));
                      }}
                    >
                      {port && <span className="moon-workflow-answer">{port === "yes" ? "Yes" : "No"}</span>}
                      <span className="sr-only">
                        {port ? ", " : ""}where {s.label} leads: {byId.get(links.find((l) => l.from === s.id && l.when === port)?.to ?? "")?.label ?? "nowhere"}. Press, then press another step
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          {steps.length > 0 && (
            <div className="moon-workflow-tools" role="group" aria-label="View">
              <button type="button" aria-label="Further away" onClick={() => zoom(1 / 1.2)}>
                <Minus aria-hidden />
              </button>
              <button type="button" aria-label="Nearer" onClick={() => zoom(1.2)}>
                <Plus aria-hidden />
              </button>
              <button type="button" aria-label="All of it" onClick={() => {
                  touched.current = false;
                  setView(fit());
                }}
              >
                <Maximize aria-hidden />
              </button>
            </div>
          )}
          {joining && joining.x === undefined && <p className="moon-workflow-hint">Now press the step it should lead to</p>}
        </div>
      </div>
      <p id={help} hidden>
        Arrow keys move it.
      </p>
    </section>
  );
}

/** An amount, on a strip of the ways it could go. */
function Amount({ field, value, zones, say, onChange }: { field: Extract<WorkflowField, { kind: "number" }>; value: number; zones: { from: number; to: number; turn: number; key: string; end: string }[]; say: (n: number) => string; onChange: (n: number) => void }) {
  const id = useId();
  const by = field.step ?? (field.max - field.min) / 100;
  const span = field.max - field.min || 1;
  return (
    <div className="moon-workflow-field">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id}>{field.label}</label>
        <output htmlFor={id}>{say(value)}</output>
      </div>
      <div className="moon-workflow-amount" dir="ltr">
        {zones.map((z, i) => {
          const to = zones[i + 1]?.turn ?? field.max;
          return <i key={z.from} aria-hidden data-on={(value >= z.from && value <= z.to) || undefined} style={{ flexGrow: Math.max(0.001, (to - (i ? z.turn : field.min)) / span) }} />;
        })}
        <b aria-hidden style={{ left: `${((value - field.min) / span) * 100}%` }} />
        <input id={id} type="range" min={field.min} max={field.max} step={by} value={value} aria-valuetext={say(value)} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
      <div aria-hidden className="moon-workflow-turns" dir="ltr">
        {zones.slice(1).map((z, i, all) => {
          const at = ((z.turn - field.min) / span) * 100;
          // two that would print over each other: the later one gives way
          if (i && at - ((all[i - 1]!.turn - field.min) / span) * 100 < 20) return null;
          return (
            <span key={z.from} style={{ left: `${clamp(at, 8, 92)}%` }}>
              {say(z.turn)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
