"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { DataGrid, type DataGridColumn } from "@/registry/moonlit/data-grid";
import { part } from "@/site/parts/data-grid";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

type Order = { id: string; who: string; what: string; state: string; day: string; total: number };
const first = "Ada Bea Cal Dev Ede Fay Gil Hana Ines Jon Kit Lena Mei Nor Otis Pia Quin Ravi Sol Tom Una Vic Wren Yara Zed".split(" ");
const last = "Abbot Barlow Costa Dunn Ellery Frost Goss Hale Ito Jessop Kerr Lind Marlow Nye Osei Patel Quill Roe Shaw Tanaka Underhill Voss Whitlock Yates".split(" ");
const things = ["Calendar", "Notebook", "Postcards", "Poster", "Print, framed", "Print, small", "Stickers", "Tote bag"];
const states = ["Paid", "Packed", "Sent", "Returned"];

const never = () => () => {};
/** The same orders every time: many small ones, and a few very large. */
function make(n: number): Order[] {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, (_, i) => {
    const u = next();
    const total = Math.round((5 + 34 * next() + 150 * u ** 5 + (u > 0.97 ? 260 * next() : 0) + (u > 0.997 ? 900 * next() : 0)) * 100) / 100;
    const day = new Date(Date.UTC(2026, 0, 1 + Math.floor((i / n) * 364))).toISOString().slice(0, 10);
    return { id: `${20001 + i}`, who: `${first[Math.floor(next() * first.length)]} ${last[Math.floor(next() * last.length)]}`, what: things[Math.floor(next() ** 1.4 * things.length)]!, state: i > n - 160 ? states[i % 3]! : next() > 0.965 ? "Returned" : "Sent", day, total };
  });
}
const pounds = { style: "currency", currency: "GBP" } as const;
const columns: DataGridColumn<Order>[] = [
  { key: "who", header: "Customer", editable: true, check: (v) => (v ? undefined : "An order needs a name.") },
  { key: "what", header: "Bought", type: "choice", options: things, editable: true },
  { key: "day", header: "Ordered", type: "date", editable: true },
  { key: "state", header: "State", type: "choice", options: states, editable: true },
  { key: "total", header: "Total", type: "number", format: pounds, editable: true, check: (v) => (typeof v === "number" && v < 0 ? "It can’t be less than nothing." : undefined) },
];

function Proof({ state }: { state: string }) {
  const rows = useMemo(() => make(state === "few" ? 6 : 10000), [state]);
  // rows are taller for a finger, and all six are to be seen
  const finger = useSyncExternalStore(never, () => matchMedia("(pointer: coarse)").matches, () => false);
  if (state === "empty")
    return (
      <Tray title="Orders" note="A new shop" wide>
        <DataGrid label="Orders" noun="orders" columns={columns} rows={[]} rowKey={(r: Order) => r.id} height={260} />
      </Tray>
    );
  return (
    <Tray title="Orders" note={state === "few" ? "This morning" : "Everything sold in 2026"} wide>
      <DataGrid
        label="Orders"
        noun="orders"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        height={state === "few" ? (finger ? 299 : 260) : 460}
        defaultSort={state === "few" ? null : state === "days" ? { key: "day", desc: true } : { key: "total", desc: true }}
        defaultSelected={state === "chosen" ? rows.filter((r) => r.total > 900 || r.id === "20411").map((r) => r.id) : undefined}
      />
    </Tray>
  );
}

const small: DataGridColumn<Order>[] = [
  { key: "who", header: "Customer", width: 118 },
  { key: "total", header: "Total", type: "number", format: pounds, width: 86 },
];
/** Tile: down the column, to where it goes flat, and back. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => make(2000), []);
  useEffect(() => {
    if (!run) return;
    box.current?.querySelector("[role=grid]")?.scrollTo({ top: run % 2 ? 900 * 34 : 0, behavior: "smooth" });
  }, [run]);
  return (
    <div ref={box} className="w-[284px]">
      <DataGrid label="Orders" columns={small} rows={rows} rowKey={(r) => r.id} selectable={false} defaultSort={{ key: "total", desc: true }} height={186} hideStatus />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
