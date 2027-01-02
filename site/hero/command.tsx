"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { CopyMark } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import { shadcn } from "@/site/prompt";
import h from "./hero.module.css";

/** A part is asked for by its name: shadcn has known ours since 2 January 2027. */
export const addCommand = (id: string) => shadcn(`add @moonlit-ui/${id}`);

/** The word at the end of the command. Another one comes up from under it as the last goes, and the line closes to fit. */
function Word({ children, room }: { children: string; room?: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const was = useRef(children);
  const [shown, setShown] = useState<{ now: string; old: string | null }>({ now: children, old: null });
  useEffect(() => {
    if (children === was.current) return;
    setShown({ now: children, old: was.current });
    was.current = children;
    const t = setTimeout(() => setShown({ now: children, old: null }), 460);
    return () => clearTimeout(t);
  }, [children]);
  return (
    <span ref={box} className={h.word} style={{ "--n": shown.now.length, "--room": Math.max(room ?? 0, shown.now.length) } as React.CSSProperties}>
      {shown.old && <span key={`-${shown.old}`} className={h.gone}>{shown.old}</span>}
      <span key={shown.now} className={shown.old ? h.come : undefined}>{shown.now}</span>
    </span>
  );
}

/** One line to run. Press it anywhere and it is on the clipboard. `room`: letters to keep free for the longest of the names, so that the line stays as it is when they change. */
export function Command({ id, name, room, className }: { id: string; name: string; room?: number; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const value = addCommand(id);
  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), 2200);
  };
  const [front, back] = value.split(/(?<=@moonlit-ui\/)/);
  return (
    <div className={cn(h.command, className)}>
      <button type="button" onClick={copy} aria-label={`Copy the command that adds ${name}: ${value}`} className={h.line}>
        <span className={h.code}><span>{front}</span><Word room={room}>{back}</Word></span>
        <CopyMark state={state} className="ms-auto" />
      </button>
      <span role="status" className="sr-only">{state === "copied" ? "Copied" : state === "failed" ? "The browser wouldn’t let it be copied. Select it and copy it by hand." : ""}</span>
    </div>
  );
}

/** Stops whatever goes on by itself up here, and starts it again. `what`: "the hand". */
export function Still({ still, onStill, what, className }: { still: boolean; onStill: (still: boolean) => void; what: string; className?: string }) {
  return (
    <button type="button" aria-pressed={still} onClick={() => onStill(!still)} className={cn(h.still, className)}>
      {still ? <Play aria-hidden /> : <Pause aria-hidden />}
      {still ? `Start ${what}` : `Stop ${what}`}
    </button>
  );
}
