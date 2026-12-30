"use client";

import { useEffect, useState } from "react";
import { Surface } from "@/registry/moonlit/surface";
import { part } from "@/site/parts/surface";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
const hill = (h: number, at: number, wide: number) => Math.exp(-(((h - at) / wide) ** 2));
/** A shop: a lunchtime hill that grows to Friday, a late Saturday, a quiet Sunday. */
const visitors = days.map((_, d) => {
  const lunch = [150, 170, 190, 230, 300, 210, 90][d]!;
  const evening = [70, 80, 95, 150, 210, 330, 60][d]!;
  return hours.map((_, h) => Math.round(8 + lunch * hill(h, d > 4 ? 13.5 : 12.4, 2.5) + evening * hill(h, d === 5 ? 18.5 : 17.6, 2.2) + 9 * Math.abs(Math.sin(h * 2.3 + d * 1.7))));
});

function Proof({ state }: { state: string }) {
  return (
    <Tray title="People in the shop" note="By day and hour, average week">
      <Surface label="People in the shop by day and hour" rows={days} columns={hours} values={visitors} defaultCut={state === "whole" ? 6 : 4} defaultFacing={state === "facing"} />
    </Tray>
  );
}

const poses = [
  { cut: 5, facing: false },
  { cut: 4, facing: true },
  { cut: 2, facing: false },
];
/** Tile: the block is cut, faced, and stepped back from. */
function Tile({ run }: { run: number }) {
  const [pose, setPose] = useState(poses[0]!);
  useEffect(() => {
    if (run) setPose(poses[run % poses.length]!);
  }, [run]);
  return (
    <div className="w-[250px] [&_.moon-surface-tools]:hidden!">
      <Surface label="People in the shop" rows={days} columns={hours} values={visitors} height={130} cut={pose.cut} facing={pose.facing} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
