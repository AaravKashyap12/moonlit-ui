"use client";

import { useEffect, useState } from "react";
import { Moon } from "@/registry/moonlit/badge";
import { Inbox } from "@/registry/moonlit/inbox";
import type { Demo } from "./types";
import { part } from "@/site/parts/inbox";

function Proof({ state }: { state: string }) {
  return <Inbox letters={state === "empty" ? [] : undefined} className="mx-auto max-w-[1240px]" />;
}

const LETTERS = [["Ines Moreau", "10:42", "Can we move the launch to Thursday?"], ["Mei Tanaka", "09:58", "Two words for the settings page"], ["Priya Nair", "09:15", "Monday’s interview"]] as const;
/** Tile: what is asked in a letter stands out in the list, and is answered from there. */
function Tile({ run }: { run: number }) {
  const [done, setDone] = useState(true);
  useEffect(() => {
    if (!run) return;
    setDone(false);
    const t = setTimeout(() => setDone(true), 900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-tray w-[262px] text-[12px]/[17px] tracking-[-0.006em]">
      <ul className="moon-panel divide-y divide-border overflow-clip">
        {LETTERS.map(([who, at, line], i) => (
          <li key={who} className={i ? "px-3 py-2" : "bg-foreground/[0.035] px-3 pt-2 pb-2.5"}>
            <p className="flex justify-between gap-2">
              <span className={i === 2 ? "font-[480]" : "font-[580]"}>{who}</span>
              <span className="text-muted-foreground tabular-nums">{at}</span>
            </p>
            <p className={i ? "truncate text-muted-foreground" : ""}>{i ? line : <span className="moon-inbox-ask" data-answered={done ? "" : undefined}>{line}</span>}</p>
            {!i && (
              <p className="mt-1 flex items-center gap-1.5 font-[540] transition-[color,opacity] duration-500" style={{ color: done ? "var(--moon-success)" : "var(--moon-brand-text)" }}>
                <Moon phase={done ? 1 : 0} className="size-[11px]" />
                {done ? "Thursday at 10 is good for me" : "1 to answer"}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
