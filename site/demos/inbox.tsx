"use client";

import { useEffect, useState } from "react";
import { Moon } from "@/registry/moonlit/badge";
import { Inbox } from "@/registry/moonlit/inbox";
import type { Demo } from "./types";
import { part } from "@/site/parts/inbox";

function Proof({ state }: { state: string }) {
  return <Inbox letters={state === "empty" ? [] : undefined} className="mx-auto max-w-[1240px]" />;
}

/** Tile: one question, and the answer writing itself. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(0);
  const line = "Thursday at 10 is good for me.";
  useEffect(() => {
    if (!run) return;
    setN(0);
    const t = setTimeout(() => setN(1), 520);
    return () => clearTimeout(t);
  }, [run]);
  const done = run === 0 || n === 1;
  return (
    <div className="moon-tray w-[252px] text-[12px]/[17px] tracking-[-0.006em]">
      <p className="flex items-center px-2 pt-1 pb-2 font-[560]">
        Ines asks one thing
        <span className={`ml-auto flex items-center gap-1.5 transition-colors duration-500 ${done ? "text-(--moon-success)" : "text-(--moon-brand-text)"}`}>
          <Moon phase={done ? 1 : 0} className="size-[11px]" />
        </span>
      </p>
      <div className="moon-panel px-3 py-2.5">
        <p>
          <span className="moon-inbox-ask" data-answered={done ? "" : undefined}>
            Can we move the launch to Thursday?
          </span>
        </p>
        <p key={run} className="moon-arrive mt-2.5 border-t pt-2 text-muted-foreground" style={{ animationDelay: run ? "560ms" : "0ms" }}>
          {line}
        </p>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
