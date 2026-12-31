"use client";

import { Check } from "lucide-react";
import { useInView } from "motion/react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { clamp, PlotTable, thin, useGlide, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./gantt.css";

/*
 * Gantt chart you can push.
 *
 * What matters in a plan is what happens when something is late. So the time to spare is
 * drawn behind each bar, and the bars are solid things: push one later and it uses up its
 * own spare time first, and only then meets the next one and shoves it along, and the one
 * after that, until the finish line moves. Pull it back in the same go and they come back.
 *
 * Colour says which bars matter. The strong ones have nothing to spare, so if one slips
 * the end slips; a pale one turns strong as soon as its room is gone.
 *
 * Days are calendar days. A task can't start before what it waits for has ended.
 */

export type GanttTask = {
  id: string;
  label: string;
  /** The first day, as "2027-01-05". */
  start: string;
  /** How many days it takes. 0 is a moment, drawn as a diamond. */
  days: number;
  /** The ids of what must be finished first. */
  after?: string[];
  /** How much of it is done, from 0 to 1. A finished task can't be pushed. */
  done?: number;
};

export type GanttProps = Omit<React.ComponentProps<"figure">, "children"> & {
  /** In the order they should stand, top to bottom. Controlled. */
  tasks?: GanttTask[];
  defaultTasks?: GanttTask[];
  onTasksChange?: (tasks: GanttTask[]) => void;
  /** What was agreed. Drawn faintly behind what has moved. The first tasks given, if left out. */
  plan?: GanttTask[];
  /** Names the chart for assistive technology. */
  label: string;
  /** Marks today, as "2027-01-07". */
  today?: string;
  locale?: string;
  /** The line under the chart before anything has moved. false hides the row. */
  hint?: React.ReactNode | false;
};

const MS = 86_400_000;
const BAR = 22;
const HEAD = 26;
const SETTLE = { type: "spring", stiffness: 260, damping: 30 } as const;
const dayOf = (iso: string) => Math.round(Date.parse(`${iso}T00:00Z`) / MS);
const isoOf = (day: number) => new Date(day * MS).toISOString().slice(0, 10);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

type Slot = { start: number; days: number };

/** The order in which each task comes after everything it waits for. */
function inOrder(tasks: GanttTask[]) {
  const at = new Map(tasks.map((t, i) => [t.id, i]));
  const out: number[] = [];
  const state = tasks.map(() => 0);
  const visit = (i: number) => {
    if (state[i]) return; // done, or a loop in the data: either way, once is enough
    state[i] = 1;
    for (const id of tasks[i]!.after ?? []) if (at.has(id)) visit(at.get(id)!);
    out.push(i);
  };
  tasks.forEach((_, i) => visit(i));
  return { order: out, before: tasks.map((t) => (t.after ?? []).flatMap((id) => (at.has(id) ? [at.get(id)!] : []))) };
}

/**
 * A plan in bars. Drag a bar to move it, or its end to make it longer; what waits for it is pushed.
 */
export function Gantt({
  tasks: tasksProp,
  defaultTasks,
  onTasksChange,
  plan: planProp,
  label,
  today,
  locale = "en-GB",
  hint = "Strong bars can’t slip without moving the end. Push one and see.",
  className,
  ...props
}: GanttProps) {
  const still = useStill();
  const help = useId();
  const figure = useRef<HTMLElement>(null);
  const holds = useKeepFocus<HTMLElement>(undefined, figure);
  const seen = useInView(figure, { once: true, amount: 0.25 });
  const [stage, w] = useWidth<HTMLDivElement>();
  const [own, setOwn] = useState<GanttTask[]>(defaultTasks ?? []);
  const tasks = tasksProp ?? own;
  const [first] = useState(tasks);
  const plan = planProp ?? first;
  const planned = useMemo(() => new Map(plan.map((t) => [t.id, { start: dayOf(t.start), days: t.days }])), [plan]);
  const { order, before } = useMemo(() => inOrder(tasks), [tasks]);
  const committed = useMemo<Slot[]>(() => tasks.map((t) => ({ start: dayOf(t.start), days: Math.max(0, t.days) })), [tasks]);
  const date = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }), [locale]);
  const say = (day: number) => date.format(day * MS);

  /** Moves everything that has to move. Nothing is ever pulled earlier. */
  const push = (from: Slot[]) => {
    const next = from.map((s) => ({ ...s }));
    for (const i of order) for (const b of before[i]!) next[i]!.start = Math.max(next[i]!.start, next[b]!.start + next[b]!.days);
    return next;
  };
  const endOf = (list: Slot[]) => Math.max(...list.map((s) => s.start + s.days));

  /* ---- what is being pushed ---- */
  const [drag, setDrag] = useState<{ i: number; edge: boolean; by: number } | null>(null);
  const moveBy = (i: number, edge: boolean, by: number) => {
    const next = committed.map((s) => ({ ...s }));
    const s = next[i]!;
    if (edge) s.days = Math.max(1, s.days + by);
    else s.start = Math.max(s.start + by, ...before[i]!.map((b) => next[b]!.start + next[b]!.days));
    return push(next);
  };
  const live = drag ? moveBy(drag.i, drag.edge, drag.by) : committed;
  const commit = (next: Slot[]) => {
    const list = tasks.map((t, i) => ({ ...t, start: isoOf(Math.round(next[i]!.start)), days: Math.round(next[i]!.days) }));
    if (list.every((t, i) => t.start === tasks[i]!.start && t.days === tasks[i]!.days)) return;
    if (tasksProp === undefined) setOwn(list);
    onTasksChange?.(list);
  };

  /* ---- room to spare: before the next bar, and before the end ---- */
  const finish = tasks.length ? endOf(live) : 0;
  const plannedFinish = plan.length ? Math.max(...plan.map((t) => dayOf(t.start) + t.days)) : finish;
  const spare = useMemo(() => {
    const latest = live.map(() => finish);
    for (const i of [...order].reverse()) for (const b of before[i]!) latest[b] = Math.min(latest[b]!, latest[i]! - live[i]!.days);
    return live.map((s, i) => Math.max(0, latest[i]! - s.start - s.days));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, order, before, finish]);
  const nextStart = useMemo(() => {
    const out = live.map(() => Infinity);
    live.forEach((s, i) => before[i]!.forEach((b) => (out[b] = Math.min(out[b]!, s.start))));
    return out;
  }, [live, before]);

  /* ---- the sheet ---- */
  const tight = w < 520;
  const side = tight ? 0 : clamp(w * 0.24, 120, 190);
  const row = tight ? 48 : 36;
  const drop = tight ? 21 : (row - BAR) / 2;
  const from = Math.min(...plan.map((t) => dayOf(t.start)), ...committed.map((s) => s.start), ...(today ? [dayOf(today)] : [])) - 1;
  const reach = Math.max(plannedFinish, tasks.length ? endOf(committed) : 0);
  const room = Math.max(4, Math.round((reach - from) * 0.16));
  const [sheet = 1] = useGlide([reach + room - from], { still });
  const unit = (w - side) / sheet;
  const x = (day: number) => side + (day - from) * unit;
  const placed = useGlide(
    live.flatMap((s) => [s.start, s.days]).concat(finish),
    { still: still || drag !== null, spring: SETTLE },
  );
  const slot = (i: number): Slot => ({ start: placed[i * 2] ?? live[i]!.start, days: placed[i * 2 + 1] ?? live[i]!.days });
  const finishNow = placed[placed.length - 1] ?? finish;
  const height = HEAD + tasks.length * row + 6;
  const top = (i: number) => HEAD + i * row + drop;

  const mondays: number[] = [];
  for (let d = from; d < from + sheet; d++) if ((d + 4) % 7 === 1) mondays.push(d);
  /** The tag with the last day stops at the edge, and the dates make way for where it is. */
  const tag = Math.min(x(finishNow), w - 33);
  const weeks = thin(mondays, w - side, 62).filter((d) => x(d) < w - 24 && Math.abs(x(d) - tag) > 58 && (!today || Math.abs(x(d) - x(dayOf(today))) > 42));

  /* ---- in words ---- */
  const late = Math.round(finish) - plannedFinish;
  const lastTask = tasks[live.findIndex((s) => s.start + s.days === finish)]?.label ?? "The end";
  const pushed = tasks.filter((t, i) => planned.has(t.id) && Math.round(live[i]!.start) > planned.get(t.id)!.start).length;
  const changed = tasks.some((t, i) => {
    const was = planned.get(t.id);
    return was && (Math.round(live[i]!.start) !== was.start || Math.round(live[i]!.days) !== was.days);
  });
  const news = !changed
    ? ""
    : late > 0
      ? `${lastTask} moves ${plural(late, "day")}, to ${say(Math.round(finish) - 1)}.${pushed > 1 ? ` ${plural(pushed, "task")} have moved.` : ""}`
      : late < 0
        ? `${lastTask} comes ${plural(-late, "day")} sooner, on ${say(Math.round(finish) - 1)}.`
        : `The end doesn’t move${pushed ? `, though ${plural(pushed, "task")} ${pushed === 1 ? "has" : "have"}` : ""}.`;
  const describe = (i: number) => {
    const s = live[i]!;
    const start = Math.round(s.start);
    const days = Math.round(s.days);
    const left = Math.round(spare[i]!);
    return `${days > 1 ? `${say(start)} to ${say(start + days - 1)}, ${plural(days, "day")}` : say(start)}. ${tasks[i]!.done === 1 ? "Done." : left ? `${plural(left, "day")} to spare.` : "Nothing to spare."} ${news}`;
  };

  const bars = useRef(new Map<number, HTMLDivElement>());
  const grab = useRef<{ x: number; unit: number } | null>(null);
  const pulledTo = (clientX: number, i: number) => {
    const s = committed[i]!;
    return Math.min((clientX - grab.current!.x) / grab.current!.unit, from + sheet - s.start - s.days);
  };
  const hold = (i: number, edge: boolean) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 || tasks[i]!.done === 1) return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      grab.current = { x: e.clientX, unit };
      setDrag({ i, edge, by: 0 });
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (grab.current) setDrag({ i, edge, by: pulledTo(e.clientX, i) });
    },
    onPointerUp: (e: React.PointerEvent) => {
      // from where it was let go, not from the last move that was drawn
      if (grab.current) commit(moveBy(i, edge, Math.round(pulledTo(e.clientX, i))));
      grab.current = null;
      setDrag(null);
    },
    onPointerCancel: () => {
      grab.current = null;
      setDrag(null);
    },
  });
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const other = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === "Escape" && drag) {
      e.preventDefault();
      grab.current = null;
      return setDrag(null);
    }
    if (other) {
      e.preventDefault();
      bars.current.get(clamp(i + other, 0, tasks.length - 1))?.focus();
    } else if (way) {
      e.preventDefault();
      if (tasks[i]!.done !== 1) commit(moveBy(i, e.shiftKey, way));
    }
  };

  const table = useMemo(
    () => tasks.map((t) => [t.label, date.format(dayOf(t.start) * MS), String(t.days), (t.after ?? []).map((id) => tasks.find((o) => o.id === id)?.label ?? id).join(", ") || "nothing", `${Math.round((t.done ?? 0) * 100)}%`]),
    [tasks, date],
  );

  return (
    <figure ref={holds} data-slot="moon-gantt" data-seen={seen || undefined} className={cn("moon-plot moon-gantt m-0 min-w-0", className)} aria-label={label} {...props}>
      <div ref={stage} dir="ltr" className="moon-gantt-stage" data-pushing={drag ? "" : undefined} style={{ height: tasks.length ? height : 160 }}>
        {!tasks.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nothing planned yet</p>}
        {w > 0 && tasks.length > 0 && (
          <>
            <svg className="absolute inset-0 block" width={w} height={height} aria-hidden focusable="false">
              {mondays.map((d) => (
                <g key={d}>
                  {unit > 5 && <rect className="moon-gantt-weekend" x={x(d - 2)} y={HEAD} width={Math.max(0, unit * 2)} height={height - HEAD} />}
                  <line className="moon-plot-grid" x1={Math.round(x(d)) + 0.5} x2={Math.round(x(d)) + 0.5} y1={HEAD} y2={height} />
                </g>
              ))}
              {side > 0 && <rect className="moon-gantt-side" x={0} y={HEAD} width={side} height={height - HEAD} />}
              {tasks.map((t, i) => (
                <line key={t.id} className="moon-plot-grid" x1={0} x2={w} y1={HEAD + i * row + 0.5} y2={HEAD + i * row + 0.5} />
              ))}
              {/* the finish: where it was agreed, and where it is now */}
              {late !== 0 && <line className="moon-gantt-agreed" x1={x(plannedFinish)} x2={x(plannedFinish)} y1={HEAD} y2={height} />}
              <line className="moon-gantt-finish" data-late={late > 0 || undefined} x1={x(finishNow)} x2={x(finishNow)} y1={HEAD - 4} y2={height} />
              {today && <line className="moon-gantt-today" x1={x(dayOf(today))} x2={x(dayOf(today))} y1={HEAD - 4} y2={height} />}
              {tasks.map((t, i) =>
                before[i]!.map((b) => {
                  const a = slot(b);
                  const s = slot(i);
                  const down = i > b;
                  const x0 = Math.max(x(a.start) + 3, x(a.start + a.days) - 7);
                  const y0 = down ? top(b) + BAR : top(b);
                  const y1 = top(i) + BAR / 2;
                  const x1 = x(s.start) - (t.days ? 1 : 8);
                  const r = Math.min(5, Math.max(0, x1 - x0));
                  const tied = spare[b]! < 0.5 && spare[i]! < 0.5 && s.start - a.start - a.days < 0.5;
                  return <path key={`${b}-${i}`} className="moon-gantt-link" data-tied={tied || undefined} d={`M${x0} ${y0}V${y1 - (down ? r : -r)}Q${x0} ${y1} ${x0 + r} ${y1}H${x1}`} />;
                }),
              )}
            </svg>
            {weeks.map((d) => (
              <span key={d} aria-hidden className="moon-plot-axis" style={{ transform: `translateX(${Math.round(x(d))}px) translateX(${x(d) < 22 ? "0%" : "-50%"})`, top: 3 }}>
                {say(d)}
              </span>
            ))}
            {today && (
              <span aria-hidden className="moon-plot-axis moon-gantt-now" style={{ transform: `translateX(${Math.round(x(dayOf(today)))}px) translateX(-50%)`, top: 3 }}>
                Today
              </span>
            )}
            <span aria-hidden className="moon-gantt-flag" data-late={late > 0 || undefined} style={{ transform: `translateX(calc(min(${Math.round(x(finishNow))}px, ${w - 1}px - 50%) - 50%))` }}>
              {say(Math.round(finishNow) - 1)}
              {late > 0 && ` +${late}`}
            </span>
            {tasks.map((t, i) => {
              const s = slot(i);
              const was = planned.get(t.id);
              const moved = was && (Math.abs(was.start - s.start) > 0.2 || Math.abs(was.days - s.days) > 0.2);
              const done = t.done === 1;
              const tied = spare[i]! < 0.5;
              const left = x(s.start);
              const wide = Math.max(t.days ? 6 : 0, s.days * unit - 1);
              const gap = Number.isFinite(nextStart[i]!) ? Math.max(0, (nextStart[i]! - live[i]!.start - live[i]!.days) * unit) : Math.max(0, (finish - live[i]!.start - live[i]!.days) * unit);
              const by = Math.round(live[i]!.start + live[i]!.days) - (was ? was.start + was.days : 0);
              const mine = drag?.i === i;
              return (
                <div key={t.id} className="contents">
                  <span className="moon-gantt-name" data-tight={tight || undefined} data-done={done || undefined} style={{ top: HEAD + i * row, left: 0, width: tight ? undefined : side - 12, height: tight ? 21 : row }}>
                    <span className={tight ? "truncate" : "line-clamp-2"}>{t.label}</span>
                  </span>
                  {moved && t.days > 0 && <i aria-hidden className="moon-gantt-was" style={{ transform: `translate(${x(was.start)}px, ${top(i)}px)`, width: was.days * unit - 1 }} />}
                  {gap > 2 && !done && <i aria-hidden className="moon-gantt-spare" style={{ transform: `translate(${left + wide + 1}px, ${top(i)}px)`, width: Math.max(0, gap - 2) }} />}
                  <div
                    ref={(el) => {
                      if (el) bars.current.set(i, el);
                      else bars.current.delete(i);
                    }}
                    role="slider"
                    tabIndex={0}
                    aria-label={t.label}
                    aria-describedby={help}
                    aria-disabled={done || undefined}
                    aria-valuemin={0}
                    aria-valuemax={Math.round(sheet)}
                    aria-valuenow={Math.round(live[i]!.start) - from}
                    aria-valuetext={describe(i)}
                    className="moon-gantt-bar"
                    data-point={t.days === 0 || undefined}
                    data-done={done || undefined}
                    data-tied={(tied && !done) || undefined}
                    data-held={mine || undefined}
                    style={{ transform: `translate(${left.toFixed(2)}px, ${top(i)}px)`, width: wide, "--i": i } as React.CSSProperties}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    {...hold(i, false)}
                  >
                    <span className="moon-gantt-ink">
                      {!!t.done && !done && <i style={{ width: `${t.done * 100}%` }} />}
                      {done && wide > 26 && <Check aria-hidden strokeWidth={2.5} />}
                    </span>
                    {!done && t.days > 0 && <span aria-hidden className="moon-gantt-edge" {...hold(i, true)} />}
                  </div>
                  {(mine || moved) && by !== 0 && !done && (
                    <span aria-hidden className="moon-gantt-by" data-late={(by > 0 && tied && late > 0) || undefined} style={{ transform: left + wide + (tight ? 26 : 56) > w ? `translate(calc(max(100%, ${Math.min(left, w) - 6}px) - 100%), ${top(i)}px)` : `translate(${left + wide + 7}px, ${top(i)}px)` }}>
                      {by > 0 ? "+" : "−"}
                      {tight ? Math.abs(by) : plural(Math.abs(by), "day")}
                    </span>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
      {hint !== false && tasks.length > 0 && (
        <div className="moon-gantt-foot">
          <p aria-live={drag ? "off" : "polite"}>{news || hint}</p>
          <button type="button" className="moon-gantt-back moon-target" data-shown={changed || undefined} tabIndex={changed ? 0 : -1} onClick={() => commit(tasks.map((t, i) => planned.get(t.id) ?? committed[i]!))}>
            Back to the plan
          </button>
        </div>
      )}
      <p id={help} hidden>
        Left and right arrows move it a day; with Shift they change how long it takes. Up and down go to the other tasks.
      </p>
      <PlotTable caption={label} head={["Task", "Starts", "Days", "Waits for", "Done"]} rows={table} />
    </figure>
  );
}
