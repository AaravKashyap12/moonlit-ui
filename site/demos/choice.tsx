"use client";

import { useEffect, useState } from "react";
import { ChoiceCard, ChoiceCards } from "@/registry/moonlit/choice-cards";
import type { Demo } from "./types";
import { part } from "@/site/parts/choice";

const stocks = [
  {
    value: "uncoated",
    title: "Uncoated",
    description: "Soft and toothy. Takes a pen or a stamp; colour prints a little flatter.",
    price: "£0.12",
  },
  {
    value: "silk",
    title: "Silk coated",
    description: "Smooth and sealed. Sharper images, but ink sits on top and can smudge.",
    price: "£0.16",
  },
  {
    value: "cotton",
    title: "Cotton rag",
    description: "Heavy, soft, archival. For certificates and anything kept for decades.",
    price: "£0.41",
  },
] as const;

function Stock() {
  const [stock, setStock] = useState("uncoated");
  const chosen = stocks.find((s) => s.value === stock)!;
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="flex items-baseline justify-between gap-4">
        <p id="stock-label" className="text-sm font-medium text-foreground">
          Paper for 250 invoices
        </p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          {chosen.title}, £{(Number(chosen.price.slice(1)) * 250).toFixed(2)}
        </p>
      </div>
      <ChoiceCards value={stock} onValueChange={(v) => setStock(v)} aria-labelledby="stock-label" className="mt-4 sm:grid-cols-3">
        {stocks.map((s) => (
          <ChoiceCard
            key={s.value}
            value={s.value}
            title={s.title}
            description={s.description}
            meta={
              <>
                <span>{s.price}</span>
                <span className="text-muted-foreground">a sheet</span>
              </>
            }
          />
        ))}
      </ChoiceCards>
    </div>
  );
}

const finishes = [
  { value: "corners", title: "Rounded corners", description: "3 mm radius on every corner. Stops edges fraying in a wallet.", price: "+ £4" },
  { value: "varnish", title: "Spot varnish", description: "A clear gloss on the logo only, so it catches the light.", price: "+ £18" },
  { value: "foil", title: "Blind foil", description: "Pressed without ink: the mark is raised, not printed.", price: "+ £32" },
  { value: "edge", title: "Painted edge", description: "Available on 600 gsm stock and up.", price: "+ £26", disabled: true },
];

function Finishes() {
  const [picked, setPicked] = useState<string[]>(["corners"]);
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="flex items-baseline justify-between gap-4">
        <p id="finish-label" className="text-sm font-medium text-foreground">
          Finishes
        </p>
        <p aria-live="polite" className="text-[13px]/[18px] text-muted-foreground tabular-nums">
          {picked.length} chosen
        </p>
      </div>
      <ChoiceCards multiple value={picked} onValueChange={setPicked} aria-labelledby="finish-label" className="mt-4 sm:grid-cols-2">
        {finishes.map((f) => (
          <ChoiceCard key={f.value} value={f.value} title={f.title} description={f.description} meta={f.price} disabled={f.disabled} />
        ))}
      </ChoiceCards>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "finishes" ? <Finishes /> : <Stock />;
}

/** Tile: the choice moves to the next card; its edge inks and the check is written in. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (run) setI((n) => (n + 1) % 2);
  }, [run]);
  return (
    <ChoiceCards value={String(i)} aria-label="Paper stock" className="w-[228px] grid-cols-2 gap-2">
      <ChoiceCard value="0" title="Matte" meta="£0.12 a sheet" className="p-3 [&_[data-slot=moon-choice-card-mark]]:top-2.5 [&_[data-slot=moon-choice-card-mark]]:right-2.5" />
      <ChoiceCard value="1" title="Silk" meta="£0.16 a sheet" className="p-3 [&_[data-slot=moon-choice-card-mark]]:top-2.5 [&_[data-slot=moon-choice-card-mark]]:right-2.5" />
    </ChoiceCards>
  );
}

function Default({ state }: { state: string }) {
  const multi = state === "finishes";
  const items = multi ? finishes : stocks;
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3 sm:grid-cols-2">
      {items.map((s, i) => (
        <label key={s.value} className="flex cursor-pointer gap-3 rounded-lg border border-gray-200 bg-white p-4 has-checked:border-blue-600 has-checked:bg-blue-50 dark:border-gray-700 dark:bg-gray-900 dark:has-checked:bg-blue-950">
          <input type={multi ? "checkbox" : "radio"} name="default-choice" defaultChecked={i === 0} className="mt-1 accent-blue-600" />
          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{s.title}</span>
            <span className="text-xs text-gray-500">{s.description}</span>
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{s.price}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
