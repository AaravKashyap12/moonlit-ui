"use client";

import { useEffect, useState } from "react";
import { Article } from "@/registry/moonlit/article";
import type { Demo } from "./types";
import { part } from "@/site/parts/article";

function Proof({ state }: { state: string }) {
  return <Article key={state} defaultMinutes={state === "short" ? 0 : undefined} className="mx-auto max-w-[660px]" />;
}

/** Tile: lines leave, and the rest close up. */
const LINES = [
  [94, 0], [88, 2], [97, 3], [62, 0], [91, 3], [96, 0], [84, 2], [70, 3], [93, 0], [58, 2],
] as const;
function Tile({ run }: { run: number }) {
  const [keep, setKeep] = useState(3);
  useEffect(() => {
    if (!run) return;
    const ts = [2, 1, 2, 3].map((k, i) => setTimeout(() => setKeep(k), 120 + i * 640));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  let y = 0;
  return (
    <div className="w-[232px]">
      <p className="flex items-baseline justify-between text-[13.5px] font-[570]">
        I have {keep === 3 ? "3 minutes" : keep === 2 ? "2 minutes" : "a minute"}
      </p>
      <div className="moon-article-track mt-2.5">
        <i style={{ width: `${[0, 6, 52, 100][keep]}%`, transition: "width 420ms cubic-bezier(.2,.8,.12,1)" }} />
      </div>
      <div className="relative mt-5 h-[112px]">
        {LINES.map(([w, k], i) => {
          const on = k <= keep;
          const top = y;
          if (on) y += 11.5;
          return <span key={i} className="absolute start-0 h-[5px] rounded-full" style={{ width: `${w}%`, translate: `0 ${top}px`, opacity: on ? 1 : 0, background: k ? "color-mix(in oklab, var(--muted-foreground) 45%, var(--card))" : "color-mix(in oklab, var(--foreground) 78%, var(--card))", transition: "translate 480ms cubic-bezier(.2,.8,.12,1), opacity 260ms" }} />;
        })}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
