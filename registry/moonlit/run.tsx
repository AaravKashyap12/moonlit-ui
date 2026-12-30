"use client";

import { Check, ChevronDown, Pause, Square } from "lucide-react";
import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./run.css";

/*
 * Run: what an agent is doing, and what it did.
 *
 * It is one line, and stays one line while it works: the step it's on, and a
 * strip on which every step is as long as the time it took. Nothing spins or
 * shimmers. The strip growing is the sign of life, and a step too quick to
 * read doesn't flicker past.
 *
 * Open it and each piece of the strip drops into its own row, straight down,
 * so the line and the list are the same drawing folded and unfolded. Closed,
 * the strip can still be read: run a pointer or a finger along it and the
 * line says what was being done at that moment.
 *
 * The strip is honest about time. A step that was tried again shows each try.
 * Two steps at once lie side by side. The time it waited for a person is a
 * short dotted gap and isn't counted as work, and nor is the time it stood
 * stopped.
 */

export type RunSpan = {
  /** When it began and ended, in milliseconds since 1970. No end means it's still going. */
  from: number;
  to?: number;
  /** `pause` is the wait before another try; `asking` is a wait for the person, and isn't counted. */
  kind?: "work" | "failed" | "pause" | "asking";
};

export type RunStep = {
  id: string;
  /** Said while it happens: "Checking them against the bank". */
  doing: string;
  /** Said afterwards: "Checked them against the bank". */
  did?: string;
  /** What came of it: "3 are late". */
  note?: React.ReactNode;
  state: "next" | "working" | "asking" | "done" | "failed" | "skipped";
  /** The stretches of time it took. A step that was tried again has several. */
  spans?: RunSpan[];
  /** The mark of the app it used. */
  icon?: React.ReactNode;
  /** What went wrong, in a few words: "Stripe didn't answer". */
  error?: string;
  /** Why, and what has been kept. */
  reason?: React.ReactNode;
  /** When it will try again by itself, in milliseconds since 1970. */
  retryAt?: number;
  /** Everything else: what went in and what came out. */
  detail?: React.ReactNode;
};

type Words = {
  starting: string;
  asking: string;
  stop: string;
  stopping: string;
  stopped: (done: number, of: number) => string;
  carryOn: string;
  retry: string;
  skip: string;
  skipped: string;
  again: (error: string, seconds: number) => string;
  finished: (steps: number) => string;
  show: (steps: number) => string;
  hide: string;
  tries: (n: number) => string;
  /** A length of time. */
  time: (ms: number) => string;
  /** The same, on the scale: "10 s". */
  mark: (ms: number) => string;
};
const WORDS: Words = {
  starting: "Starting",
  asking: "Waiting for you",
  stop: "Stop",
  stopping: "Stopping after this step",
  stopped: (done, of) => `Stopped with ${done} of ${of} done`,
  carryOn: "Carry on",
  retry: "Try again",
  skip: "Skip it",
  skipped: "Skipped",
  again: (error, s) => (s > 0 ? `${error}. Again in ${s} s` : `${error}. Trying again`),
  finished: (n) => `Done in ${n} ${n === 1 ? "step" : "steps"}`,
  show: (n) => `Show ${n === 1 ? "the step" : `all ${n} steps`}`,
  hide: "Hide the steps",
  tries: (n) => `${n} tries`,
  time: (ms) => {
    const s = ms / 1000;
    if (s < 9.95) return `${(Math.round(s * 10) / 10).toFixed(1)} s`;
    if (s < 59.5) return `${Math.round(s)} s`;
    const m = Math.floor(Math.round(s) / 60);
    return m < 60 ? `${m} m ${Math.round(s) % 60} s` : `${Math.floor(m / 60)} h ${m % 60} m`;
  },
  mark: (ms) => (ms < 60_000 ? `${ms / 1000} s` : ms < 3_600_000 ? `${ms / 60_000} m` : `${ms / 3_600_000} h`),
};

export type RunProps = Omit<React.ComponentProps<"div">, "title"> & {
  steps: RunStep[];
  state: "working" | "stopping" | "stopped" | "failed" | "done";
  /** What came of it all, for when it's done: "Three invoices are late, and the reminders are written". */
  summary?: React.ReactNode;
  /** What it needs from the person: an Approval, or a question of your own. Shown under the line. */
  children?: React.ReactNode;
  onStop?: () => void;
  onCarryOn?: () => void;
  onRetry?: (step: RunStep) => void;
  onSkip?: (step: RunStep) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  words?: Partial<Words>;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* ------------------------------------------------------------------- time */

/** A wait for a person takes this much of the strip, however long it was. */
const GAP = 0.07;
/** The strip is drawn to one of these lengths while the end isn't known, in seconds. */
const LENGTHS = [4, 8, 15, 30, 60, 120, 300, 600, 1200, 3600, 7200, 21600, 86400];

type Bar = { key: string; step: number; kind: NonNullable<RunSpan["kind"]>; /** seconds of work before it */ from: number; /** and in it; null while it grows */ long: number | null; gaps: number; lane: number; /** how many are side by side here */ lanes: number };
type Drawing = { bars: Bar[]; gaps: number; /** seconds of work up to `since` */ worked: number; /** when what's still going was last counted from */ since: number | null };

/** Lays every stretch of work end to end, leaving out the time when nothing was being done. */
function draw(steps: RunStep[]): Drawing {
  const all = steps.flatMap((s, step) => (s.spans ?? []).map((span, i) => ({ ...span, kind: span.kind ?? "work", step, key: `${s.id}:${i}` }))).sort((a, b) => a.from - b.from);
  const known = Math.max(0, ...all.map((s) => s.to ?? s.from));
  const busy: [number, number][] = [];
  for (const s of all) {
    if (s.kind === "asking") continue;
    const to = s.to ?? Math.max(known, s.from);
    const last = busy[busy.length - 1];
    if (last && s.from <= last[1]) last[1] = Math.max(last[1], to);
    else busy.push([s.from, to]);
  }
  const before = (t: number) => busy.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(t, b) - a), 0) / 1000;
  const asks = all.filter((s) => s.kind === "asking");
  // steps that overlap lie side by side; one after another they each have the strip to themselves
  let ends: number[] = [];
  let beside: Bar[] = [];
  const bars = all.map((s): Bar => {
    const from = before(s.from);
    const bar: Bar = { key: s.key, step: s.step, kind: s.kind, from, long: s.to === undefined ? null : before(s.to) - from, gaps: asks.filter((a) => a !== s && a.from < s.from).length, lane: 0, lanes: 1 };
    if (s.kind === "asking") return bar;
    if (ends.every((end) => end <= s.from + 30)) {
      ends = [];
      beside = [];
    }
    const free = ends.findIndex((end) => end <= s.from + 30);
    bar.lane = free < 0 ? ends.length : free;
    ends[bar.lane] = s.to ?? Infinity;
    beside.push(bar);
    for (const b of beside) b.lanes = ends.length;
    return bar;
  });
  const going = all.some((s) => s.to === undefined && s.kind !== "asking");
  return { bars, gaps: asks.length, worked: before(Infinity), since: going ? known : null };
}

/** Where to rule the time scale: four lines at most, at round numbers. */
const EVERY = [0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 3600, 7200, 21600];
const ruled = (d: Drawing, seconds: number) => {
  const every = EVERY.find((e) => seconds / e <= 4.6) ?? seconds;
  const asks = d.bars.filter((b) => b.kind === "asking").map((b) => b.from);
  // a line too near the end would run into the total
  return Array.from({ length: Math.floor((seconds * 0.93) / every) }, (_, i) => (i + 1) * every).map((at) => ({ at, gaps: asks.filter((a) => a < at).length }));
};

const secondsOf = (d: Drawing, now: number) => d.worked + (d.since === null ? 0 : Math.max(0, now - d.since) / 1000);
/** How long the strip is, in seconds, so that the work fits with a little to spare; exactly as long once it's over. */
const lengthFor = (seconds: number, gaps: number, over: boolean) => {
  const room = 1 - Math.min(gaps * GAP, 0.6);
  if (over) return Math.max(0.1, seconds) / room;
  return LENGTHS.find((l) => l * room * 0.94 >= seconds) ?? seconds / (room * 0.8);
};

/** What a step's own time comes to, without the waits for a person. */
const lengthOf = (step: RunStep, now: number) => (step.spans ?? []).reduce((sum, s) => (s.kind === "asking" ? sum : sum + Math.max(0, (s.to ?? now) - s.from)), 0);
const triesOf = (step: RunStep) => (step.spans ?? []).filter((s) => !s.kind || s.kind === "work" || s.kind === "failed").length;

/** The words, held long enough to be read: a step that's over in a blink never flickers past. */
function useSteady<T>(value: T, id: string, hold: number) {
  const [shown, setShown] = useState({ value, id });
  const since = useRef(0);
  useEffect(() => {
    if (id === shown.id) return;
    const wait = Math.max(0, since.current + hold - performance.now());
    const t = window.setTimeout(() => {
      since.current = performance.now();
      setShown({ value, id });
    }, wait);
    return () => window.clearTimeout(t);
  }, [value, id, hold, shown.id]);
  // the same step with new words (a countdown) isn't held up
  return id === shown.id ? { value, id } : shown;
}

/* ------------------------------------------------------------------ parts */

function Bars({ bars, peek, mark }: { bars: Bar[]; peek: number | null; mark?: (i: number) => React.CSSProperties }) {
  return bars.map((b) => (
    <i
      key={b.key}
      data-step={b.step}
      data-kind={b.kind}
      data-going={b.long === null || undefined}
      data-dim={(peek !== null && peek !== b.step) || undefined}
      style={{ "--run-from": b.from, "--run-long": b.long ?? undefined, "--run-gaps": b.gaps, "--run-lane": b.lane, "--run-lanes": b.lanes, ...mark?.(b.step) } as React.CSSProperties}
    />
  ));
}

/**
 * An agent's work on one line, with every step it took behind it. Give it the steps as they stand; it keeps
 * the time.
 */
export function Run({ steps, state, summary, children, onStop, onCarryOn, onRetry, onSkip, open: openProp, defaultOpen = false, onOpenChange, words: wordsProp, className, ...props }: RunProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [landed, setLanded] = useState(open);
  const [shown, setShown] = useState<string | null>(null);
  const [peek, setPeek] = useState<number | null>(null);

  const drawing = useMemo(() => draw(steps), [steps]);
  const over = state === "done";
  const working = steps.findLast((s) => s.state === "working");
  const asked = steps.find((s) => s.state === "asking");
  const failed = state === "failed" ? steps.findLast((s) => s.state === "failed") : undefined;
  const done = steps.filter((s) => s.state === "done").length;
  const mood = asked && state === "working" ? "asking" : state;

  /* ---- the clock. The strip is drawn by CSS from two numbers, and only this loop writes them */

  const [now, setNow] = useState<number | null>(null);
  const seconds = secondsOf(drawing, now ?? drawing.since ?? 0);
  const length = useRef(lengthFor(seconds, drawing.gaps, over));
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    const tick = (at: number) => {
      const sec = secondsOf(drawing, Date.now());
      const want = lengthFor(sec, drawing.gaps, over);
      const gone = last ? Math.min(at - last, 60) : 0;
      last = at;
      // running out of room, the strip takes a longer measure and everything on it draws together, slowly
      const off = Math.log(want / length.current);
      length.current = still || Math.abs(off) < 0.0015 ? want : length.current * Math.exp(off * (1 - Math.exp(-gone / 170)));
      el.style.setProperty("--run-now", sec.toFixed(3));
      el.style.setProperty("--run-length", length.current.toFixed(4));
      if (drawing.since !== null || length.current !== want) frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [drawing, over]);
  const waiting = working?.retryAt;
  useEffect(() => {
    setNow(Date.now());
    if (drawing.since === null && !waiting) return;
    const t = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(t);
  }, [drawing, waiting]);

  /* ---- the line */

  const line: { id: string; words: React.ReactNode; icon?: React.ReactNode } =
    mood === "asking"
      ? { id: "asking", words: words.asking }
      : state === "stopping"
        ? { id: "stopping", words: words.stopping, icon: working?.icon }
        : state === "stopped"
          ? { id: "stopped", words: words.stopped(done, steps.length) }
          : state === "failed"
            ? { id: "failed", words: failed?.error ?? "" }
            : state === "done"
              ? { id: "done", words: summary ?? words.finished(steps.length) }
              : waiting
                ? { id: `${working!.id}:again`, words: words.again(working!.error ?? "", Math.max(0, Math.ceil((waiting - (now ?? waiting)) / 1000))), icon: working!.icon }
                : { id: working?.id ?? "starting", words: working?.doing ?? words.starting, icon: working?.icon };
  const steady = useSteady(line, line.id, 640);
  const calm = state === "working" && mood !== "asking" ? steady.value : line;
  const seen = peek === null ? null : steps[peek];
  const said = seen ? (seen.state === "working" ? seen.doing : (seen.did ?? seen.doing)) : calm.words;
  const icon = seen ? seen.icon : calm.icon;
  const time = seen ? lengthOf(seen, now ?? 0) : seconds * 1000;

  /* ---- folding and unfolding */

  /** Tells every piece on the line how far below it its row is. */
  const measure = useCallback(() => {
    const line = strip.current?.getBoundingClientRect();
    const box = list.current?.getBoundingClientRect();
    if (!line || !box) return;
    const middle = line.top + line.height / 2;
    strip.current!.querySelectorAll<HTMLElement>("[data-step]").forEach((bar) => {
      const cell = list.current!.querySelector<HTMLElement>(`[data-row="${bar.dataset.step}"] [data-slot="moon-run-cell"]`);
      if (!cell) return;
      const r = cell.getBoundingClientRect();
      const drop = r.top + r.height / 2 - middle;
      bar.style.setProperty("--run-drop", `${drop}px`);
      // rows further down the list than can be seen
      bar.toggleAttribute("data-away", drop > box.top + list.current!.clientHeight - middle);
    });
  }, []);
  const settled = useRef<boolean | null>(null);
  useIsoLayoutEffect(() => {
    if (settled.current === null) strip.current!.toggleAttribute("data-dropped", (settled.current = open));
    if (settled.current === open) return;
    settled.current = open;
    const el = strip.current!;
    if (!open && landed) {
      // they leave from where the rows are now, not where they were when they landed
      el.dataset.set = "";
      measure();
      void el.offsetHeight;
      delete el.dataset.set;
    } else measure();
    setLanded(false);
    el.toggleAttribute("data-dropped", open);
    if (!open) return;
    const t = window.setTimeout(() => setLanded(true), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 780);
    return () => window.clearTimeout(t);
    // `landed` is read, not followed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, measure]);
  const setOpen = (next: boolean) => {
    setPeek(null);
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  /* ---- reading the strip with a finger */

  const swept = useRef<number | null>(null);
  const read = (e: React.PointerEvent) => {
    if (open || !strip.current) return;
    const bars = [...strip.current.querySelectorAll<HTMLElement>("[data-step]")].map((el) => ({ step: Number(el.dataset.step), box: el.getBoundingClientRect() }));
    const y = strip.current.getBoundingClientRect();
    const off = (b: DOMRect) => Math.max(b.left - e.clientX, e.clientX - b.right, 0) * 10 + (bars.length > 1 ? Math.max(b.top - Math.min(e.clientY, y.bottom), Math.min(e.clientY, y.bottom) - b.bottom, 0) : 0);
    const near = bars.reduce<{ step: number; by: number } | null>((best, b) => (best && best.by <= off(b.box) ? best : { step: b.step, by: off(b.box) }), null);
    setPeek(near && near.by < 200 ? near.step : null);
  };

  const long = steps.length > 12;
  const scale = open ? ruled(drawing, seconds) : [];
  const trouble = failed && (failed.reason || onRetry || onSkip) && (
    <div className="moon-run-trouble">
      {failed.reason && <p>{failed.reason}</p>}
      <div>
        {onRetry && (
          <Button size="sm" register={false} onClick={() => onRetry(failed)}>
            {words.retry}
          </Button>
        )}
        {onSkip && (
          <Button size="sm" variant="ghost" onClick={() => onSkip(failed)}>
            {words.skip}
          </Button>
        )}
      </div>
    </div>
  );
  const needs = mood === "asking" ? children && <div className="moon-run-needs">{children}</div> : trouble;
  // what was there stays while it folds away
  const kept = useRef<React.ReactNode>(null);
  if (needs) kept.current = needs;
  const aloud = mood === "working" ? "" : `${typeof line.words === "string" ? line.words : words.finished(steps.length)}.`;

  return (
    <div ref={root} role="group" aria-labelledby={`${uid}-line`} data-slot="moon-run" data-state={mood} data-open={open || undefined} data-landed={landed || undefined} className={cn("moon-run", className)} {...props}>
      <div
        className="moon-run-line"
        onClick={(e) => {
          if (swept.current !== null) swept.current = null;
          else if (!(e.target as Element).closest("button")) setOpen(!open);
        }}
      >
        <span aria-hidden className="moon-run-mark">
          {icon && (mood === "working" || mood === "stopping" || seen) ? (
            <span key={seen ? seen.id : steady.id}>{icon}</span>
          ) : mood === "done" ? (
            <Check />
          ) : mood === "failed" ? (
            <b>!</b>
          ) : mood === "asking" ? (
            <b>?</b>
          ) : mood === "stopped" ? (
            <Pause />
          ) : (
            <i />
          )}
        </span>
        <span className="moon-run-said">
          <span id={`${uid}-line`} key={seen ? `peek-${seen.id}` : calm.id} data-peek={seen ? "" : undefined}>
            {said}
          </span>
        </span>
        {(state === "working" || state === "stopping") && onStop && (
          <Button size="sm" variant="ghost" className="moon-run-stop" aria-label={words.stop} disabled={state === "stopping"} onClick={onStop}>
            <Square aria-hidden fill="currentColor" strokeWidth={0} />
            <span className="moon-run-word">{words.stop}</span>
          </Button>
        )}
        {state === "stopped" && onCarryOn && (
          <Button size="sm" variant="secondary" register={false} className="moon-run-stop" onClick={onCarryOn}>
            {words.carryOn}
          </Button>
        )}
        <div
          ref={strip}
          aria-hidden
          className="moon-run-strip"
          onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && read(e)}
          onPointerDown={(e) => {
            swept.current = null;
            if (e.pointerType !== "mouse") {
              e.currentTarget.setPointerCapture(e.pointerId);
              read(e);
            }
          }}
          onPointerLeave={() => setPeek(null)}
          onPointerUp={(e) => {
            if (e.pointerType !== "mouse") {
              // a finger that has read the strip hasn't asked for it to open
              swept.current = 1;
              setPeek(null);
            }
          }}
          onPointerCancel={() => setPeek(null)}
        >
          <Bars bars={drawing.bars} peek={peek} mark={(i) => ({ "--run-row": Math.min(i, 9) }) as React.CSSProperties} />
          <span className="moon-run-scale">
            {scale.map(({ at, gaps }) => (
              <span key={at} style={{ "--run-from": at, "--run-gaps": gaps } as React.CSSProperties}>
                {words.mark(at * 1000)}
              </span>
            ))}
          </span>
        </div>
        <span className="moon-run-time">{words.time(time)}</span>
        <button type="button" className="moon-run-more moon-target" aria-expanded={open} aria-controls={`${uid}-steps`} aria-label={open ? words.hide : words.show(steps.length)} onClick={() => setOpen(!open)}>
          <ChevronDown aria-hidden />
        </button>
      </div>

      {/* it only takes more room when it needs someone */}
      <div className="moon-run-fold" data-open={needs ? "" : undefined} inert={!needs}>
        <div>
          {kept.current}
        </div>
      </div>

      <div className="moon-run-fold" data-open={open || undefined} inert={!open}>
        <div>
          <div aria-hidden className="moon-run-row moon-run-rules">
            <div>
              {scale.map(({ at, gaps }) => (
                <span key={at} style={{ "--run-from": at, "--run-gaps": gaps } as React.CSSProperties} />
              ))}
            </div>
          </div>
          <ol ref={list} id={`${uid}-steps`} className="moon-run-steps" data-long={long || undefined} tabIndex={long ? 0 : undefined}>
            {steps.map((s, i) => {
              const tries = triesOf(s);
              const name = s.state === "done" ? (s.did ?? s.doing) : s.doing;
              const label = (
                <>
                  <span className="moon-run-name">{name}</span>
                  {s.state === "failed" && s.error ? <span className="moon-run-note">{s.error}</span> : s.state === "skipped" ? <span className="moon-run-note">{words.skipped}</span> : s.note ? <span className="moon-run-note">{s.note}</span> : null}
                  {tries > 1 && <span className="moon-run-note">{words.tries(tries)}</span>}
                </>
              );
              const mine = drawing.bars.filter((b) => b.step === i).map((b) => ({ ...b, lane: 0, lanes: 1 }));
              return (
                <Fragment key={s.id}>
                  <li data-row={i} data-state={s.state} className="moon-run-step" style={{ "--run-row": Math.min(i, 9) } as React.CSSProperties}>
                    <div
                      className="moon-run-row"
                      data-more={s.detail ? "" : undefined}
                      onClick={(e) => {
                        const chosen = window.getSelection();
                        if (s.detail && !(e.target as Element).closest("button") && (!chosen || chosen.isCollapsed)) setShown(shown === s.id ? null : s.id);
                      }}
                    >
                      <span aria-hidden className="moon-run-mark">
                        {s.icon ? <span>{s.icon}</span> : <i />}
                      </span>
                      {s.detail ? (
                        <button type="button" className="moon-run-label" aria-expanded={shown === s.id} aria-controls={`${uid}-${s.id}`} onClick={() => setShown(shown === s.id ? null : s.id)}>
                          {label}
                        </button>
                      ) : (
                        <span className="moon-run-label">{label}</span>
                      )}
                      <div aria-hidden data-slot="moon-run-cell" className="moon-run-cell">
                        <Bars bars={mine} peek={null} />
                      </div>
                      <span className="moon-run-time">{s.spans?.length ? words.time(lengthOf(s, now ?? 0)) : ""}</span>
                      {s.detail && <ChevronDown aria-hidden className="moon-run-hint" />}
                    </div>
                    {s.detail && (
                      <div id={`${uid}-${s.id}`} className="moon-run-fold" data-open={shown === s.id || undefined} inert={shown !== s.id}>
                        <div>
                          <div className="moon-run-detail">{s.detail}</div>
                        </div>
                      </div>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
      </div>
      <span role="status" className="sr-only">
        {aloud}
      </span>
    </div>
  );
}
