"use client";

import { ActivityHeatmap, type HeatmapDay } from "@/registry/moonlit/activity-heatmap";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/heatmap";

/* A small press's year: busy weekdays, quiet weekends, two seasons of catalogue work and a summer shutdown. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const FIRST = Date.UTC(2025, 11, 15); // a Monday; 365 days to 14 Dec 2026

function makeYear(): HeatmapDay[] {
  const r = rng(1984);
  return Array.from({ length: 365 }, (_, i) => {
    const t = FIRST + i * DAY;
    const d = new Date(t);
    const month = d.getUTCMonth();
    const date = d.getUTCDate();
    const dow = d.getUTCDay();
    const iso = d.toISOString().slice(0, 10);
    const closed = (month === 11 && date >= 24) || (month === 0 && date <= 2) || (month === 7 && date >= 3 && date <= 16);
    if (closed) return { date: iso, value: 0 };
    // spring and autumn catalogue seasons
    const season = 1 + 0.9 * Math.exp(-(((i - 95) / 22) ** 2)) + 1.1 * Math.exp(-(((i - 315) / 26) ** 2));
    const weekend = dow === 0 || dow === 6;
    if (weekend) return { date: iso, value: r() < 0.78 ? 0 : Math.ceil(r() * 2 * season) };
    if (r() < 0.1) return { date: iso, value: 0 };
    return { date: iso, value: Math.max(1, Math.round((1.5 + r() * 4.5) * season)) };
  });
}

const year = makeYear();
const quarter = year.slice(-91);
const unit = { one: "proof", other: "proofs" };
const n = new Intl.NumberFormat("en-US");
const sum = (d: HeatmapDay[]) => d.reduce((a, b) => a + b.value, 0);

function longestRun(d: HeatmapDay[]) {
  let best = 0;
  let run = 0;
  for (const x of d) {
    run = x.value > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function Proof({ state }: { state: string }) {
  const q = state === "quarter";
  const days = q ? quarter : year;
  const busiest = days.reduce((a, b) => (b.value > a.value ? b : a));
  const busiestLabel = new Intl.DateTimeFormat("en-GB", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${busiest.date}T00:00:00Z`));
  return (
    <div className={cn("mx-auto w-full rounded-[16px] bg-card shadow-(--moon-elevation-sheet)", q ? "max-w-[420px]" : "max-w-[880px]")}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 pt-5 sm:px-6">
        <div className="min-w-0">
          <p className="text-[24px]/[28px] tracking-[-0.02em] text-foreground tabular-nums">
            {n.format(sum(days))} <span className="text-muted-foreground">proofs pulled</span>
          </p>
          <p className="mt-1 text-[13px]/[18px] text-muted-foreground">Halden Press, {q ? "this autumn" : "the last 12 months"}</p>
        </div>
        <dl className="flex gap-6 text-[13px]/[18px]">
          <div>
            <dt className="text-muted-foreground">Longest run</dt>
            <dd className="text-foreground tabular-nums">{longestRun(days)} days</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Busiest day</dt>
            <dd className="text-foreground tabular-nums">
              {busiestLabel}, with {busiest.value}
            </dd>
          </div>
        </dl>
      </div>
      <div className="px-5 pt-5 pb-3 sm:px-6">
        <ActivityHeatmap
          locale="en-GB"
          data={days}
          label={q ? "Proofs pulled, mid-September to mid-December 2026" : "Proofs pulled, December 2025 to December 2026"}
          unit={unit}
          cellSize={q ? 20 : 12}
        />
      </div>
    </div>
  );
}

const tileDays = year.slice(-84);

/** Tile: twelve weeks of ink laid down corner to corner, once per press. */
function Tile({ run }: { run: number }) {
  return (
    <div className="w-[214px]">
      <ActivityHeatmap key={run} data={tileDays} label="Proofs pulled, last twelve weeks" unit={unit} legend={false} tableToggle={false} entrance={run > 0} />
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
};
