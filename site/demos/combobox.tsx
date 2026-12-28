"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronsUpDown, X } from "lucide-react";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "@/registry/moonlit/combobox";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { cn } from "@/lib/utils";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/combobox";

type Client = { value: string; label: string; city: string };

const clients: Client[] = [
  { value: "northfield", label: "Northfield Studio", city: "Leeds" },
  { value: "halden", label: "Halden Press", city: "Oslo" },
  { value: "orrery", label: "Orrery Press", city: "Edinburgh" },
  { value: "quay", label: "Quay Architects", city: "Rotterdam" },
  { value: "kiln", label: "Kiln Studio", city: "Lisbon" },
  { value: "marlow", label: "Marlow Type Foundry", city: "Antwerp" },
  { value: "fennel", label: "Fennel & Rye Bakery", city: "Copenhagen" },
  { value: "atlas", label: "Atlas Bindery", city: "Ghent" },
  { value: "vellum", label: "Vellum Studio", city: "Porto" },
  { value: "sable", label: "Sable Print Works", city: "Glasgow" },
];

function ClientCombobox({ defaultValue, defaultInputValue, defaultOpen }: { defaultValue?: Client; defaultInputValue?: string; defaultOpen?: boolean }) {
  const [chosen, setChosen] = useState<Client | null>(defaultValue ?? null);
  return (
    <>
      <Combobox<Client>
        items={clients}
        defaultValue={defaultValue}
        defaultInputValue={defaultInputValue}
        defaultOpen={defaultOpen}
        onValueChange={(v) => setChosen(v)}
      >
        <ComboboxInput placeholder="Search clients" />
        <ComboboxContent empty={(q) => (q ? <>No client matches “{q}”. Check the spelling, or add them from Clients.</> : "No clients yet.")}>
          {(c: Client) => (
            <ComboboxItem key={c.value} value={c} description={c.city}>
              {c.label}
            </ComboboxItem>
          )}
        </ComboboxContent>
      </Combobox>
      <p role="status" aria-live="polite" className="sr-only">
        {chosen ? `${chosen.label} chosen.` : ""}
      </p>
    </>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <h3 className="mb-5 text-[24px]/[28px] tracking-[-0.02em] text-foreground">Bill to</h3>
      <Field>
        <FieldLabel>Client</FieldLabel>
        {state === "empty" ? (
          <ClientCombobox defaultInputValue="Brightwater" />
        ) : (
          <ClientCombobox defaultValue={clients[0]} />
        )}
        <FieldDescription>
          {state === "empty" ? (
            "Nobody by that name yet. Clear it to browse all ten."
          ) : (
            <Tip touch="Type a name, or tap the arrows to browse all ten.">Type a name, or press ↓ to browse all ten.</Tip>
          )}
        </FieldDescription>
      </Field>
    </div>
  );
}

const tileRows = ["Northfield Studio", "Kiln Studio", "Vellum Studio"];

/** Tile: "studio" is typed; the hairline marker glides down a row, then back. */
function Tile({ run }: { run: number }) {
  const [row, setRow] = useState(0);
  const [glide, setGlide] = useState(false);
  useEffect(() => {
    if (!run) return;
    setGlide(true);
    const a = setTimeout(() => setRow(1), 120);
    const b = setTimeout(() => setRow(2), 520);
    const c = setTimeout(() => setRow(0), 1400);
    return () => [a, b, c].forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[210px]">
      <div className="moon-combo-field h-9">
        <span className="flex-1 pl-3 text-sm">studio</span>
        <span className="moon-combo-icon-button">
          <X className="size-3.5" strokeWidth={2} />
        </span>
        <span className="moon-combo-icon-button mr-1">
          <ChevronsUpDown className="size-3.5" />
        </span>
        <span aria-hidden data-slot="moon-combobox-rule" style={{ transform: "scaleX(1)", opacity: 1 }} />
      </div>
      <div className="moon-combo-card mt-1.5 min-w-0">
        <div className="moon-combo-sheet">
          <span
            aria-hidden
            className="moon-combo-marker"
            data-shown=""
            data-glide={glide ? "" : undefined}
            style={{ transform: `translateY(${3 + row * 30 + 9}px) scaleY(12)` }}
          />
          {tileRows.map((label, i) => {
            const at = label.toLowerCase().indexOf("studio");
            return (
              <div key={label} className="moon-combo-row min-h-[30px]" data-highlighted={row === i ? "" : undefined}>
                <span className="col-start-2 truncate text-[13px]">
                  <span className="text-muted-foreground">{label.slice(0, at)}</span>
                  <span className="text-foreground">{label.slice(at)}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const rows = state === "empty" ? [] : clients.slice(0, 4);
  return (
    <div className="mx-auto flex w-full max-w-[280px] flex-col gap-1.5">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Client</span>
      <div className="flex h-9 items-center justify-between rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
        {state === "empty" ? "Brightwater" : "Northfield Studio"}
        <ChevronDown className="size-4 text-gray-400" />
      </div>
      <div className="rounded-md border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-800 dark:bg-gray-900">
        {rows.length === 0 && <div className="px-2 py-1.5 text-sm text-gray-500">No results</div>}
        {rows.map((c, i) => (
          <div key={c.value} className={cn("rounded px-2 py-1.5 text-sm text-gray-700 dark:text-gray-200", i === 0 && "bg-gray-100 dark:bg-gray-800")}>
            {c.label}
          </div>
        ))}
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
