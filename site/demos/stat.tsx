"use client";

import { useEffect, useState } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Button } from "@/registry/moonlit/button";
import { Sparkline, Stat } from "@/registry/moonlit/stat";
import type { Format } from "@number-flow/react";
import type { Demo } from "./types";
import { part } from "@/site/parts/stat";

/** A deterministic, slightly uneven series: real data never climbs in a straight line. */
function series(seed: number, n: number, start: number, drift: number) {
  let s = seed;
  let v = start;
  return Array.from({ length: n }, () => {
    s = (s * 9301 + 49297) % 233280;
    v += drift + (s / 233280 - 0.5) * start * 0.16;
    return Math.round(v);
  });
}

const GBP: Format = { style: "currency", currency: "GBP", maximumFractionDigits: 0 };
const GBP2: Format = { style: "currency", currency: "GBP", minimumFractionDigits: 2, maximumFractionDigits: 2 };

const periods = {
  "7d": {
    label: "on last week",
    revenue: [12840, 0.084, series(3, 7, 1500, 60)],
    orders: [96, -0.031, series(7, 7, 140, -1)],
    average: [133.75, 0.119, series(11, 7, 120, 2)],
  },
  "30d": {
    label: "on last month",
    revenue: [48210, 0.124, series(5, 14, 1300, 40)],
    orders: [342, 0.057, series(9, 14, 210, 3)],
    average: [140.96, 0.063, series(13, 14, 128, 1)],
  },
  "90d": {
    label: "on last quarter",
    revenue: [131560, -0.042, series(17, 14, 1600, -18)],
    orders: [1018, -0.012, series(19, 14, 240, -1)],
    average: [129.23, -0.03, series(23, 14, 134, -1)],
  },
} as const;

type Period = keyof typeof periods;

function Overview() {
  const [period, setPeriod] = useState<Period>("30d");
  const p = periods[period];
  return (
    <div className="@container mx-auto w-full max-w-[640px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <p id="stat-overview" className="text-sm font-medium text-foreground">
          Studio sales
        </p>
        <ToggleGroup
          aria-label="Period"
          value={[period]}
          onValueChange={(v) => v[0] && setPeriod(v[0] as Period)}
          className="flex gap-0.5 rounded-[10px] bg-muted p-[3px]"
        >
          {(["7d", "30d", "90d"] as const).map((k) => (
            <Toggle
              key={k}
              value={k}
              className="h-7 rounded-[7px] px-2.5 text-[13px]/[18px] text-muted-foreground tabular-nums outline-none moon-target transition-[background-color,color,box-shadow] duration-(--moon-tempo-mark) ease-(--moon-ease-quiet) hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[pressed]:bg-card data-[pressed]:text-foreground data-[pressed]:shadow-[0_0_0_0.5px_var(--moon-border-strong),0_1px_2px_rgb(0_0_0/0.05)]"
            >
              {k === "7d" ? "7 days" : k === "30d" ? "30 days" : "90 days"}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-1 divide-y @[34rem]:grid-cols-3 @[34rem]:divide-x @[34rem]:divide-y-0" aria-labelledby="stat-overview" role="group">
        <Stat className="px-5 py-5" label="Revenue" value={p.revenue[0]} format={GBP} locale="en-GB" change={p.revenue[1]} period={p.label} data={[...p.revenue[2]]} live />
        <Stat className="px-5 py-5" label="Orders" value={p.orders[0]} locale="en-GB" change={p.orders[1]} period={p.label} data={[...p.orders[2]]} live />
        <Stat className="px-5 py-5" label="Average order" value={p.average[0]} format={GBP2} locale="en-GB" change={p.average[1]} period={p.label} data={[...p.average[2]]} live />
      </div>
    </div>
  );
}

const refunds = [
  [0.021, 0.004, series(29, 12, 30, -0.4)],
  [0.017, -0.004, series(31, 12, 28, -0.6)],
  [0.019, 0.002, series(37, 12, 26, 0.2)],
] as const;

function Single() {
  const [i, setI] = useState(1);
  const [value, change, data] = refunds[i]!;
  return (
    <div className="mx-auto w-full max-w-[320px] rounded-[16px] bg-card p-5 shadow-(--moon-elevation-sheet)">
      <Stat
        label="Refund rate"
        value={value}
        format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }}
        locale="en-GB"
        change={change}
        period="on last month"
        invert
        data={[...data]}
        live
      />
      <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3">
        <span className="text-[13px]/[18px] text-muted-foreground">Lower is better</span>
        <Button variant="secondary" size="sm" onClick={() => setI((n) => (n + 1) % refunds.length)}>
          Refresh
        </Button>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "single" ? <Single /> : <Overview />;
}

const tile = [
  [48210, 0.124, series(5, 12, 1300, 40)],
  [44730, -0.072, series(41, 12, 1500, -30)],
  [51990, 0.163, series(43, 12, 1200, 55)],
] as const;

/** Tile: the number rolls, the arrow tilts with the sign, the line draws. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI((n) => (n + 1) % tile.length);
  }, [run]);
  const [value, change, data] = tile[i]!;
  return (
    <div className="w-[220px]">
      <Stat label="Revenue" value={value} format={GBP} locale="en-GB" change={change} period="on last month" />
      {/* the line draws again with each run */}
      <Sparkline key={run} data={[...data]} className="mt-3 h-6" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "single" ? [["Refund rate", "1.7%", "-0.4%"]] : [["Revenue", "£48,210", "+12.4%"], ["Orders", "342", "+5.7%"], ["Average order", "£140.96", "+6.3%"]];
  return (
    <div className="mx-auto grid w-full max-w-[640px] grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map(([l, v, c]) => (
        <div key={l} className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
          <p className="text-sm text-gray-500">{l}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-gray-100">{v}</p>
          <p className={c!.startsWith("-") ? "text-sm text-red-600" : "text-sm text-green-600"}>{c}</p>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };
