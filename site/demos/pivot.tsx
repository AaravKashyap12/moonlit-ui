"use client";

import { useEffect, useState } from "react";
import { Pivot, type PivotField, type PivotRecord } from "@/registry/moonlit/pivot";
import { part } from "@/site/parts/pivot";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

/** Three carriers. One has most of the far parcels, and nobody would guess what that does to its figure. */
function parcels(): PivotRecord[] {
  const near: Record<string, number> = { Corvid: 0.72, Fleet: 0.22, Larkway: 0.5 };
  const good: Record<string, number> = { Corvid: 0, Fleet: 0.055, Larkway: -0.03 };
  const many: Record<string, number> = { Corvid: 5200, Fleet: 4600, Larkway: 3100 };
  return Object.keys(many).flatMap((carrier) =>
    ["Near", "Far"].flatMap((distance, d) =>
      ["Spring", "Summer", "Autumn", "Winter"].flatMap((season, s) =>
        ["Light", "Heavy"].map((weight, k) => {
          const count = Math.round(many[carrier]! * (d ? 1 - near[carrier]! : near[carrier]!) * [0.22, 0.2, 0.25, 0.33][s]! * [0.64, 0.36][k]!);
          const share = [0.93, 0.76][d]! + good[carrier]! * [0.7, 1.4][d]! - [0, 0, 0.01, 0.045][s]! - [0, 0.02][k]!;
          return { carrier, distance, season, weight, count, ontime: Math.round(count * share) };
        }),
      ),
    ),
  );
}
const records = parcels();
const fields: PivotField[] = [
  { key: "carrier", label: "Carrier" },
  { key: "distance", label: "Distance" },
  { key: "season", label: "Season" },
  { key: "weight", label: "Weight" },
];
const onTime = { label: "On time", of: "ontime", per: "count" } as const;

function Proof({ state }: { state: string }) {
  if (state === "sums")
    return (
      <Tray title="Parcels sent" note="Last year">
        <Pivot key={state} label="Parcels sent" records={records} fields={fields} measure={{ label: "Parcels", of: "count" }} defaultAcross="season" />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="Who gets there on time" note="From January">
        <Pivot key={state} label="Parcels on time" records={[]} fields={fields} measure={onTime} />
      </Tray>
    );
  return (
    <Tray title="Who gets there on time" note="Every parcel we sent last year">
      <Pivot key={state} label="Parcels on time" noun="parcels" records={records} fields={fields} measure={onTime} defaultAcross={state === "total" ? null : "distance"} defaultLevel={state === "same"} />
    </Tray>
  );
}

/** Tile: everybody is given the same mix, and two of them change places. */
function Tile({ run }: { run: number }) {
  const [level, setLevel] = useState(false);
  useEffect(() => {
    if (run) setLevel(run % 2 === 1);
  }, [run]);
  return (
    <div className="w-[252px] [&_.moon-pivot-words]:hidden!">
      <Pivot label="Parcels on time" noun="parcels" records={records} fields={fields} measure={onTime} defaultAcross="distance" level={level} hideFields />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
