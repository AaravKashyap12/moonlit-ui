"use client";

import { useEffect, useRef, useState } from "react";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { typeInto, useArrival } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/stepper";

function Proof({ state }: { state: string }) {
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

  return <Estimate />;
}

const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** A print estimate: the sums people do on the back of an envelope are done in the fields themselves. */
function Estimate() {
  const [copies, setCopies] = useState<number | null>(400);
  const [sheets, setSheets] = useState<number | null>(12);
  const [price, setPrice] = useState<number | null>(6);
  const card = useRef<HTMLDivElement>(null);
  // a sum is typed once, to be seen: a tenth over, for spoils
  const theirs = useArrival(() => {
    const field = card.current?.querySelector<HTMLInputElement>("[data-slot=moon-number-stepper-input]");
    if (!field || document.activeElement === field) return;
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true, cancelable: true }));
    requestAnimationFrame(() => typeInto(card.current?.querySelector(".moon-stepper-sum > input") ?? null, "400+10%", 260, undefined, 4));
  }, 800);
  const row = "flex items-center justify-between gap-4 border-t py-3";
  return (
    <div
      ref={card}
      onPointerDownCapture={(e) => {
        // the sum that was typed to be seen is put back as soon as the reader starts on something else
        if (!theirs.current && !(e.target as Element).closest(".moon-stepper-sum"))
          card.current?.querySelector(".moon-stepper-sum > input")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        theirs.current = true;
      }}
      onKeyDownCapture={(e) => e.nativeEvent.isTrusted && (theirs.current = true)}
      className="mx-auto w-full max-w-[440px] rounded-[14px] bg-card px-6 pt-5 pb-4 shadow-(--moon-elevation-sheet)"
    >
      <p className="mb-4 text-[19px]/[24px] font-medium tracking-[-0.01em]">Winter catalogue</p>
      <div className={row}>
        <span className="text-sm">Copies</span>
        <NumberStepper aria-label="Copies" value={copies} onValueChange={setCopies} min={1} max={20000} step={50} locale="en-GB" inputClassName="max-[370px]:w-14" />
      </div>
      <div className={row}>
        <span className="text-sm">Sheets in each</span>
        <NumberStepper aria-label="Sheets in each" value={sheets} onValueChange={setSheets} min={1} max={96} locale="en-GB" inputClassName="max-[370px]:w-14" />
      </div>
      <div className={row}>
        <span className="text-sm">Pence a sheet</span>
        <NumberStepper aria-label="Pence a sheet" value={price} onValueChange={setPrice} min={0} max={500} locale="en-GB" inputClassName="max-[370px]:w-14" />
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t-4 border-double border-t-foreground/60 pt-3">
        <span className="text-sm font-medium">Paper</span>
        <span className="text-[19px]/[24px] font-medium tabular-nums">{pounds.format(((copies ?? 0) * (sheets ?? 0) * (price ?? 0)) / 100)}</span>
      </div>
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
