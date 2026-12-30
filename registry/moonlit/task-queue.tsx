"use client";

import { Clock, GripVertical, Minus, Plus, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { readyAt, type QueueTask } from "./queue-times";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./task-queue.css";

/*
 * Task queue: work that has been handed over, by when it will be ready.
 *
 * It isn't numbered. Each task says the time it'll be done, and a line lies
 * across the list at the moment you'll be back: what's above it will be waiting
 * for you, and what's below won't. Carry something over the line and every time
 * changes with it, while it's still in the hand, so what has to give is seen
 * before it gives.
 */

export { readyAt, type QueueTask } from "./queue-times";

type Words = {
  title: string;
  ready: (n: number, of: number) => string;
  back: string;
  sooner: string;
  later: string;
  move: (label: string) => string;
  stop: (label: string) => string;
  at: (label: string, time: string) => string;
  working: string;
  asking: string;
  shift: (minutes: number) => string;
  empty: string;
};
const WORDS: Words = {
  title: "To do for you",
  ready: (n, of) => (n === of ? `All ${of} ready when you’re back` : `${n} of ${of} ready when you’re back`),
  back: "You’re back",
  sooner: "Back 15 minutes sooner",
  later: "Back 15 minutes later",
  move: (label) => `Move ${label}`,
  stop: (label) => `Stop ${label}`,
  at: (label, time) => `${label}, ready at ${time}`,
  working: "Working on it",
  asking: "Waiting for you",
  shift: (m) => (m > 0 ? `+${m} min` : `−${Math.abs(m)} min`),
  empty: "Nothing to do.",
};

/** The height of a row and of the line, as they are in the stylesheet. */
const ROW = 48;
const LINE = 40;

export type TaskQueueProps = Omit<React.ComponentProps<"section">, "children"> & {
  tasks: QueueTask[];
  /** The time now, in milliseconds since 1970. */
  now: number;
  /** When the person will be back. */
  back?: number;
  onBackChange?: (at: number) => void;
  onReorder?: (tasks: QueueTask[]) => void;
  onStop?: (id: string) => void;
  /** The zone the times are shown in: "Europe/London". Default: the reader's own. */
  timeZone?: string;
  words?: Partial<Words>;
};

/** Handed-over work in the order it'll be done, with a line where the person is back. */
export function TaskQueue({ tasks, now, back, onBackChange, onReorder, onStop, timeZone, words: wordsProp, className, ...props }: TaskQueueProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const clock = useMemo(() => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }), [timeZone]);
  const list = tasks.filter((t) => t.state !== "done");
  const [hold, setHold] = useState<{ id: string; from: number; to: number; y: number; start: number } | null>(null);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLUListElement>(null);

  // the order as it would be if it were let go of now
  const order = useMemo(() => {
    if (!hold) return list;
    const next = list.filter((t) => t.id !== hold.id);
    next.splice(hold.to, 0, list[hold.from]!);
    return next;
  }, [list, hold]);
  const was = readyAt(list, now);
  const times = readyAt(order, now);
  // one that's waiting for an answer won't be ready, however long they're away
  const inTime = order.filter((t) => times.has(t.id) && (back === undefined || times.get(t.id)! <= back)).length;
  const above = order.filter((t) => !times.has(t.id)).length + inTime;
  // what's being worked on stays where it is
  const locked = (t: QueueTask) => t.state === "working" || t.state === "asking";
  const first = list.findLastIndex(locked) + 1;
  const topOf = (i: number) => i * ROW + (back !== undefined && i >= above ? LINE : 0);
  const height = order.length * ROW + (back === undefined ? 0 : LINE);

  const move = (id: string, to: number) => {
    const from = list.findIndex((t) => t.id === id);
    const at = Math.min(list.length - 1, Math.max(first, to));
    if (at === from || !onReorder) return;
    const next = list.filter((t) => t.id !== id);
    next.splice(at, 0, list[from]!);
    onReorder([...tasks.filter((t) => t.state === "done"), ...next]);
    setSaid(words.at(list[from]!.label, clock.format(readyAt(next, now).get(id)!)));
  };

  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-queue" className={cn("moon-queue", className)} {...props}>
      <header className="moon-queue-head">
        <h3 id={`${uid}-title`}>{words.title}</h3>
        {back !== undefined && list.length > 0 && <span>{words.ready(inTime, order.length)}</span>}
      </header>
      {list.length === 0 ? (
        <p className="moon-queue-empty">{words.empty}</p>
      ) : (
        <div className="moon-queue-body" style={{ height }}>
          <ul ref={box} aria-labelledby={`${uid}-title`}>
            {list.map((t) => {
              const i = order.findIndex((o) => o.id === t.id);
              const held = hold?.id === t.id;
              const time = times.get(t.id);
              const shift = hold && time ? Math.round((time - was.get(t.id)!) / 60_000) : 0;
              const late = back !== undefined && time !== undefined && time > back;
              return (
                <li key={t.id} data-held={held || undefined} data-late={late || undefined} data-state={t.state ?? "waiting"} style={{ transform: `translateY(${held ? hold.y : topOf(i)}px)` }}>
                  {onReorder && !locked(t) ? (
                    <button
                      type="button"
                      className="moon-queue-grip moon-target"
                      aria-label={words.move(t.label)}
                      onPointerDown={(e) => {
                        if (e.button) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setHold({ id: t.id, from: i, to: i, y: topOf(i), start: e.clientY - topOf(i) });
                      }}
                      onPointerMove={(e) => {
                        if (!held) return;
                        const y = Math.min(height - ROW + 10, Math.max(first * ROW - 10, e.clientY - hold.start));
                        // the row it's nearest to, counting the line as it lies now
                        const rows = order.map((_, k) => topOf(k));
                        const to = rows.reduce((best, top, k) => (Math.abs(top - y) < Math.abs(rows[best]! - y) ? k : best), 0);
                        setHold({ ...hold, y, to: Math.max(first, to) });
                      }}
                      onPointerUp={() => {
                        if (held) move(t.id, hold.to);
                        setHold(null);
                      }}
                      onPointerCancel={() => setHold(null)}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                        e.preventDefault();
                        move(t.id, i + (e.key === "ArrowUp" ? -1 : 1));
                      }}
                    >
                      <GripVertical aria-hidden />
                    </button>
                  ) : (
                    <span aria-hidden className="moon-queue-grip">
                      <i />
                    </span>
                  )}
                  {t.icon && (
                    <span aria-hidden className="moon-queue-icon">
                      {t.icon}
                    </span>
                  )}
                  <span className="moon-queue-label">
                    <span dir="auto">{t.label}</span>
                    {locked(t) && <small>{t.state === "asking" ? words.asking : words.working}</small>}
                  </span>
                  <span className="moon-queue-time">
                    {shift !== 0 && <small data-later={shift > 0 || undefined}>{words.shift(shift)}</small>}
                    {time !== undefined && clock.format(time)}
                  </span>
                  {onStop && (
                    <button type="button" className="moon-queue-stop moon-target" aria-label={words.stop(t.label)} onClick={() => onStop(t.id)}>
                      <X aria-hidden />
                    </button>
                  )}
                  {t.state === "working" && <i aria-hidden className="moon-queue-done" style={{ width: `${(t.progress ?? 0) * 100}%` }} />}
                </li>
              );
            })}
          </ul>
          {back !== undefined && (
            <div className="moon-queue-back" style={{ transform: `translateY(${above * ROW}px)` }}>
              <span>
                <Clock aria-hidden />
                {words.back} <b>{clock.format(back)}</b>
                {onBackChange && (
                  <>
                    <button type="button" className="moon-target" aria-label={words.sooner} disabled={back - 900_000 <= now} onClick={() => onBackChange(back - 900_000)}>
                      <Minus aria-hidden />
                    </button>
                    <button type="button" className="moon-target" aria-label={words.later} onClick={() => onBackChange(back + 900_000)}>
                      <Plus aria-hidden />
                    </button>
                  </>
                )}
              </span>
            </div>
          )}
        </div>
      )}
      <span role="status" className="sr-only">
        {said}
      </span>
    </section>
  );
}
