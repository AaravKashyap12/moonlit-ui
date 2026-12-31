"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { DataAnswer, type LeftOut, type RowSum } from "@/registry/moonlit/data-answer";
import type { Demo } from "./types";
import { part } from "@/site/parts/data-answer";

type Invoice = { number: number; client: string; amount: number | null; what?: "draft" | "disputed" };
const INVOICES: Invoice[] = [
  { number: 2039, client: "Halden Press", amount: 4800 },
  { number: 2044, client: "Halden Press", amount: 1950 },
  { number: 2051, client: "Tern & Tide", amount: 3100 },
  { number: 2052, client: "Tern & Tide", amount: 2400 },
  { number: 2060, client: "Tern & Tide", amount: 3600, what: "draft" },
  { number: 2031, client: "Orchard Row", amount: 2750 },
  { number: 2047, client: "Orchard Row", amount: 900, what: "disputed" },
  { number: 2058, client: "Museum of Kites", amount: 1200 },
  { number: 2061, client: "Museum of Kites", amount: 640, what: "draft" },
  { number: 2062, client: "Museum of Kites", amount: null },
];
const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;
const client = (i: Invoice) => i.client;
const amount = (i: Invoice) => i.amount;
const LEFT: LeftOut<Invoice>[] = [
  { id: "drafts", label: "Left out drafts", rows: (i) => i.what === "draft" },
  { id: "disputed", label: "Left out what’s disputed", rows: (i) => i.what === "disputed" },
];
const says = ({ groups: [first], total }: RowSum<Invoice>) => (
  <>
    {first!.key}. They owe {pounds(first!.total)} of the {pounds(total)} that’s out.
  </>
);
const invoice = (i: Invoice) => `Invoice ${i.number}`;
const NONE: LeftOut<Invoice>[] = [];
const LONG = INVOICES.filter((i) => i.amount !== null).map((i) => ({ ...i, client: i.client === "Halden Press" ? "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch Printing and Binding" : i.client, amount: i.amount! * 1375 }));
const LONG_LEFT: LeftOut<Invoice>[] = [{ id: "d", label: "Left out everything that hasn’t been sent to anybody yet, and anything that’s only been talked about", rows: (i) => i.what === "draft" }];
const AR_LEFT: LeftOut<Invoice>[] = [{ id: "d", label: "دون المسودات", rows: (i) => i.what === "draft" }];

function State({ state }: { state: string }) {
  const base = { question: "Who owes us the most?", rows: INVOICES, by: client, value: amount, answer: says, row: invoice, format: pounds };
  switch (state) {
    case "rows":
      return <DataAnswer {...base} leftOut={LEFT} defaultOn={[]} />;
    case "plain":
      return <DataAnswer {...base} leftOut={NONE} rows={INVOICES.filter((i) => !i.what && i.amount)} />;
    case "empty":
      return <DataAnswer {...base} rows={[]} leftOut={NONE} />;
    case "long":
      return <DataAnswer {...base} rows={LONG} leftOut={LONG_LEFT} question="Who out of everybody we’ve ever sent anything to in Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch owes us the most, and by how much?" />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <DataAnswer {...base} rows={INVOICES.slice(0, 7)} question="من يدين لنا بأكثر؟" answer={({ groups: [g] }) => `${g!.key}: ${pounds(g!.total)}`} leftOut={AR_LEFT} words={{ took: "ما افترضه", did: (n, of) => `جمع ${n} من ${of}`, rows: (n, a) => `${n}، ${a}`, total: "المجموع" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <DataAnswer {...base} leftOut={LEFT} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: drafts are counted after all, the outline fills, and another comes first. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOn(true);
    const t = window.setTimeout(() => setOn(false), 700);
    return () => clearTimeout(t);
  }, [run]);
  const rows: [string, number, number][] = [
    ["Halden Press", 6750, 0],
    ["Tern & Tide", 5500, 3600],
    ["Orchard Row", 2750, 900],
  ];
  const sorted = [...rows].sort((a, b) => (on ? b[1] - a[1] : b[1] + b[2] - a[1] - a[2]));
  return (
    <div className="moon-data w-[236px] !bg-transparent !shadow-none">
      <ul className="moon-data-bars relative h-[156px] !p-0">
        {rows.map((r) => (
          <li key={r[0]} className="absolute inset-x-0 transition-transform duration-[640ms] ease-(--moon-ease-quiet)" style={{ transform: `translateY(${sorted.indexOf(r) * 52}px)` }}>
            <div className="grid grid-cols-[1fr_auto] gap-y-[5px]">
              <span>{r[0]}</span>
              <strong className="font-[560]">{pounds(on ? r[1] : r[1] + r[2])}</strong>
              <i className="col-span-2 flex h-3 gap-0.5" style={{ "--data-counted": `${((on ? r[1] : r[1] + r[2]) / 9100) * 100}%`, "--data-out": on && r[2] ? `${(r[2] / 9100) * 100}%` : "0%" } as React.CSSProperties}>
                <i />
                <i />
              </i>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
