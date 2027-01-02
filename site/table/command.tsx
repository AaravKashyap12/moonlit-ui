"use client";

import { useEffect, useRef, useState } from "react";
import { CopyMark } from "@/registry/moonlit/copy-button";
import { installCommand } from "@/site/prompt";
import s from "./first.module.css";

/** The word at the end of the command. Another one comes up from under it as the last goes. */
function Word({ children, first }: { children: string | null; first: First }) {
  const was = useRef(children);
  const [old, setOld] = useState<string | null>(null);
  useEffect(() => {
    if (children === was.current) return;
    setOld(was.current);
    was.current = children;
    const t = setTimeout(() => setOld(null), 460);
    return () => clearTimeout(t);
  }, [children]);
  // painted before anybody knows how wide the window is, so it is the styles that say which of them it is
  if (children === null) return <span className={s.word}><span className={s.onTable}>{first.table}</span><span className={s.onPhone}>{first.phone}</span></span>;
  return (
    <span className={s.word}>
      {old && <span key={`-${old}`} className={s.gone}>{old}</span>}
      <span key={children} className={old ? s.come : undefined}>{children}</span>
    </span>
  );
}
/** What it is for when nothing has come alive yet, where there is a table and on a phone. */
type First = { table: string; phone: string };

/** One line to run. Press it anywhere and it is on the clipboard. `room`: the letters in the longest name it will ever have to hold, so that the line stays as it is when the name changes. */
export function Command({ id: now, first, nameOf, room }: { id: string | null; first: First; nameOf: (id: string) => string; room: number }) {
  const id = now ?? first.table;
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const value = installCommand(id);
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
  return (
    <div className={s.command} style={{ "--room": room } as React.CSSProperties}>
      <button type="button" onClick={copy} aria-label={`Copy the command that adds ${nameOf(id)}: ${value}`} className={s.line}>
        <span className={s.code}><span>{value.slice(0, -id.length)}</span><Word first={first}>{now}</Word></span>
        <CopyMark state={state} className="ms-auto" />
      </button>
      <span role="status" className="sr-only">{state === "copied" ? "Copied" : state === "failed" ? "The browser wouldn’t let it be copied. Select it and copy it by hand." : ""}</span>
    </div>
  );
}
