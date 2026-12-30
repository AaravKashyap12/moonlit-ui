"use client";

import { useEffect, useRef, useState } from "react";
import { TimeField, TimePicker, type TimeEvent } from "@/registry/moonlit/time-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/time";

const day: TimeEvent[] = [
  { from: "09:00", to: "09:20", label: "Standup" },
  { from: "10:30", to: "11:30", label: "Design review" },
  { from: "12:30", to: "13:15", label: "Lunch" },
  { from: "15:00", to: "15:30", label: "Call the printer" },
  { from: "17:30", to: "18:30", label: "Swimming" },
  { from: "20:00", to: "21:30", label: "Dinner with Ines" },
];

function Among() {
  const [time, setTime] = useState("09:40");
  return (
    <div className="mx-auto w-full max-w-[344px]">
      <TimePicker aria-label="Remind me at" now="08:10" events={day} value={time} onValueChange={setTime} />
    </div>
  );
}

function Alarm() {
  return (
    <div className="mx-auto w-full max-w-[344px]">
      <TimePicker aria-label="Alarm" hour12 now="22:40" defaultValue="06:15" />
    </div>
  );
}

function Form() {
  return (
    <div className="mx-auto grid w-full max-w-[344px] gap-1.5 pb-[270px] text-[13px]/[18px]">
      <label htmlFor="collect" id="collect-name" className="font-[540] text-foreground">
        Collect the parcel at
      </label>
      <TimeField defaultOpen id="collect" name="collect" aria-labelledby="collect-name" now="08:10" step={15} min="09:00" max="18:00" defaultValue="16:30" />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "alarm" ? <Alarm /> : state === "field" ? <Form /> : <Among />;
}

const times = ["09:40", "13:15", "19:20", "07:30"];

/** Tile: the tape runs on to the next time, from day into dusk. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % times.length);
  }, [run]);
  return (
    <div className="w-[300px]" style={{ zoom: 0.84 }}>
      <TimePicker aria-label="Time" now={null} events={day} value={times[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
