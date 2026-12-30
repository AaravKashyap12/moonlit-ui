"use client";

import { useEffect, useState } from "react";
import { BarChart, type BarChartDatum } from "@/registry/moonlit/bar-chart";
import { part } from "@/site/parts/bar-chart";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const inPounds = new Intl.NumberFormat("en-GB", pounds);
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const takings = [12400, 14150, 13280, 15900, 17240, 16480, 18900, 21060, 19340, 17820, 20480, 9120];
const lastYear = [11800, 12600, 13900, 14200, 15100, 15800, 16200, 17900, 18600, 17100, 18300, 19800];
const weeks: BarChartDatum[] = takings.map((v, i) => {
  const date = Date.UTC(2026, 9, 12 + i * 7);
  return { key: String(date), label: `Week of ${day.format(date)}`, axisLabel: day.format(date), values: { now: v, then: lastYear[i] }, partial: i === 11 };
});

const moves = [320, 410, -120, 260, -340, -90, 480, 610, 150, -210, 390, 540];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const members: BarChartDatum[] = moves.map((v, i) => ({ key: months[i]!, label: `${months[i]} 2026`, axisLabel: months[i], values: { net: v } }));

const thousands = (v: number) => (v === 0 ? "£0" : `£${Number((v / 1000).toFixed(1))}k`);

function Proof({ state }: { state: string }) {
  if (state === "two")
    return (
      <Tray title="Takings, against last year" note="Weekly, October to December">
        <BarChart
          label="Weekly takings, this year and last"
          categoryLabel="Week"
          data={weeks}
          series={[
            { key: "now", label: "2026" },
            { key: "then", label: "2025", quiet: true },
          ]}
          format={pounds}
          formatTick={thousands}
          height={220}
        />
      </Tray>
    );
  if (state === "below")
    return (
      <Tray title="Members joined, less those who left" note="Each month of 2026" figure="+2,400">
        <BarChart label="Net new members" categoryLabel="Month" data={members} series={[{ key: "net", label: "Net new members" }]} height={220} hint="Press a month to measure from it" />
      </Tray>
    );
  return (
    <Tray title="Takings" note="Weekly, October to December" figure={inPounds.format(takings.reduce((a, b) => a + b, 0))}>
      <BarChart label="Weekly takings" categoryLabel="Week" data={weeks} series={[{ key: "now", label: "Takings" }]} format={pounds} formatTick={thousands} height={220} hint="Press a week to measure from it" defaultBaseline={state === "raised" ? 16480 : 0} />
    </Tray>
  );
}

const small = weeks.slice(2, 10).map((d) => ({ ...d, axisLabel: undefined, label: d.axisLabel! }));
const stops = [0, 15900, 18900, 13280];

/** Tile: the baseline rises to another bar, and every bar is measured from there. */
function Tile({ run }: { run: number }) {
  const [from, setFrom] = useState(0);
  useEffect(() => {
    if (run) setFrom(stops[run % stops.length]!);
  }, [run]);
  return (
    <div className="w-[236px]">
      <BarChart label="Weekly takings" data={small} series={[{ key: "now", label: "Takings" }]} format={pounds} formatTick={thousands} height={92} hint={false} baseline={from} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
