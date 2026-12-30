"use client";

import { useState } from "react";
import { Brass, type BrassButton } from "@/registry/moonlit/brass";
import type { Demo } from "./types";
import { part } from "@/site/parts/brass";

const floors: BrassButton[] = [
  { id: "cafe", mark: "5", label: "Café", count: 18420 },
  { id: "toys", mark: "4", label: "Toys", count: 9630 },
  { id: "books", mark: "3", label: "Books", count: 5210 },
  { id: "coats", mark: "2", label: "Coats", count: 890 },
  { id: "carpets", mark: "1", label: "Carpets", count: 64 },
  { id: "street", mark: "0", label: "Street", count: 15100 },
];
const help: BrassButton[] = [
  { id: "late", label: "Where is my parcel?", count: 7400 },
  { id: "return", label: "Send something back", count: 3900 },
  { id: "size", label: "Which size am I?", count: 2100 },
  { id: "gift", label: "Is it a gift?", count: 310 },
  { id: "invoice", label: "I need an invoice", count: 480 },
  { id: "other", label: "Something else", count: 1250 },
];

function Proof({ state }: { state: string }) {
  if (state === "help") return <Brass key="help" title="What do you need?" buttons={help} columns={2} />;
  if (state === "new") return <Brass key="new" title="First day" buttons={floors.map((f) => ({ ...f, count: 0 }))} />;
  return <Brass key="lift" title="Which floor?" buttons={floors} />;
}

/** Tile: a week of people wanting coats. */
function Tile({ run }: { run: number }) {
  const [few] = useState(() => [floors[0], floors[2], floors[3]]);
  return (
    <div inert className="w-[212px] [&_.moon-brass]:py-3 [&_.moon-brass-row]:min-h-12 [&_.moon-brass-list]:gap-0 [&_.moon-brass-title]:hidden">
      <Brass title="Which floor?" buttons={few.map((f) => (f.id === "coats" && run % 2 ? { ...f, count: 21000 } : f))} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
