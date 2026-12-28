"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/moonlit/tabs";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/tabs";

const panels: [value: string, label: string, body: React.ReactNode][] = [
  [
    "overview",
    "Overview",
    <>
      <Stat label="Paid on time" value="11 of 12" />
      <Stat label="Open balance" value="£6,060.00" />
      <Stat label="Average days to pay" value="13" />
    </>,
  ],
  [
    "invoices",
    "Invoices",
    <>
      <Stat label="INV-2041, due 14 Dec" value="£4,800.00" />
      <Stat label="INV-2043, due 22 Dec" value="£1,260.00" />
      <Stat label="INV-2028, paid 28 Nov" value="£2,120.00" />
    </>,
  ],
  [
    "activity",
    "Activity",
    <>
      <Stat label="Reminder sent" value="Yesterday, 09:00" />
      <Stat label="INV-2041 viewed" value="2 Dec, 16:42" />
      <Stat label="Payment received" value="28 Nov" />
    </>,
  ],
  [
    "settings",
    "Settings",
    <>
      <Stat label="Terms" value="Net 14" />
      <Stat label="Currency" value="GBP" />
      <Stat label="Reminders" value="Day 3 and 10" />
    </>,
  ],
];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2.5 last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground tabular-nums">{value}</span>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  const underline = state === "underline";
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-medium tracking-[-0.01em]">Northfield Studio</h3>
        <span className="text-[13px]/[18px] text-muted-foreground">Client 0031</span>
      </div>
      <Tabs variant={underline ? "underline" : "block"} defaultValue="overview" className="gap-3">
        {/* on a phone the four tabs share the row instead of scrolling */}
        <TabsList aria-label="Client record" className={cn(!underline && "w-full sm:w-fit")}>
          {panels.map(([v, label]) => (
            <TabsTab key={v} value={v} disabled={underline && v === "settings"} className={cn(!underline && "flex-1 px-1 sm:flex-none sm:px-3")}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {panels.map(([v, , body]) => (
          <TabsPanel key={v} value={v}>
            {body}
          </TabsPanel>
        ))}
      </Tabs>
    </div>
  );
}

const tileTabs = ["Week", "Month", "Year"];

/** Tile: the ink block slides to the next tab, inverting the letters it passes. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState("Week");
  useEffect(() => {
    if (!run) return;
    setValue((v) => tileTabs[(tileTabs.indexOf(v) + 1) % tileTabs.length]);
  }, [run]);
  return (
    <Tabs value={value} onValueChange={(v) => setValue(String(v))}>
      <TabsList aria-label="Range">
        {tileTabs.map((t) => (
          <TabsTab key={t} value={t}>
            {t}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}

function Default({ state }: { state: string }) {
  const pill = state !== "underline";
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="mb-4 text-lg font-semibold">Northfield Studio</h3>
      <div className={cn("flex", pill ? "w-fit gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800" : "gap-6 border-b border-gray-200 dark:border-gray-800")}>
        {["Overview", "Invoices", "Activity", "Settings"].map((t, i) => (
          <button
            key={t}
            className={cn(
              "text-sm",
              pill
                ? cn("rounded-md px-3 py-1.5", i === 0 ? "bg-white font-medium shadow-sm dark:bg-gray-700" : "text-gray-500")
                : cn("pb-2", i === 0 ? "border-b-2 border-blue-600 font-medium text-blue-600" : "text-gray-500"),
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">Northfield has paid 11 of 12 invoices on time this year.</p>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
