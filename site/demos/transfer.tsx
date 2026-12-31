"use client";

import { useEffect, useRef, useState } from "react";
import { TransferList, type TransferChange, type TransferItem } from "@/registry/moonlit/transfer-list";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/transfer";

const people: TransferItem[] = [
  { id: "ada", label: "Ada Brandt", detail: "Printing" },
  { id: "bea", label: "Bea Castellanos", detail: "Binding" },
  { id: "dov", label: "Dov Harel", detail: "Accounts" },
  { id: "ines", label: "Ines Moreau", detail: "Design" },
  { id: "jun", label: "Jun Okada", detail: "Printing" },
  { id: "kofi", label: "Kofi Mensah", detail: "Owner", locked: "Kofi owns the studio, and always has a key." },
  { id: "lena", label: "Lena Voss", detail: "Paper" },
  { id: "omar", label: "Omar Siddiqui", detail: "Post" },
  { id: "priya", label: "Priya Nair", detail: "Design" },
  { id: "sara", label: "Sara Lindqvist", detail: "Binding" },
  { id: "theo", label: "Theo Lambert", detail: "Words" },
  { id: "wren", label: "Wren Achebe", detail: "Printing" },
];
const had = ["kofi", "ada", "sara", "omar"];
const cost = ({ added, removed }: TransferChange) => {
  const n = added.length - removed.length;
  return n ? `£${Math.abs(n) * 12} a month ${n > 0 ? "more" : "less"}.` : "It costs the same.";
};
const words = "apricot barley cardamom chicory dill endive fennel ginger hazelnut juniper kale leek marjoram nettle oregano parsley quince rosemary sorrel tarragon thyme vanilla walnut yarrow".split(" ");
const seeds: TransferItem[] = words.flatMap((w, i) => [
  { id: w, label: w[0].toUpperCase() + w.slice(1), detail: `Drawer ${1 + (i % 6)}` },
  { id: `${w}2`, label: `${w[0].toUpperCase() + w.slice(1)}, late`, detail: `Drawer ${1 + ((i + 3) % 6)}` },
]);

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[540px]">
      {state === "long" ? (
        <TransferList items={seeds} defaultValue={["dill", "fennel", "kale", "sorrel"]} from="In the shop" to="On the order" empty="Nothing yet. Press a seed to order it." />
      ) : (
        <TransferList key={state} items={state === "empty" ? people.map((p) => ({ ...p, locked: undefined })) : people} saved={state === "empty" ? [] : had} defaultValue={state === "empty" ? [] : state === "start" ? had : ["kofi", "ada", "omar", "theo", "ines"]} from="No key" to="Has a key" note={cost} onSave={() => new Promise((r) => setTimeout(r, 500))} />
      )}
    </div>
  );
}

/** The names in the preview are short, so they are drawn large enough to read. */
const few = [["ada", "Ada"], ["bea", "Bea"], ["dov", "Dov"], ["ines", "Ines"], ["jun", "Jun"], ["kofi", "Kofi"], ["omar", "Omar"]].map(([id, label]) => ({ id, label }));
const kept = ["kofi", "ada", "omar"];
/** Tile: one goes across and leaves its place. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState([...kept, "bea"]);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV(kept);
    const t = window.setTimeout(() => setV([...kept, "bea"]), 700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[440px] [&_.moon-transfer-back]:text-[0px]! [&_.moon-transfer-detail]:hidden [&_.moon-transfer-find]:hidden [&_.moon-transfer-foot]:hidden [&_.moon-transfer-lists]:h-[262px]" style={{ zoom: 0.59 }}>
      <TransferList items={few} value={v} saved={kept} from="No key" to="Has a key" note={cost} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
