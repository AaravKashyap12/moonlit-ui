"use client";

import { useEffect, useRef, useState } from "react";
import { TablePicker, type DiningTable, type Noise } from "@/registry/moonlit/table-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/tables";

const tables: DiningTable[] = [
  { id: "1", x: 58, y: 48, seats: 2, taken: [["18:00", "19:30"], ["21:00", "22:45"]] },
  { id: "2", x: 58, y: 120, seats: 2, taken: [["20:45", "22:30"]] },
  { id: "3", x: 60, y: 196, seats: 4, taken: [["19:15", "21:15"]] },
  { id: "4", x: 150, y: 70, seats: 4, taken: [["18:30", "20:30"]] },
  { id: "5", x: 152, y: 152, seats: 4, taken: [["20:30", "22:30"]] },
  { id: "6", x: 142, y: 238, seats: 2 },
  { id: "7", x: 236, y: 108, seats: 2, taken: [["19:45", "21:45"]] },
  { id: "8", x: 232, y: 178, seats: 4, taken: [["17:30", "19:00"]] },
  { id: "9", x: 300, y: 62, seats: 2, taken: [["18:45", "20:15"]] },
  { id: "10", x: 324, y: 144, seats: 4, taken: [["19:00", "20:45"]] },
  { id: "11", x: 322, y: 244, seats: 8, long: true, taken: [["19:30", "22:30"]] },
  { id: "12", x: 396, y: 84, seats: 2 },
];
const noises: Noise[] = [
  { x: 340, y: 0, loud: 0.5, name: "Bar" },
  { x: 440, y: 176, loud: 0.82, name: "Kitchen" },
];
const room = { tables, noises, windows: [[22, 78], [92, 148], [166, 226]] as [number, number][], door: { x: 78, y: 300 }, dark: "20:15" };

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <TablePicker key={state} {...room} defaultParty={state === "late" ? 4 : state === "full" ? 8 : 2} defaultTime={state === "late" ? "21:00" : state === "full" ? "20:00" : "19:00"} defaultValue={state === "evening" ? "2" : null} />
    </div>
  );
}

/** Tile: the evening goes by. */
function Tile({ run }: { run: number }) {
  const [t, setT] = useState("19:00");
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const later = ["17:30", "18:15", "19:00", "19:45", "20:30", "21:15", "19:00"].map((v, i) => window.setTimeout(() => setT(v), 80 + i * 380));
    return () => {
      later.forEach(clearTimeout);
      setT("19:00");
    };
  }, [run]);
  return (
    <div className="h-[350px] w-[450px] overflow-clip" style={{ zoom: 0.6 }}>
      <TablePicker {...room} time={t} value="2" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
