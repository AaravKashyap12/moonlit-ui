"use client";

import NumberFlow from "@number-flow/react";
import { Bell } from "@/registry/moonlit/bell";
import { NotificationSettings } from "@/registry/moonlit/notification-settings";
import { usePressed } from "./tile";
import type { Demo } from "./types";

const QUIET = { on: true, when: { mentions: "now", assigned: "now", replies: "daily", follows: "daily", status: "never", marks: "never" }, quiet: [8, 20] } as const;

function Proof({ state }: { state: string }) {
  return <NotificationSettings key={state} defaultValue={state === "quiet" ? { ...QUIET, quiet: [8, 20] } : undefined} className="mx-auto max-w-[760px]" />;
}

/** Tile: last week, a dot for each time. Then it is made quieter, and what wouldn’t have come goes grey. */
function Tile({ run }: { run: number }) {
  const quiet = !usePressed(run, 1500);
  return (
    <div className="flex w-[222px] items-start justify-between [--moon-bell-dot:6.25px]">
      <p className="text-[12.5px]/[17px] text-muted-foreground">
        <span className="block text-[28px]/[34px] font-[580] tracking-[-0.045em] text-foreground tabular-nums">
          <NumberFlow value={quiet ? 42 : 274} />
        </span>
        {quiet ? (
          <>
            instead
            <br />
            of 274
          </>
        ) : (
          "last week"
        )}
      </p>
      <Bell all={274} left={quiet ? 42 : 274} opened={54} ring={run > 0 && !quiet} className="!border-0 [&>svg]:!bg-none" />
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
