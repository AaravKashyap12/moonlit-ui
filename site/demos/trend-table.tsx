"use client";

import { useEffect, useState } from "react";
import { TrendTable, type TrendRow } from "@/registry/moonlit/trend-table";
import { part } from "@/site/parts/trend-table";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weeks = Array.from({ length: 40 }, (_, i) => day.format(Date.UTC(2026, 2, 30 + i * 7)));
/** Lines through a few points, with a little life in them. The same every time. */
const line = (seed: number, ...points: number[]) =>
  weeks.map((_, i) => {
    const at = (i / (weeks.length - 1)) * (points.length - 1);
    const k = Math.min(points.length - 2, Math.floor(at));
    const base = points[k]! + (points[k + 1]! - points[k]!) * (at - k);
    return Math.round(base * (1 + 0.035 * Math.sin(i * 0.8 + seed) + 0.018 * Math.sin(i * 1.7 + seed * 3)));
  });
const shop: TrendRow[] = [
  { id: "posters", label: "Posters", values: line(1, 210, 230, 260, 330, 350, 360) },
  { id: "cards", label: "Postcards", values: line(2, 640, 610, 560, 480, 560, 700) },
  { id: "books", label: "Notebooks", values: line(3, 420, 450, 440, 400, 380, 405) },
  { id: "calendars", label: "Calendars", values: line(4, 150, 60, 44, 52, 96, 118) },
  { id: "bags", label: "Tote bags", values: line(5, 180, 240, 310, 300, 250, 214) },
  { id: "stickers", label: "Stickers", values: line(6, 900, 940, 930, 980, 990, 1010) },
];
const site: TrendRow[] = [
  { id: "home", label: "Home page", values: line(2, 1400, 1300, 1180, 1220, 1100, 940), better: "less" },
  { id: "search", label: "Search", values: line(5, 380, 420, 610, 700, 520, 460), better: "less" },
  { id: "pay", label: "Paying, with everything the bank has to say about it", values: line(3, 2100, 2050, 2200, 2400, 2700, 2650), better: "less" },
];

function Proof({ state }: { state: string }) {
  if (state === "less")
    return (
      <Tray title="How long pages take" note="Weekly, so less is better">
        <TrendTable label="How long pages take" rowLabel="Page" rows={site} dates={weeks} format={{ style: "unit", unit: "millisecond" }} />
      </Tray>
    );
  return (
    <Tray title="What sells" note="Weekly, since the spring">
      <TrendTable label="What sells, week by week" rowLabel="Product" rows={shop} dates={weeks} defaultSince={state === "early" ? 3 : 24} />
    </Tray>
  );
}

const days = [27, 12, 2];
/** Tile: the day moves back, and the rows change places. */
function Tile({ run }: { run: number }) {
  const [since, setSince] = useState(27);
  useEffect(() => {
    if (run) setSince(days[run % days.length]!);
  }, [run]);
  return (
    <div className="w-[254px] [&_.moon-trend-words]:hidden!">
      <TrendTable label="What sells" rowLabel="Product" rows={shop.slice(0, 3)} dates={weeks} since={since} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
