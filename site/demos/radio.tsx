"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { Radio, RadioCard, RadioDetail, RadioGroup } from "@/registry/moonlit/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/registry/moonlit/select";
import type { Demo } from "./types";
import { part } from "@/site/parts/radio";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const never = () => () => {};
const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** Each choice asks for the one thing it still needs, and the line at the foot says what it all comes to. */
function Payouts() {
  const [every, setEvery] = useState("weekly");
  const [day, setDay] = useState("Monday");
  const [date, setDate] = useState(1);
  const today = useSyncExternalStore(never, () => new Date().toDateString(), () => "");
  let next = "\u00a0";
  if (today) {
    const d = new Date(today);
    const step = () => d.setDate(d.getDate() + 1);
    step();
    if (every === "daily") while (!(d.getDay() % 6)) step();
    if (every === "weekly") while (d.getDay() !== DAYS.indexOf(day) + 1) step();
    if (every === "monthly") while (d.getDate() !== date) step();
    next = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(d);
  }
  const row = "flex cursor-default items-center gap-3";
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card px-6 pt-5 shadow-(--moon-elevation-sheet)">
      <p id="payout-label" className="text-[19px]/[24px] font-medium tracking-[-0.01em] text-foreground">
        Pay me
      </p>
      <RadioGroup value={every} onValueChange={(v) => setEvery(String(v))} aria-labelledby="payout-label" className="mt-3 gap-0">
        <div className="border-b py-3.5">
          <label className={row}>
            <Radio value="daily" />
            <span className="flex-1 text-sm font-medium">Every working day</span>
          </label>
        </div>
        <div className="border-b py-3.5">
          <label className={row}>
            <Radio value="weekly" />
            <span className="flex-1 text-sm font-medium">Once a week</span>
          </label>
          <RadioDetail value="weekly" className="pl-[30px]">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              On
              <Select items={Object.fromEntries(DAYS.map((d) => [d, d]))} value={day} onValueChange={(v) => setDay(String(v))}>
                <SelectTrigger aria-label="Day of the week" className="w-[150px]" />
                <SelectContent>
                  {DAYS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </RadioDetail>
        </div>
        <div className="py-3.5">
          <label className={row}>
            <Radio value="monthly" />
            <span className="flex-1 text-sm font-medium">Once a month</span>
          </label>
          <RadioDetail value="monthly" className="pb-0.5 pl-[30px]">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              On the
              <NumberStepper aria-label="Day of the month" value={date} min={1} max={28} onValueChange={(v) => setDate(v ?? 1)} inputClassName="w-12" />
              {nth(date).replace(/\d+/, "")}
            </div>
          </RadioDetail>
        </div>
      </RadioGroup>
      <p aria-live="polite" className="-mx-6 mt-1 border-t px-6 py-4 text-[13px]/[18px] text-muted-foreground">
        Next payout <span className="text-foreground">{next}</span>
      </p>
    </div>
  );
}

function Cards() {
  return (
    <RadioGroup defaultValue="card" aria-label="How clients pay" className="mx-auto w-full max-w-[380px]">
      <RadioCard value="card">
        <span className="text-sm font-medium text-foreground">Card payments</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Paid out in 2 days, 1.4% fee</span>
      </RadioCard>
      <RadioCard value="bank">
        <span className="text-sm font-medium text-foreground">Bank transfer</span>
        <span className="text-[13px]/[18px] text-muted-foreground">No fee, 3 to 5 days</span>
      </RadioCard>
      <RadioCard value="both" disabled>
        <span className="text-sm font-medium text-foreground">Let the client choose</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Available on the Studio plan</span>
      </RadioCard>
    </RadioGroup>
  );
}

function Proof({ state }: { state: string }) {
  return state === "cards" ? <Cards /> : <Payouts />;
}

const tile = ["Daily", "Weekly", "Monthly"];

/** Tile: the next option is chosen and its dot lands with a short thud. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(1);
  useEffect(() => {
    if (run) setValue((v) => (v + 1) % tile.length);
  }, [run]);
  return (
    <RadioGroup value={String(value)} aria-label="Payout schedule" className="flex gap-6">
      {tile.map((l, i) => (
        <label key={l} className="flex items-center gap-2 text-sm text-foreground">
          <Radio value={String(i)} tabIndex={-1} /> {l}
        </label>
      ))}
    </RadioGroup>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "cards" ? ["Card payments", "Bank transfer"] : tile;
  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col gap-3">
      {items.map((l, i) => (
        <label key={l} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="radio" name="default-radio" defaultChecked={i === 1} className="size-4 accent-blue-600" />
          {l}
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
