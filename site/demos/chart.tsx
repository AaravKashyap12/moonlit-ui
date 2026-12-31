"use client";

import { useEffect, useState } from "react";
import { LineChart, type LineChartDatum } from "@/registry/moonlit/line-chart";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/chart";

/** Deterministic noise, so server and client draw the same lines. */
function noise(seed: number) {
  let t = seed;
  return () => {
    t = (t * 9301 + 49297) % 233280;
    return t / 233280;
  };
}

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const weekFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Weekly revenue, this year against last; week 7 is missing (a billing export failed). */
const weekly: LineChartDatum[] = (() => {
  const r = noise(7);
  const out: LineChartDatum[] = [];
  let now = 14600;
  let then = 13900;
  for (let i = 0; i < 16; i++) {
    const date = Date.UTC(2026, 8, 7 + i * 7);
    now += (r() - 0.3) * 4200;
    then += (r() - 0.44) * 2400;
    out.push({
      key: String(date),
      label: weekFmt.format(date),
      axisLabel: i % 2 === 0 ? weekFmt.format(date) : undefined,
      values: { now: i === 7 ? null : Math.round(now), then: Math.round(then) },
    });
  }
  return out;
})();

/** Daily signups across 140 days; three days lost to a tracking outage. */
const daily: LineChartDatum[] = (() => {
  const r = noise(21);
  const out: LineChartDatum[] = [];
  const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  for (let i = 0; i < 140; i++) {
    const date = Date.UTC(2026, 6, 28 + i);
    const d = new Date(date);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const trend = 120 + i * 1.1 + Math.sin(i / 9) * 22;
    const v = Math.round(trend * (weekend ? 0.62 : 1) + (r() - 0.5) * 30);
    out.push({
      key: String(date),
      label: dayFmt.format(date),
      axisLabel: weekFmt.format(date),
      values: { signups: i >= 61 && i <= 63 ? null : v },
    });
  }
  return out;
})();

function Compare() {
  const total = weekly.reduce((s, d) => s + (d.values.now ?? 0), 0);
  return (
    <div className="mx-auto w-full max-w-[600px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-foreground">Revenue</span>
          <span className="text-[13px]/[18px] text-muted-foreground">Weekly, autumn 2026</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[13px]/[18px] text-muted-foreground">15 of 16 weeks</span>
          <span className="tabular-nums text-sm font-medium text-foreground">{new Intl.NumberFormat("en-GB", pounds).format(total)}</span>
        </div>
      </div>
      <LineChart
        label="Weekly revenue, this year and last"
        categoryLabel="Week"
        data={weekly}
        series={[
          { key: "now", label: "2026" },
          { key: "then", label: "2025", dashed: true },
        ]}
        format={pounds}
        formatTick={(v) => (v ? `£${v / 1000}k` : "£0")}
      />
      <p className="mt-3 text-[13px]/[18px] text-muted-foreground">The week of 26 Oct is missing: that billing export failed.</p>
    </div>
  );
}

function Brush() {
  return (
    <div className="mx-auto w-full max-w-[600px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="mb-4 flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Signups</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Daily, last 140 days</span>
      </div>
      <LineChart
        label="Daily signups"
        data={daily}
        series={[{ key: "signups", label: "Signups" }]}
        brush
        defaultRange={[96, 139]}
        minSpan={7}
        height={180}
      />
      <p className="mt-3 text-[13px]/[18px] text-muted-foreground">Drag the window, its edges, or draw a new one. <Tip touch="Double-tap to see everything.">Double-click to see everything.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "brush" ? <Brush /> : <Compare />;
}

/** Ten weeks for the preview, with some life in them. */
const tileData = weekly.slice(4, 14).map((d, i) => ({ ...d, values: { now: [9800, 12400, 11200, 15300, 13900, 18600, 17100, 22300, 20400, 25900][i] } }));

/** Tile: a card with its figure. The rule goes to one week after another and the value rolls; then it lets go. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (!run) return;
    const t = [5, 2, 8, null].map((n, k) => window.setTimeout(() => setI(n), 150 + k * 850));
    return () => (t.forEach(clearTimeout), setI(null));
  }, [run]);
  return (
    <div className="w-[256px] rounded-[15px] bg-card px-4 pt-3 pb-1.5 shadow-(--moon-elevation-sheet)">
      <p className="text-[13.5px]/[18px] font-medium">Revenue</p>
      <LineChart
        label="Weekly revenue"
        data={tileData}
        series={[{ key: "now", label: "2026" }]}
        format={pounds}
        formatTick={(v) => (v ? `£${v / 1000}k` : "£0")}
        height={96}
        active={i}
        className="[&_[data-slot=moon-line-chart-legend]]:hidden"
      />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const data = state === "brush" ? daily : weekly;
  const key = state === "brush" ? "signups" : "now";
  const vals = data.map((d) => d.values[key] ?? 0);
  const max = Math.max(...vals);
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 560},${200 - (v / max) * 180}`).join(" ");
  return (
    <div className="mx-auto w-full max-w-[600px] rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{state === "brush" ? "Daily signups" : "Weekly revenue"}</p>
      <svg viewBox="0 0 560 200" className="w-full text-blue-600">
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
