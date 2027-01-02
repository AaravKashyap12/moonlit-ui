"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { Bell } from "@/registry/moonlit/bell";
import { NotificationSettings } from "@/registry/moonlit/notification-settings";
import type { Demo } from "./types";
import { part } from "@/site/parts/notification-settings";

const QUIET = { on: true, when: { mentions: "now", assigned: "now", replies: "daily", follows: "daily", status: "never", marks: "never" }, quiet: [8, 20] } as const;

function Proof({ state }: { state: string }) {
  return <NotificationSettings key={state} defaultValue={state === "quiet" ? { ...QUIET, quiet: [8, 20] } : undefined} className="mx-auto max-w-[760px]" />;
}

const BELLS = [
  { loud: 0.3, shine: 1 },
  { loud: 1, shine: 0.05 },
  { loud: 0.22, shine: 1 },
];
/** Tile: the loud one that nobody answers is tied up in a cloth. */
function Tile({ run }: { run: number }) {
  const [quiet, setQuiet] = useState(true);
  useEffect(() => {
    if (!run) return;
    setQuiet(false);
    const t = setTimeout(() => setQuiet(true), 1500);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="moon-bells @container h-[166px]">
        <p className="flex items-baseline gap-2 px-3.5 pt-2 pb-1 text-[12.5px]/[17px] text-muted-foreground">
          <span className="text-[27px]/[32px] font-[580] tracking-[-0.04em] text-foreground tabular-nums">
            <NumberFlow value={quiet ? 42 : 274} />
          </span>
          {quiet ? "instead of 274" : "last week"}
        </p>
        <div className="moon-bells-rail">
          {BELLS.map((b, i) => (
            <div key={i} className="moon-bells-one !pointer-events-none">
              <Bell id={`tile-bell-${i}`} {...b} tied={i === 1 && quiet} ring={run > 0 && !quiet} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
