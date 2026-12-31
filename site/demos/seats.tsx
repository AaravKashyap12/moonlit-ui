"use client";

import { useEffect, useRef, useState } from "react";
import { SeatPicker, type SeatRow } from "@/registry/moonlit/seat-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/seats";

const theatre: SeatRow[] = [
  { id: "A", seats: 10, price: 42 },
  { id: "B", seats: 12, price: 42, aisles: [3, 9] },
  { id: "C", seats: 14, price: 58, aisles: [4, 10] },
  { id: "D", seats: 14, price: 58, aisles: [4, 10] },
  { id: "E", seats: 16, price: 58, aisles: [4, 12] },
  { id: "F", seats: 16, price: 58, aisles: [4, 12] },
  { id: "G", seats: 16, price: 42, aisles: [4, 12] },
  { id: "H", seats: 16, price: 34, aisles: [4, 12] },
];
const span = (row: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${row}${a + i}`);
const taken = [...span("A", 4, 5), "A9", ...span("B", 5, 8), "B12", ...span("C", 1, 2), ...span("C", 6, 9), ...span("D", 3, 6), ...span("D", 9, 10), "D14", ...span("E", 5, 6), ...span("E", 10, 13), ...span("F", 1, 2), ...span("F", 7, 8), "F12", ...span("G", 6, 11), ...span("H", 3, 4), ...span("H", 9, 10)];

function Show({ title, when, children }: { title: string; when: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <p className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-[13px]/[18px]">
        <span className="text-[16px]/[22px] font-[570] tracking-[-0.015em] text-foreground">{title}</span>
        <span className="text-muted-foreground">{when}</span>
      </p>
      {children}
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "cinema") return <Show title="Night Train North" when="Screen 2, Sunday 18:10"><SeatPicker scene="screen" plan={theatre.map((r) => ({ ...r, price: "EF".includes(r.id) ? 14 : 11 }))} taken={taken} defaultParty={3} /></Show>;
  if (state === "yours") return <Show title="The Boat on the Mere" when="Friday, 20:00"><SeatPicker plan={theatre} taken={taken} picture="/art/sheet-mere.avif" currency="EUR" locale="de-DE" defaultValue={["F9", "F10"]} /></Show>;
  return <Show title="The Hare and the Moon" when="Saturday, 19:30"><SeatPicker key={state} plan={theatre} taken={taken} defaultValue={state === "chosen" ? ["E7", "E8"] : []} /></Show>;
}

const seats = [["C11", "C12"], ["A6", "A7"], ["B1", "B2"], ["B10", "B11"]];

/** Tile: walks to another pair of seats, and the stage is seen from there. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % seats.length);
  }, [run]);
  return (
    // the view from the seat, and the first rows under it: the rest of the house is on its page
    <div className="h-[252px] w-[330px] overflow-clip [mask-image:linear-gradient(black_calc(100%-22px),transparent)] [&_.moon-seats-name]:hidden [&_.moon-seats-view]:aspect-auto! [&_.moon-seats-view]:h-[112px]!" style={{ zoom: 0.79 }}>
      <SeatPicker plan={theatre} taken={taken} value={seats[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
