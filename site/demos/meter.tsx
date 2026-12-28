"use client";

import { useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Meter, type MeterSegment } from "@/registry/moonlit/meter";
import type { Demo } from "./types";
import { part } from "@/site/parts/meter";

const before: MeterSegment[] = [
  { label: "Print-ready PDFs", value: 96.4, pattern: "solid" },
  { label: "Proof scans", value: 48.2, pattern: "dashed" },
  { label: "Archive", value: 27.8, pattern: "hatched" },
];
const after: MeterSegment[] = [
  { label: "Print-ready PDFs", value: 96.4, pattern: "solid" },
  { label: "Proof scans", value: 21.5, pattern: "dashed" },
  { label: "Archive", value: 27.8, pattern: "hatched" },
];

function Storage() {
  const [tidied, setTidied] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <Meter
        label="Proof storage"
        max={200}
        unit="GB"
        format={{ maximumFractionDigits: 1 }}
        threshold={{ value: 180, label: "Warning level" }}
        segments={tidied ? after : before}
      />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-[13px]/[18px] text-muted-foreground">
          {tidied ? "212 scans older than 90 days removed." : "212 scans are older than 90 days."}
        </p>
        <Button variant="secondary" size="sm" onClick={() => setTidied((t) => !t)}>
          {tidied ? "Restore scans" : "Remove old scans"}
        </Button>
      </div>
    </div>
  );
}

function Press() {
  const [extra, setExtra] = useState(6);
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <Meter
        label="Press hours this week"
        max={40}
        unit="h"
        threshold={{ value: 34, label: "Overtime mark" }}
        segments={[
          { label: "Booked runs", value: 22, pattern: "solid" },
          { label: "Proofing", value: 8, pattern: "dashed" },
          { label: "Rush jobs", value: extra, pattern: "hatched" },
        ]}
      />
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">{extra} h of rush jobs</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setExtra((x) => Math.max(0, x - 2))} disabled={extra === 0}>
            − 2 h
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setExtra((x) => Math.min(16, x + 2))} disabled={extra === 16}>
            + 2 h
          </Button>
        </div>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "press" ? <Press /> : <Storage />;
}

/** Tile: the shares are laid down again, left to right. */
function Tile({ run }: { run: number }) {
  return (
    <div className="w-[220px] [&_[data-slot=moon-meter-legend]]:hidden [&_[data-slot=moon-meter-threshold-label]]:hidden">
      <Meter key={run} entrance={run > 0} label="Proof storage" max={200} unit="GB" format={{ maximumFractionDigits: 0 }} threshold={{ value: 180, label: "Warning" }} segments={before} />
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="mb-2 flex justify-between text-sm text-gray-700 dark:text-gray-300">
        <span>Storage</span>
        <span>172.4 / 200 GB</span>
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
        <div className="bg-blue-600" style={{ width: "48%" }} />
        <div className="bg-purple-500" style={{ width: "24%" }} />
        <div className="bg-amber-400" style={{ width: "14%" }} />
      </div>
      <div className="mt-3 flex gap-4 text-xs text-gray-500">
        <span>● PDFs</span>
        <span>● Scans</span>
        <span>● Archive</span>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
