"use client";

import { useEffect, useState } from "react";
import { Count } from "@/registry/moonlit/count";
import { SAMPLE_LEGS, Trip, type TripLeg } from "@/registry/moonlit/trip";
import { type TripRide, TripView } from "@/registry/moonlit/trip-view";
import type { Demo } from "./types";
import { part } from "@/site/parts/trip";

const at = (time: string) => new Date(`2027-06-04T${time}`);
const AIR: TripLeg[] = [
  { id: "1", by: "walk", from: "Home", to: "the stop", name: "the walk", leaves: at("07:20"), arrives: at("07:41") },
  { id: "2", by: "bus", from: "Mill Lane", to: "the airport", name: "the bus", change: 2, leaves: at("07:55"), arrives: at("08:50"), later: [{ leaves: at("08:25"), arrives: at("09:20") }, { leaves: at("08:55"), arrives: at("09:50") }] },
  { id: "3", by: "plane", from: "The airport", to: "Lisbon", name: "the plane", change: 60, leaves: at("10:30"), arrives: at("13:20"), later: [{ leaves: at("15:45"), arrives: at("18:35") }] },
  { id: "4", by: "car", from: "Lisbon", to: "the cottage", name: "the car", change: 30, leaves: at("14:05"), arrives: at("15:25"), later: [{ leaves: at("19:20"), arrives: at("20:40") }] },
];
const LAST = SAMPLE_LEGS.map((l) => (l.by === "boat" ? { ...l, later: [] } : l));
function Proof({ state }: { state: string }) {
  if (state === "air") return <Trip key={state} legs={AIR} className="mx-auto max-w-[860px]" />;
  return <Trip key={state} legs={state === "lost" ? LAST : undefined} earlier={state === "lost" ? { leaves: new Date(2027, 2, 12, 8, 10), arrives: new Date(2027, 2, 12, 9, 52) } : undefined} defaultLate={state === "plan" ? undefined : 40} className="mx-auto max-w-[860px]" />;
}

const ride = (by: TripRide["by"], from: string, to: string, leaves: number, arrives: number, plan: [number, number] = [leaves, arrives], late = 0): TripRide => ({ by, from, to, leaves, arrives, plan, late, missed: plan[0] !== leaves });
const PLAN = [ride("boat", "Aske", "Norhavn", 14.75, 17.75), ride("bus", "Norhavn", "the house", 18.2, 18.8)];
const LATE = [ride("boat", "Aske", "Norhavn", 14.75, 18.5, [14.75, 17.75], 0.75), ride("bus", "Norhavn", "the house", 19.75, 20.35, [18.2, 18.8])];
/** Tile: the boat is late, the bus goes without you, and the next one is in the dark. */
function Tile({ run }: { run: number }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!run) return;
    const ts = [setTimeout(() => setLate(true), 150), setTimeout(() => setLate(false), 2900)];
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="relative h-[162px] overflow-hidden rounded-[13px]">
        <TripView className="absolute inset-0" rides={late ? LATE : PLAN} from={14.1} to={21.5} sun={{ rises: 6.3, sets: 18.1 }} moon={0.16} words={[124, 62]} scale={1.5} duration={1500} />
        <p className="absolute start-3 top-2 text-white">
          <span className="block text-[27px]/[30px] font-[540] tracking-[-0.04em] tabular-nums">
            <Count to={late ? 1221 : 1128} ms={1300} format={(m) => `${Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, "0")}`} />
          </span>
          <span className="block text-[11.5px]/[15px] font-[480]">at the house</span>
        </p>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
