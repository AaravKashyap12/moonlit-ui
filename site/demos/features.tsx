"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Switch } from "@/registry/moonlit/switch";
import { Features } from "@/registry/moonlit/features";
import type { Demo } from "./types";
import { part } from "@/site/parts/features";

function Proof({ state }: { state: string }) {
  return <Features key={state} play={state === "play"} defaultOn={state === "none" ? [] : undefined} className="mx-auto max-w-[1080px]" />;
}

const ROWS = [["Clip light", 34], ["Candle", 100], ["Dimmer", 18], ["Lamp", 66]] as const;
/** Tile: one switch, and what goes back when it is off. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOn(false);
    const t = setTimeout(() => setOn(true), 1500);
    return () => clearTimeout(t);
  }, [run]);
  const rows = on ? [...ROWS].sort((a, b) => b[1] - a[1]) : ROWS;
  return (
    <div className="moon-tray w-[252px] text-[12.5px]/[18px]">
      <p className="flex items-center gap-2.5 px-2 pt-1 pb-2.5 font-[560]">
        <Switch size="sm" checked={on} aria-label="Puts it in order" />
        Puts it in order
      </p>
      <div className="moon-panel px-3.5 py-2">
        {rows.map(([name, share]) => (
          <motion.div key={name} layout="position" transition={{ duration: 0.7, ease: [0.2, 0.8, 0.12, 1] }} className="flex h-7 items-center gap-3">
            <span className="w-[68px] shrink-0">{name}</span>
            <span className="moon-features-bar flex-1">
              <span style={{ "--share": on ? share / 100 : 0 } as React.CSSProperties} />
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
