"use client";

import { useEffect, useState } from "react";
import { Uptime, type UptimeService } from "@/registry/moonlit/uptime";
import { part } from "@/site/parts/uptime";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const services: UptimeService[] = [
  {
    id: "api",
    name: "API",
    incidents: [
      { start: "2026-12-08T14:05Z", end: "2026-12-08T17:20Z", kind: "down", note: "A certificate ran out" },
      { start: "2026-11-11T02:10Z", end: "2026-11-11T03:40Z", kind: "slow", note: "A long backup" },
    ],
  },
  {
    id: "pay",
    name: "Payments",
    incidents: [
      { start: "2026-12-08T14:30Z", end: "2026-12-08T19:10Z", kind: "slow", note: "Waiting on the API" },
      { start: "2026-10-24T09:00Z", end: "2026-10-24T09:50Z", kind: "down", note: "The bank's side" },
    ],
  },
  { id: "mail", name: "Email", incidents: [{ start: "2026-12-08T15:10Z", end: "2026-12-08T22:45Z", kind: "slow", note: "Clearing the queue" }, { start: "2026-12-21T20:00Z", end: "2026-12-22T05:30Z", kind: "slow", note: "Planned move" }] },
  { id: "web", name: "Website", incidents: [] },
];

function Proof({ state }: { state: string }) {
  const [day, setDay] = useState<string | null>(state === "open" ? "2026-12-08" : null);
  return (
    <Tray title={state === "one" ? "Search" : "All systems working"} note={state === "one" ? "Last 60 days" : "Checked every minute, times in UTC"}>
      {state === "one" ? (
        <Uptime label="Search uptime" services={[{ id: "s", name: "Search", incidents: [{ start: "2026-12-29T18:15Z", kind: "slow", note: "Rebuilding the index" }] }]} days={60} end="2026-12-30" />
      ) : (
        <Uptime label="Uptime" services={services} end="2026-12-30" openDay={day} onOpenDayChange={setDay} />
      )}
    </Tray>
  );
}

const stops = [null, "2026-12-08", "2026-12-21"];
/** Tile: a day opens in every service, then the next, then closes. */
function Tile({ run }: { run: number }) {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    if (run) setDay(stops[run % stops.length]!);
  }, [run]);
  return (
    <div className="w-[240px] [&_.moon-uptime-foot]:hidden!">
      <Uptime services={services.slice(0, 2)} days={42} end="2026-12-30" openDay={day} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
