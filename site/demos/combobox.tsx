"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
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

export const demo: Demo = {
  part,
  Proof,
  Tile,
};
