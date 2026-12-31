"use client";

import { Minus, Plus, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { TransferList, type TransferChange, type TransferItem } from "@/registry/moonlit/transfer-list";
import { cn } from "@/lib/utils";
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
const lists = [["No key", ["Bea", "Dov", "Ines", "Jun"]], ["Has a key", ["Ada", "Kofi", "Omar"]]] as const;
/** Tile: one goes across, and leaves its place behind it. */
function Tile({ run }: { run: number }) {
  const [over, setOver] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOver(false);
    const t = window.setTimeout(() => setOver(true), 700);
    return () => (window.clearTimeout(t), setOver(true));
  }, [run]);
  const slow = "transition-[translate,opacity,background-color,box-shadow] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) motion-reduce:transition-none";
  const row = "relative flex h-[34px] items-center justify-between rounded-[8px] px-2.5";
  return (
    <div className="flex w-[258px] gap-1 rounded-[16px] bg-muted p-1 text-[13px] text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      {lists.map(([title, names], side) => (
        <div key={title} className="h-[184px] flex-1 rounded-[12px] bg-card p-1 shadow-(--moon-elevation-sheet)">
          <p className="flex justify-between px-2.5 pt-1.5 pb-1 text-[12.5px]/[18px]"><span className="font-semibold">{title}</span><span className="text-muted-foreground tabular-nums">{side ? (over ? 4 : 3) : over ? 3 : 4}</span></p>
          {side === 0 && names.map((n, i) => (
            <p key={n} className={cn(row, slow, i === 0 && over && "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]")}>
              <span className="font-medium">{n}</span>{i === 0 && over ? <Undo2 aria-hidden className="size-3.5" /> : <Plus aria-hidden className="size-3.5 text-muted-foreground" />}
            </p>
          ))}
          {side === 1 && (
            <div className="relative">
              <p className={cn(row, slow, "bg-(--moon-brand)/10 shadow-[inset_0_0_0_1px_rgb(from_var(--moon-brand)_r_g_b/0.35)]", !over && "-translate-x-[127px] opacity-0")}><span className="font-medium">Bea</span><Minus aria-hidden className="size-3.5 text-muted-foreground" /></p>
              <div className={cn(slow, !over && "-translate-y-[34px]")}>
                {names.map((n) => <p key={n} className={row}><span className="font-medium">{n}</span><Minus aria-hidden className="size-3.5 text-muted-foreground" /></p>)}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
