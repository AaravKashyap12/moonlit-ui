"use client";

import { useEffect, useRef, useState } from "react";
import { TextSize } from "@/registry/moonlit/text-size";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/text-size";

const words = <p>The first ferry leaves at ten past seven, and there is another at nine. If the wind is over force six neither goes, and the café by the slipway opens early for whoever is left standing about. Bring something warm. The crossing takes forty minutes, and the best of it is on the left-hand side.</p>;

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <TextSize key={state} defaultValue={state === "set" ? 23 : undefined}>
        {words}
      </TextSize>
    </div>
  );
}

/** The lines of the chart in the preview, and what each makes of the page under it. */
const rows = [["candle river", 27], ["seven green apple", 20], ["copper morning salt", 15]] as const;
/** Tile: a line of the chart is chosen, and the page is set in a size to go with it. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(1);
  useEffect(() => {
    if (!run) return;
    const later = [0, 2, 1].map((n, i) => window.setTimeout(() => setAt(n), 200 + i * 1100));
    return () => {
      later.forEach(clearTimeout);
      setAt(1);
    };
  }, [run]);
  const px = rows[at][1];
  return (
    <div className="w-[238px] rounded-[15px] bg-muted p-1 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="grid justify-items-center gap-0.5 rounded-[11px] bg-card py-2 shadow-(--moon-elevation-sheet)">
        {rows.map(([line, size], i) => (
          <span key={line} className={"rounded-[7px] px-2.5 font-medium tracking-[-0.01em] transition-colors duration-(--moon-tempo-mark) " + (i === at ? "bg-(--moon-brand)/10 text-(--moon-brand-text)" : "")} style={{ fontSize: size * 0.72, lineHeight: `${size * 0.72 + 10}px` }}>
            {line}
          </span>
        ))}
      </div>
      <div className="relative mt-1 h-[74px] overflow-clip rounded-[11px] bg-card px-3 pt-2 shadow-(--moon-elevation-sheet) after:absolute after:inset-x-0 after:bottom-0 after:h-6 after:bg-gradient-to-t after:from-card">
        <p className="transition-[font-size,line-height] duration-(--moon-tempo-swap) ease-(--moon-ease-quiet) motion-reduce:transition-none" style={{ fontSize: px * 0.72, lineHeight: `${px * 1.08}px` }}>
          The first ferry leaves at ten past seven, and there is another at nine. If the wind is over force six neither goes.
        </p>
      </div>
      <p className="px-2.5 py-1 text-[12px]/[18px] font-medium tabular-nums">{px} px</p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
