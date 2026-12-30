"use client";

import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./menu-row.css";

/*
 * A menu row that answers where it was pressed.
 *
 * The row is a strip of paper behind a slot. `confirm` rolls a question into
 * the slot first, and the action runs on the second press. `done` rolls in
 * what happened, and the menu waits for it to be read. So there is no dialog
 * for a small question, and no message in a far corner for a small result.
 */

export type MenuAnswerProps = {
  /** What the row says when the action has run, such as “Copied”. The menu stays a moment for it to be read. */
  done?: React.ReactNode;
  /** What it says if onClick returned a promise that failed. The menu stays open. */
  failed?: React.ReactNode;
  /** What it asks first, such as “Void INV-2041?”. The action runs on the second press. */
  confirm?: React.ReactNode;
};

type Phase = "rest" | "asking" | "working" | "done" | "failed";
/** The order of the strip: what comes later rolls in from below. */
const PLACE: Record<Phase, number> = { rest: 0, working: 0, asking: 1, done: 2, failed: 3 };

/** Long enough to read two words. */
const READ_MS = 950;
/** A double click is one press, not a yes. */
const SURE_MS = 380;

const SayContext = createContext<(text: string) => void>(() => {});
/** Put round a menu's rows: what they answer is also said aloud. */
export function MenuVoice({ children }: { children: React.ReactNode }) {
  const [said, say] = useState("");
  return (
    <SayContext value={say}>
      {children}
      <span role="status" className="sr-only">
        {said}
      </span>
    </SayContext>
  );
}

/** The words in a row, without its icon or its shortcut. */
export function wordsIn(node: React.ReactNode): string {
  return Children.toArray(node)
    .map((n) => (typeof n === "string" || typeof n === "number" ? String(n) : isValidElement<{ children?: React.ReactNode; keys?: unknown }>(n) && !n.props.keys ? wordsIn(n.props.children) : ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function useMenuAnswer({ done, failed = "That didn’t work", confirm }: MenuAnswerProps, close: () => void) {
  const [phase, setPhase] = useState<Phase>("rest");
  const asked = useRef(0);
  const timer = useRef(0);
  const row = useRef<HTMLSpanElement>(null);
  const say = useContext(SayContext);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (PLACE[phase]) say(row.current?.querySelector("[data-now]")?.textContent ?? "");
  }, [phase, say]);

  const answers = done !== undefined || confirm !== undefined;
  /** Runs the action when it is time to. Returns false while the row is only asking. */
  const press = (act: () => unknown) => {
    if (phase === "working" || phase === "done") return false;
    if (confirm !== undefined && phase !== "asking") {
      asked.current = performance.now();
      setPhase("asking");
      return false;
    }
    if (phase === "asking" && performance.now() - asked.current < SURE_MS) return false;
    const finish = () => {
      if (done === undefined) return close();
      setPhase("done");
      timer.current = window.setTimeout(close, READ_MS);
    };
    const result = act();
    if (result instanceof Promise) {
      setPhase("working");
      result.then(finish, () => {
        setPhase("failed");
        timer.current = window.setTimeout(() => setPhase("rest"), 2600);
      });
    } else finish();
    return true;
  };
  /** The reader has moved to another row: the question is withdrawn. */
  const leave = useCallback(() => setPhase((p) => (p === "asking" ? "rest" : p)), []);
  return { answers, phase, press, leave, row, faces: { done, failed: done !== undefined ? failed : undefined, confirm } };
}

/** A pen tick, drawn as it arrives. */
function Tick() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="moon-menu-tick size-4">
      <path pathLength="1" d="M3.2 8.6 6.4 12 13 3.8" />
    </svg>
  );
}

export function MenuFaces({ answer, children }: { answer: ReturnType<typeof useMenuAnswer>; children: React.ReactNode }) {
  const { phase, faces, row } = answer;
  const now = PLACE[phase];
  const face = (at: number, content: React.ReactNode, tone?: string) =>
    content !== undefined && (
      <span key={at} className="moon-menu-face" data-now={at === now || undefined} data-passed={at < now || undefined} data-tone={tone} aria-hidden={at !== now || undefined}>
        {content}
      </span>
    );
  return (
    <span ref={row} data-slot="moon-menu-faces" data-phase={phase} className="moon-menu-faces">
      {face(0, children)}
      {face(
        1,
        faces.confirm !== undefined ? (
          <>
            <span className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate font-medium">{faces.confirm}</span>
            <span className={cn("shrink-0 text-[12px]/[18px] opacity-80")}>
              <span className="pointer-coarse:hidden">Press again</span>
              <span className="hidden pointer-coarse:inline">Tap again</span>
            </span>
          </>
        ) : undefined,
      )}
      {face(
        2,
        faces.done !== undefined ? (
          <>
            {phase === "done" ? <Tick /> : <span className="size-4 shrink-0" />}
            <span className="min-w-0 flex-1 truncate font-medium">{faces.done}</span>
          </>
        ) : undefined,
        "done",
      )}
      {face(3, faces.failed !== undefined ? <span className="min-w-0 flex-1 truncate font-medium text-(--moon-destructive-text)">{faces.failed}</span> : undefined)}
    </span>
  );
}
