"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WheelPicker, type WheelColumn } from "@/registry/moonlit/wheel-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/wheel";

const two = (n: number) => String(n).padStart(2, "0");
const range = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i));
const clock: WheelColumn[] = [
  { id: "hour", label: "Hour", unit: "h", loop: true, options: range(24, two) },
  { id: "minute", label: "Minute", unit: "min", loop: true, options: range(60, two) },
];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function Alarm() {
  const [v, setV] = useState<Record<string, string>>({ hour: "07", minute: "30" });
  const [open, setOpen] = useState<string | null>(null);
  // opens once by itself, so that what it does is seen before it is read about
  useEffect(() => {
    const t = window.setTimeout(() => setOpen("minute"), 900);
    return () => clearTimeout(t);
  }, []);
  const sleep = (Number(v.hour) * 60 + Number(v.minute) - 23 * 60 + 1440) % 1440;
  return <WheelPicker label="Alarm" columns={clock} value={v} onValueChange={setV} open={open} onOpenChange={setOpen} note={`${Math.floor(sleep / 60)} h ${sleep % 60} min of sleep`} />;
}

function Birthday() {
  const [v, setV] = useState<Record<string, string>>({ day: "31", month: "March", year: "1991" });
  const month = months.indexOf(v.month);
  const long = new Date(Date.UTC(Number(v.year), month + 1, 0)).getUTCDate();
  const columns = useMemo<WheelColumn[]>(
    () => [
      { id: "day", label: "Day", loop: true, options: range(31, (i) => String(i + 1)).map((d) => ({ value: d, disabled: Number(d) > long })) },
      { id: "month", label: "Month", loop: true, across: 3, options: months },
      { id: "year", label: "Year", options: range(101, (i) => String(1926 + i)) },
    ],
    [long],
  );
  const day = new Date(Date.UTC(Number(v.year), month, Math.min(long, Number(v.day)))).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  return <WheelPicker label="Birthday" columns={columns} value={v} onValueChange={setV} note={`A ${day}`} />;
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[340px]">
      {state === "alarm" && <Alarm />}
      {state === "birthday" && <Birthday />}
      {state === "one" && <WheelPicker label="Oven" columns={[{ id: "heat", label: "Heat", unit: "°C", options: range(21, (i) => String(50 + i * 10)) }]} defaultValue={{ heat: "180" }} note="A moderate oven" />}
    </div>
  );
}

/** Tile: every minute at once. It rolls up into a drum, turns, and opens again. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState<Record<string, string>>({ hour: "07", minute: "30" });
  const [open, setOpen] = useState<string | null>("minute");
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setOpen(null);
    const later = [window.setTimeout(() => setV({ hour: "07", minute: "35" }), 620), window.setTimeout(() => setV({ hour: "07", minute: "30" }), 1250), window.setTimeout(() => setOpen("minute"), 2050)];
    return () => {
      later.forEach(clearTimeout);
      setV({ hour: "07", minute: "30" });
      setOpen("minute");
    };
  }, [run]);
  return (
    <div className="w-[320px]" style={{ zoom: 0.76 }}>
      <WheelPicker columns={clock} value={v} onValueChange={setV} open={open} onOpenChange={setOpen} note="8 h 30 min of sleep" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
