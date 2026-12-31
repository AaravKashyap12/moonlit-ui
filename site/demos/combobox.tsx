"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronsUpDown } from "lucide-react";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "@/registry/moonlit/combobox";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { Pencil } from "@/registry/moonlit/pencil";
import { cn } from "@/lib/utils";
import { Room, typeInto, useArrival, useRoom } from "./room";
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

function Proof({ state }: { state: string }) {
  const adding = state === "empty";
  const [room, setRoom] = useRoom();
  const card = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(clients);
  const [chosen, setChosen] = useState<Client | null>(null);
  // a few letters are typed once, to be seen; the reader's own press or key takes over
  const [open, setOpen] = useState(false);
  const theirs = useArrival(() => typeInto(card.current?.querySelector("input") ?? null, adding ? "Wren Books" : "or", adding ? 60 : 160, () => setOpen(true)), 700);
  return (
    <Room roomRef={setRoom} className={adding ? "min-h-[300px] px-3 pt-2" : "min-h-[470px] px-3 pt-2"}>
      <div ref={card} onPointerDownCapture={() => (theirs.current = true)} onKeyDownCapture={() => (theirs.current = true)} className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
        <h3 className="mb-5 text-[24px]/[28px] tracking-[-0.02em] text-foreground">Bill to</h3>
        <Field>
          <FieldLabel>Client</FieldLabel>
          <Combobox<Client>
            items={all}
            value={chosen}
            open={open}
            onOpenChange={(next, details) => {
              if (!next && !theirs.current) return details.cancel();
              setOpen(next);
            }}
            onValueChange={setChosen}
            onCreate={(text) => {
              const made = { value: text.toLowerCase().replace(/\W+/g, "-"), label: text, city: "New client" };
              setAll([...all, made]);
              setChosen(made);
              return made;
            }}
          >
            <ComboboxInput placeholder="Search clients" />
            <ComboboxContent container={room}>
              {(c: Client) => (
                <ComboboxItem key={c.value} value={c} description={c.city}>
                  {c.label}
                </ComboboxItem>
              )}
            </ComboboxContent>
          </Combobox>
          <FieldDescription>
            {chosen ? `${chosen.label}, ${chosen.city}.` : <Tip touch="Type a name, or tap the arrows to browse.">Type a name, or press ↓ to browse.</Tip>}
          </FieldDescription>
        </Field>
        <p role="status" aria-live="polite" className="sr-only">
          {chosen ? `${chosen.label} chosen.` : ""}
        </p>
      </div>
    </Room>
  );
}

const WORDS = [
  { typed: "Mar", rest: "low Type", rows: [["Marlow Type", "Leeds"], ["Marsh Lane", "Bath"], ["Martin & Co.", "York"]] },
  { typed: "Or", rest: "rery Press", rows: [["Orrery Press", "Leeds"], ["Orchard Books", "Hull"], ["Orla Bindery", "Cork"]] },
  { typed: "Ki", rest: "ln Studio", rows: [["Kiln Studio", "Bath"], ["Kirk Paper", "York"], ["Kite & Moon", "Hull"]] },
];

/** Tile: three letters are typed, the list under them is down to what they could be, and the pencilled end of the first is inked. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  const [inked, setInked] = useState(false);
  useEffect(() => {
    if (!run) return;
    setInked(true);
    const t = setTimeout(() => {
      setInked(false);
      setAt((n) => (n + 1) % WORDS.length);
    }, 1500);
    return () => clearTimeout(t);
  }, [run]);
  const word = WORDS[at];
  return (
    <div className="w-[232px]">
      <div className="moon-combo-field h-10">
        <span key={at} className="flex-1 pl-3 text-[14.5px] whitespace-pre">
          {word.typed}
          <Pencil on={!inked}>{word.rest}</Pencil>
        </span>
        <span className="moon-combo-icon-button mr-1">
          <ChevronsUpDown className="size-3.5" />
        </span>
        <span aria-hidden data-slot="moon-combobox-rule" style={{ transform: "scaleX(1)", opacity: 1 }} />
      </div>
      <div className={cn("moon-combo-card mt-1.5 min-w-0 transition-opacity duration-(--moon-tempo-close)", inked && "opacity-0")}>
        {word.rows.map(([label, town], i) => (
          <div key={label} className="moon-combo-row min-h-[36px]" data-highlighted={i ? undefined : ""}>
            {!i && <span aria-hidden className="moon-combo-marker" data-shown="" style={{ transform: "translateY(10px) scaleY(16)" }} />}
            <span className="col-start-2 flex min-w-0 items-baseline justify-between gap-2 pr-2 text-[13px]">
              <span className="truncate">
                <span className="text-foreground">{word.typed}</span>
                <span className="text-muted-foreground">{label.slice(word.typed.length)}</span>
              </span>
              <span className="text-[12px] text-muted-foreground">{town}</span>
            </span>
          </div>
        ))}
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
