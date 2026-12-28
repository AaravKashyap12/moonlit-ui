"use client";

import { useEffect, useRef, useState } from "react";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/stepper";

const PRICE = 12;

function Proof({ state }: { state: string }) {
  const [seats, setSeats] = useState<number | null>(12);
  const [rate, setRate] = useState<number | null>(85);

  if (state === "currency")
    return (
      <div className="mx-auto w-full max-w-[360px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
        <NumberStepper
          label="Hourly rate"
          value={rate}
          onValueChange={setRate}
          min={0}
          max={500}
          step={5}
          largeStep={50}
          format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
          locale="en-US"
          inputClassName="w-[5.5rem]"
        />
        <p className="mt-3 text-[13px] text-muted-foreground">
          A 6-hour day bills at <span className="font-medium text-foreground tabular-nums">£{((rate ?? 0) * 6).toLocaleString("en-US")}</span>.
        </p>
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-[360px] rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="flex items-end justify-between gap-4">
        <NumberStepper label="Seats" value={seats} onValueChange={setSeats} min={1} max={250} locale="en-US" />
        <div className="pb-2 text-right">
          <p className="text-[13px]/[18px] text-muted-foreground">Per month</p>
          <p className="text-sm font-medium text-foreground tabular-nums">£{((seats ?? 0) * PRICE).toLocaleString("en-US")}</p>
        </div>
      </div>
      <p className="mt-4 border-t pt-3 text-[13px] text-muted-foreground">£{PRICE} a seat. <Tip touch="Hold a key to run on.">Shift and an arrow key steps by ten.</Tip></p>
    </div>
  );
}

/** Tile: the + key presses and only the digits that change roll up. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState<number | null>(19);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const key = wrap.current?.querySelector("[data-slot='moon-number-stepper-increment']");
    key?.setAttribute("data-pressed", "");
    setValue((v) => ((v ?? 19) >= 22 ? 19 : (v ?? 19) + 1));
    const t = setTimeout(() => key?.removeAttribute("data-pressed"), 140);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div ref={wrap}>
      <NumberStepper label="Seats" value={value} onValueChange={setValue} min={1} max={99} locale="en-US" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col gap-1.5 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <label className="text-sm font-medium">{state === "currency" ? "Hourly rate" : "Seats"}</label>
      <div className="flex w-fit items-center rounded-md border border-gray-300 dark:border-gray-700">
        <button className="px-3 py-2 text-gray-600">−</button>
        <input defaultValue={state === "currency" ? "85" : "12"} className="w-14 border-x border-gray-300 py-2 text-center text-sm dark:border-gray-700 dark:bg-gray-900" />
        <button className="px-3 py-2 text-gray-600">+</button>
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
