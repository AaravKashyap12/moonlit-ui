"use client";

import { Check, Lock, Undo2 } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { rewindTo, type RewindEvent } from "./rewind-rules";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./rewind.css";

/*
 * Rewind: what several agents did, on one stretch of time, and going back.
 *
 * Pull the line back and everything after it lets go: what can be put back
 * goes hollow, and what can't stays exactly as it was, in red, because it has
 * already happened. The list under it says the same in words, before anything
 * is done. An undo that hides what it can't undo is worse than none.
 */

export { rewindTo, type RewindEvent } from "./rewind-rules";

type Words = {
  line: string;
  now: string;
  /** Read out for the line: "14:06. Puts back 3, 1 can't be undone". */
  value: (time: string, undone: number, stays: number) => string;
  rest: string;
  /** Said before the line is touched, over the list of them. */
  out: (n: number) => string;
  undone: (n: number) => string;
  stays: (n: number) => string;
  nothing: string;
  go: (time: string) => string;
  going: string;
  done: (time: string) => string;
  cancel: string;
};
const NUMBERS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const WORDS: Words = {
  line: "Go back to",
  now: "Now",
  value: (time, undone, stays) => `${time}. Puts back ${undone}${stays ? `, and ${stays} can’t be undone` : ""}`,
  rest: "Pull the line back to see what would be undone.",
  out: (n) => `${NUMBERS[n - 1] ?? n} ${n === 1 ? "thing" : "things"} went out and can’t be called back`,
  undone: (n) => `Put back, ${n}`,
  stays: (n) => `Can’t be undone, ${n}`,
  nothing: "Nothing to put back.",
  go: (time) => `Go back to ${time}`,
  going: "Putting things back",
  done: (time) => `Back at ${time}`,
  cancel: "Leave it",
};

export type RewindProps = Omit<React.ComponentProps<"section">, "children"> & {
  agents: { id: string; name: string; icon?: React.ReactNode }[];
  events: RewindEvent[];
  /** The right-hand end: now, or when they stopped. Default: the last thing that happened. */
  end?: number;
  /** Put things back to this moment. Ids come newest first. A promise keeps it at work until it settles. */
  onRewind: (at: number, ids: string[]) => void | Promise<unknown>;
  /** Where the line starts, if it's already been pulled. */
  defaultAt?: number;
  /** The zone the times are shown in: "Europe/London". Default: the reader's own. */
  timeZone?: string;
  words?: Partial<Words>;
};

/** Agents' work on one stretch of time, with a line to pull back and a plain account of what that would undo. */
export function Rewind({ agents, events, end: endProp, onRewind, defaultAt, timeZone, words: wordsProp, className, ...props }: RewindProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const start = Math.min(...events.map((e) => e.at));
  const last = Math.max(endProp ?? 0, ...events.map((e) => e.to ?? e.at));
  const pad = Math.max(1000, (last - start) * 0.035);
  const [from, end] = [start - pad, last + pad];
  const [at, setAt] = useState<number | null>(defaultAt ?? null);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<"rest" | "going" | "done">("rest");
  const field = useRef<HTMLDivElement>(null);
  const line = at ?? end;
  const share = (t: number) => ((t - from) / (end - from)) * 100;
  // the red ones, before anything is asked of them
  const out = useMemo(() => events.filter((e) => e.can === "never" || e.can === "mark").sort((a, b) => b.at - a.at), [events]);
  const { undone, stays } = useMemo(() => rewindTo(events, line), [events, line]);
  // the places worth stopping at: just before each thing that was done
  const stops = useMemo(() => [...new Set(events.map((e) => e.at))].sort((a, b) => a - b), [events]);
  const clock = useMemo(() => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }), [timeZone]);
  const time = clock.format(line);

  const put = (to: number | null) => {
    setState("rest");
    setAt(to === null || to >= last ? null : Math.max(from, to));
  };
  const pull = (e: React.PointerEvent) => {
    const box = field.current!.getBoundingClientRect();
    const rtl = getComputedStyle(field.current!).direction === "rtl";
    const x = (rtl ? box.right - e.clientX : e.clientX - box.left) / box.width;
    const t = from + Math.min(1, Math.max(0, x)) * (end - from);
    // it's drawn to the moment before each thing, so nothing is cut in half
    const near = stops.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a), Infinity);
    put(Math.abs(near - t) < ((end - from) * 9) / box.width ? near : t);
  };
  const go = async () => {
    const work = onRewind(line, undone.map((e) => e.id));
    if (work instanceof Promise) {
      setState("going");
      try {
        await work;
      } catch {
        return setState("rest");
      }
    }
    setState("done");
  };
  const agentOf = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  const list = (items: RewindEvent[], kind: "undone" | "stays") => (
    <ul>
      {items.map((e) => (
        <li key={e.id} data-kind={kind}>
          <span aria-hidden>{kind === "stays" ? <Lock /> : state === "done" ? <Check /> : <Undo2 />}</span>
          <span>
            {kind === "stays" && e.can === "mark" ? e.leaves : e.label}
            <small>{kind === "stays" && e.can === "never" && e.leaves ? e.leaves : `${agentOf(e.agent)}, ${clock.format(e.at)}`}</small>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <section data-slot="moon-rewind" data-state={state} data-back={at !== null || undefined} data-dragging={dragging || undefined} className={cn("moon-rewind", className)} {...props}>
      <div className="moon-rewind-top">
        <div className="moon-rewind-names">
          {agents.map((a) => (
            <span key={a.id}>
              {a.icon && <span aria-hidden>{a.icon}</span>}
              <span>{a.name}</span>
            </span>
          ))}
        </div>
        <div
          ref={field}
          className="moon-rewind-field"
          onPointerDown={(e) => {
            if (e.button || state === "going") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            pull(e);
          }}
          onPointerMove={(e) => dragging && pull(e)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          {agents.map((a) => (
            <div key={a.id} className="moon-rewind-lane">
              {events
                .filter((e) => e.agent === a.id)
                .map((e) => (
                  <i key={e.id} aria-hidden title={e.label} data-can={e.can} data-after={e.at >= line || undefined} style={{ insetInlineStart: `${share(e.at)}%`, width: e.to ? `${share(e.to) - share(e.at)}%` : undefined }} />
                ))}
            </div>
          ))}
          <div aria-hidden className="moon-rewind-past" style={{ insetInlineStart: `${share(line)}%` }} />
          <div
            role="slider"
            tabIndex={state === "going" ? -1 : 0}
            aria-label={words.line}
            aria-valuemin={Math.round(from)}
            aria-valuemax={Math.round(end)}
            aria-valuenow={Math.round(line)}
            aria-valuetext={at === null ? words.now : words.value(time, undone.length, stays.length)}
            className="moon-rewind-line"
            style={{ insetInlineStart: `${share(line)}%` }}
            onKeyDown={(e) => {
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              const back = e.key === "ArrowDown" || e.key === (rtl ? "ArrowRight" : "ArrowLeft");
              const on = e.key === "ArrowUp" || e.key === (rtl ? "ArrowLeft" : "ArrowRight");
              if (!back && !on && e.key !== "Home" && e.key !== "End" && e.key !== "Escape") return;
              e.preventDefault();
              if (e.key === "Home") put(stops[0]!);
              else if (back) put(stops.findLast((s) => s < line) ?? stops[0]!);
              else if (on) put(stops.find((s) => s > line) ?? null);
              else put(null);
            }}
          >
            <span>{at === null ? words.now : time}</span>
          </div>
        </div>
      </div>
      <div className="moon-rewind-what" aria-live="polite" aria-busy={dragging || undefined}>
        {at === null ? (
          <div className="moon-rewind-lists">
            {out.length > 0 && (
              <div>
                <h4 data-kind="stays">{words.out(out.length)}</h4>
                {list(out, "stays")}
              </div>
            )}
            <p className="moon-rewind-rest">{words.rest}</p>
          </div>
        ) : (
          <div className="moon-rewind-lists" {...(undone.length + stays.length > 8 ? { tabIndex: 0, role: "group", "aria-label": words.line } : {})}>
            <div>
              <h4>{undone.length ? words.undone(undone.length) : words.nothing}</h4>
              {list(undone, "undone")}
            </div>
            {stays.length > 0 && (
              <div>
                <h4 data-kind="stays">{words.stays(stays.length)}</h4>
                {list(stays, "stays")}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="moon-rewind-foot" id={`${uid}-foot`}>
        <span role="status">{state === "done" ? words.done(time) : state === "going" ? words.going : ""}</span>
        {at !== null && state !== "done" && (
          <>
            <Button size="sm" variant="ghost" disabled={state === "going"} onClick={() => put(null)}>
              {words.cancel}
            </Button>
            <Button size="sm" register={false} loading={state === "going"} disabled={!undone.length} onClick={() => void go()}>
              {words.go(time)}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
