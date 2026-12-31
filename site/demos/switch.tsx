"use client";

import { useEffect, useState } from "react";
import { Switch } from "@/registry/moonlit/switch";
import type { Demo } from "./types";
import { part } from "@/site/parts/switch";

const settings = [
  ["autocharge", "Auto-charge cards on file", "Clients with a saved card pay on the due date.", true],
  ["reminders", "Payment reminders", "On day 3 and day 10 after the due date.", true],
  ["digest", "Weekly digest", "A Monday summary of what’s paid and what’s late.", false],
] as const;

function Settings() {
  const [said, setSaid] = useState("");
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Collections</p>
      <div className="mt-2">
        {settings.map(([id, label, hint, on]) => (
          <label key={id} className="flex items-start justify-between gap-6 border-t border-border py-3.5 first:border-t-0 last:pb-0">
            <span className="flex flex-col">
              <span className="text-sm text-foreground">{label}</span>
              <span className="text-[13px]/[18px] text-muted-foreground">{hint}</span>
            </span>
            <Switch defaultChecked={on} className="mt-0.5" onCheckedChange={(v) => setSaid(`${label} ${v ? "on" : "off"}. Saved.`)} />
          </label>
        ))}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

function States() {
  const row = "flex items-center justify-between gap-6 text-sm text-foreground";
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-x-10 gap-y-4 sm:grid-cols-2">
      <label className={row}>
        Off <Switch />
      </label>
      <label className={row}>
        On <Switch defaultChecked />
      </label>
      <label className={row}>
        Small, off <Switch size="sm" />
      </label>
      <label className={row}>
        Small, on <Switch size="sm" defaultChecked />
      </label>
      <label className={`${row} text-muted-foreground`}>
        Disabled <Switch disabled />
      </label>
      <label className={`${row} text-muted-foreground`}>
        Disabled, on <Switch disabled defaultChecked />
      </label>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "states" ? <States /> : <Settings />;
}

/** Tile: the lever is thrown and lands against the far stop with a small knock. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (run) setOn((v) => !v);
  }, [run]);
  return (
    <div className="flex w-[200px] items-center justify-between gap-6 text-sm text-foreground">
      <span>Payment reminders</span>
      <Switch checked={on} tabIndex={-1} aria-label="Payment reminders" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const sw = (on: boolean) => (
    <span className={`relative inline-flex h-6 w-11 items-center rounded-full ${on ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-700"}`}>
      <span className={`inline-block size-4 rounded-full bg-white shadow transition ${on ? "translate-x-6" : "translate-x-1"}`} />
    </span>
  );
  return (
    <div className="mx-auto flex w-full max-w-[320px] flex-col gap-4">
      {settings.map(([id, label, , on]) => (
        <div key={id} className="flex items-center justify-between text-sm text-gray-700 dark:text-gray-300">
          {label}
          {sw(state === "states" ? !on : on)}
        </div>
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
