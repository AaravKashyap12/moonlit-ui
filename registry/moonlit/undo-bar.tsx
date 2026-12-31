"use client";

import { Eye, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./undo-bar.css";

/*
 * Undo bar: hold it, and see it as it was.
 *
 * “3 put away. Undo?” You would like to know which three before the time runs
 * out. Hold Before and the page is as it was; let go and nothing has happened.
 * Then press Undo, or don't. The time waits while you look, while you point at
 * the bar and while you are in another window, and when it is short the bar
 * says so in seconds.
 */

export type UndoBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What was done, in the past: “Three letters put away”. Without it there is no bar. */
  label?: string | null;
  onUndo?: () => void;
  /** The time is up, or it was closed: it can be done for good now. */
  onDone?: () => void;
  /** Show the page as it was, for as long as this is true. */
  onPeek?: (peeking: boolean) => void;
  /** How long it can be taken back for, in seconds. 0 is until it is closed. */
  seconds?: number;
  /** ⌘Z or Ctrl Z takes it back, outside a field. */
  hotkey?: boolean;
  /** Tells one deed from the next, when two have the same label. */
  step?: React.Key;
};

export function UndoBar({ label, step, ...rest }: UndoBarProps) {
  if (!label) return null;
  // a new deed has its own time
  return <Bar key={step ?? label} label={label} {...rest} />;
}

function Bar({ label, onUndo, onDone, onPeek, seconds = 8, hotkey = true, className, ...props }: Omit<UndoBarProps, "step" | "label"> & { label: string }) {
  // it goes as soon as it has been answered: whoever answered by key goes back to where they were
  const keep = useKeepFocus<HTMLDivElement>();
  const [peek, setPeek] = useState(false);
  const [over, setOver] = useState(false);
  const [left, setLeft] = useState(seconds);
  const line = useRef<HTMLSpanElement>(null);
  const rest = useRef(seconds * 1000);
  const say = useRef({ onUndo, onDone, onPeek });
  say.current = { onUndo, onDone, onPeek };
  const wait = peek || over;

  // the time that is left, on a line that gets shorter
  useEffect(() => {
    if (!seconds || wait) return;
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      // a window that is not looked at has long gaps between frames; those don't count
      const gap = t - last;
      if (gap < 400) rest.current -= gap;
      last = t;
      if (line.current) line.current.style.scale = `${Math.max(0, rest.current / (seconds * 1000)).toFixed(4)} 1`;
      setLeft(Math.ceil(rest.current / 1000));
      if (rest.current <= 0) return say.current.onDone?.();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seconds, wait]);

  const look = useCallback((on: boolean) => {
    setPeek(on);
    say.current.onPeek?.(on);
  }, []);
  // it never stays as it was after the bar has gone
  useEffect(() => () => say.current.onPeek?.(false), []);
  useEffect(() => {
    if (!peek) return;
    const stop = () => look(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };
  }, [peek, look]);
  useEffect(() => {
    if (!hotkey) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z") return;
      // what is being typed has an undo of its own
      if ((e.target as HTMLElement).closest?.("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      say.current.onUndo?.();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [hotkey]);

  return (
    <div
      ref={keep}
      role="group"
      aria-label={label}
      data-slot="moon-undo"
      data-peek={peek ? "" : undefined}
      className={cn("moon-undo", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOver(false)}
      onFocus={() => setOver(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      {...props}
    >
      <span role="status" className="moon-undo-says">
        {/* both keep their room, so no button moves from under the finger */}
        <span data-off={peek ? "" : undefined}>{label}</span>
        <span aria-hidden={!peek} data-off={peek ? undefined : ""}>
          As it was
        </span>
      </span>
      <span className="moon-undo-acts">
        {onPeek && (
          <button
            type="button"
            aria-pressed={peek}
            aria-description="Hold it to see how it was"
            className="moon-undo-before"
            onPointerDown={(e) => {
              if (e.button === 0) look(true);
            }}
            onKeyDown={(e) => {
              if (e.key !== " " && e.key !== "Enter") return;
              e.preventDefault();
              if (!e.repeat) look(true);
            }}
            onKeyUp={(e) => (e.key === " " || e.key === "Enter") && look(false)}
            onBlur={() => look(false)}
            // a finger that rests must not bring up the phone's own menu
            onContextMenu={(e) => e.preventDefault()}
          >
            <Eye aria-hidden />
            Before
          </button>
        )}
        <button type="button" onClick={() => say.current.onUndo?.()}>
          <Undo2 aria-hidden />
          Undo
        </button>
        <button type="button" aria-label="Close" className="moon-undo-close moon-target" onClick={() => say.current.onDone?.()}>
          {seconds > 0 && left <= 3 && !wait ? <span aria-hidden>{left}</span> : <X aria-hidden />}
        </button>
      </span>
      {seconds > 0 && <span ref={line} aria-hidden className="moon-undo-time" />}
    </div>
  );
}

/**
 * Something that can be taken back. `shown` is what to draw: the thing as it is, or as it was while somebody holds
 * Before. `act` changes it and says what was done. `bar` goes to the UndoBar.
 */
export function useUndo<T>(first: T) {
  const [now, setNow] = useState(first);
  const [deed, setDeed] = useState<{ was: T; label: string; step: number } | null>(null);
  const [peeking, setPeeking] = useState(false);
  const act = useCallback(
    (label: string, next: T) => {
      setDeed((d) => ({ was: now, label, step: (d?.step ?? 0) + 1 }));
      setNow(next);
    },
    [now],
  );
  const undo = useCallback(() => {
    if (!deed) return;
    setNow(deed.was);
    setDeed(null);
  }, [deed]);
  const done = useCallback(() => setDeed(null), []);
  return { now, shown: peeking && deed ? deed.was : now, was: deed?.was, peeking: peeking && !!deed, act, undo, bar: { label: deed?.label, step: deed?.step, onUndo: undo, onDone: done, onPeek: setPeeking } };
}
