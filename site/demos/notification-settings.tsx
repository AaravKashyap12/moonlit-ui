"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { NotificationSettings } from "@/registry/moonlit/notification-settings";
import type { Demo } from "./types";
import { part } from "@/site/parts/notification-settings";

const QUIET = { on: true, when: { mentions: "now", assigned: "now", replies: "daily", follows: "daily", status: "never", marks: "never" }, quiet: [8, 20] } as const;

function Proof({ state }: { state: string }) {
  return <NotificationSettings key={state} defaultValue={state === "quiet" ? { ...QUIET, quiet: [8, 20] } : undefined} className="mx-auto max-w-[760px]" />;
}

/** Tile: three nights' marks are swept into the morning. */
const DAYS = [
  [0.05, 0.14, 0.24, 0.42, 0.55, 0.9],
  [0.1, 0.2, 0.47, 0.63, 0.86, 0.95],
  [0.03, 0.17, 0.28, 0.5, 0.7, 0.92],
];
function Tile({ run }: { run: number }) {
  const [quiet, setQuiet] = useState(true);
  useEffect(() => {
    if (!run) return;
    setQuiet(false);
    const t = setTimeout(() => setQuiet(true), 1100);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-panel w-[252px] px-4 pt-3 pb-4 text-[12px]/[17px]">
      <p className="flex items-baseline gap-2 text-muted-foreground">
        <span className="text-[22px]/[28px] font-[580] tracking-[-0.03em] text-foreground tabular-nums">
          <NumberFlow value={quiet ? 11 : 18} />
        </span>
        {quiet ? "instead of 18" : "last week"}
      </p>
      <div className="moon-pings mt-2" style={{ height: 66, "--row": "22px" } as React.CSSProperties}>
        <span className="moon-pings-quiet" style={{ left: 0, width: "33%", opacity: quiet ? 1 : 0 }} />
        {DAYS.map((day, d) => (
          <span key={d} className="contents">
            <span className="moon-pings-day" style={{ "--day": d } as React.CSSProperties} />
            {day.map((x, i) => (
              <i key={i} className="moon-pings-mark" data-open={(i + d) % 3 === 0 ? "" : undefined} data-as={quiet && x < 0.33 ? "kept" : "now"} style={{ "--x": quiet && x < 0.33 ? 0.33 : x, "--day": d } as React.CSSProperties} />
            ))}
            <b className="moon-pings-sum" data-empty={quiet ? undefined : ""} style={{ "--x": 0.33, "--day": d } as React.CSSProperties}>
              {day.filter((x) => x < 0.33).length}
            </b>
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
