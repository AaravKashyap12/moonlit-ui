"use client";

import { useEffect, useState } from "react";
import { Roadmap, SAMPLE_PLAN } from "@/registry/moonlit/roadmap";
import type { Demo } from "./types";
import { part } from "@/site/parts/roadmap";

const KEPT = SAMPLE_PLAN.filter((i) => i.promises.length === 1 && !i.dropped);
function Proof({ state }: { state: string }) {
  return <Roadmap key={state} items={state === "kept" ? KEPT : undefined} className="mx-auto max-w-[900px]" />;
}

const ROWS = [[0.12, 0.12, 1], [0.22, 0.4, 1], [0.34, 0.86, 0], [0.5, 0.48, 1], [0.6, 0.78, 0]] as const;
/** Tile: everything goes back to where it was promised. */
function Tile({ run }: { run: number }) {
  const [then, setThen] = useState(false);
  useEffect(() => {
    if (!run) return;
    setThen(true);
    const t = setTimeout(() => setThen(false), 1900);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[244px]">
      <div className="relative grid gap-[21px] py-2">
        {ROWS.map(([a, b, done], i) => (
          <span key={i} className="moon-road-line !relative !bottom-0 !left-0 block">
            <span className="moon-road-slip" style={{ "--a": a, "--b": then ? a : Math.max(a, b), opacity: b > a ? 1 : 0, transitionDuration: "900ms" } as React.CSSProperties} />
            {b > a && !then && <span className="moon-road-said" style={{ "--x": a } as React.CSSProperties} />}
            <span className="moon-road-now" data-is={done && !then ? "done" : "coming"} style={{ "--x": then ? a : b, transitionDuration: "900ms" } as React.CSSProperties} />
          </span>
        ))}
        <span className="absolute -top-2 bottom-0 w-[1.5px] bg-foreground" style={{ left: then ? "3%" : "66%", transition: "left 900ms cubic-bezier(.3,0,.1,1)" }} />
      </div>
      <p className="mt-5 text-[13px] text-muted-foreground">
        The plan <span className="font-[560] text-foreground">{then ? "as it was in January" : "today"}</span>
      </p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
