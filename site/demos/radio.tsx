"use client";

import { useEffect, useState } from "react";
import { Radio, RadioCard, RadioGroup } from "@/registry/moonlit/radio-group";
import type { Demo } from "./types";
import { part } from "@/site/parts/radio";

const schedule = [
  ["daily", "Daily", "Every working day, two days in arrears"],
  ["weekly", "Weekly", "Every Monday"],
  ["monthly", "Monthly", "On the first working day"],
] as const;

function Payouts() {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p id="payout-label" className="text-base font-medium tracking-[-0.01em] text-foreground">
        Payout schedule
      </p>
      <RadioGroup defaultValue="weekly" aria-labelledby="payout-label" className="mt-4 gap-0">
        {schedule.map(([v, label, hint]) => (
          <label key={v} className="flex cursor-default items-start gap-3 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0">
            <span className="flex h-5 items-center">
              <Radio value={v} />
            </span>
            <span className="flex flex-col">
              <span className="text-sm text-foreground">{label}</span>
              <span className="text-[13px]/[18px] text-muted-foreground">{hint}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}

function Cards() {
  return (
    <RadioGroup defaultValue="card" aria-label="How clients pay" className="mx-auto w-full max-w-[380px]">
      <RadioCard value="card">
        <span className="text-sm font-medium text-foreground">Card payments</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Paid out in 2 days, 1.4% fee</span>
      </RadioCard>
      <RadioCard value="bank">
        <span className="text-sm font-medium text-foreground">Bank transfer</span>
        <span className="text-[13px]/[18px] text-muted-foreground">No fee, 3 to 5 days</span>
      </RadioCard>
      <RadioCard value="both" disabled>
        <span className="text-sm font-medium text-foreground">Let the client choose</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Available on the Studio plan</span>
      </RadioCard>
    </RadioGroup>
  );
}

function Proof({ state }: { state: string }) {
  return state === "cards" ? <Cards /> : <Payouts />;
}

const tile = ["Daily", "Weekly", "Monthly"];

/** Tile: the next option is chosen and its dot lands with a short thud. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(1);
  useEffect(() => {
    if (run) setValue((v) => (v + 1) % tile.length);
  }, [run]);
  return (
    <RadioGroup value={String(value)} aria-label="Payout schedule" className="flex gap-6">
      {tile.map((l, i) => (
        <label key={l} className="flex items-center gap-2 text-sm text-foreground">
          <Radio value={String(i)} tabIndex={-1} /> {l}
        </label>
      ))}
    </RadioGroup>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "cards" ? ["Card payments", "Bank transfer"] : tile;
  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col gap-3">
      {items.map((l, i) => (
        <label key={l} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="radio" name="default-radio" defaultChecked={i === 1} className="size-4 accent-blue-600" />
          {l}
        </label>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
