"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { RangeDots } from "@/registry/moonlit/range-dots";
import { cn } from "@/lib/utils";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/range";

/** The same made-up places every time. */
function made(count: number, seed = 7) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const first = ["Harbour", "Garden", "Mill", "Chapel", "Orchard", "Signal", "Lantern", "Cliff", "Station", "Quay", "Walled", "Upper"];
  const second = ["loft", "room", "cottage", "house", "studio", "barn", "cabin", "flat"];
  return Array.from({ length: count }, (_, i) => {
    const bell = Math.sqrt(-2 * Math.log(r() || 0.5)) * Math.cos(2 * Math.PI * r());
    // two sorts of place: rooms at about £62, whole houses at about £138
    const price = r() < 0.6 ? 66 * Math.exp(bell * 0.32) : 140 * Math.exp(bell * 0.2);
    return { id: `s${i}`, value: Math.round(Math.min(238, Math.max(24, price))), label: `${first[Math.floor(r() * first.length)]} ${second[Math.floor(r() * second.length)]}`, has: [r() < 0.62, r() < 0.55, r() < 0.4] };
  });
}
const pounds = (v: number) => `£${v}`;
const wants = ["Garden", "Parking", "Dogs welcome"];

function Stays({ from = [40, 100] as [number, number], under = 240 }) {
  const all = useMemo(() => made(118).filter((p) => p.value < under), [under]);
  const [on, setOn] = useState<boolean[]>([false, false, false]);
  const left = useMemo(() => all.filter((p) => on.every((w, i) => !w || p.has[i])), [all, on]);
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="mb-3 flex flex-wrap gap-1.5 text-[13px]/[18px]">
        {wants.map((w, i) => (
          <button
            key={w}
            type="button"
            aria-pressed={on[i]}
            onClick={() => setOn((o) => o.map((v, k) => (k === i ? !v : v)))}
            className={cn("moon-target flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 font-[520] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]", on[i] ? "bg-primary text-primary-foreground" : "bg-card text-foreground")}
          >
            {on[i] && <Check className="size-3.5" strokeWidth={2.6} />}
            {w}
          </button>
        ))}
      </div>
      <RangeDots label="Price a night" items={left} noun={["stay", "stays"]} format={pounds} min={20} max={240} step={5} defaultValue={from} />
    </div>
  );
}

function Many() {
  const all = useMemo(() => made(2400, 11), []);
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <RangeDots label="Price a night" items={all} noun={["stay", "stays"]} format={pounds} min={20} max={240} step={5} defaultValue={[60, 150]} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "many") return <Many />;
  if (state === "none") return <Stays from={[195, 215]} under={186} />;
  return <Stays />;
}

/** Tile: the offer is taken, and the dots light. */
function Tile({ run }: { run: number }) {
  const items = useMemo(() => made(100, 5), []);
  const [v, setV] = useState<[number, number]>([40, 90]);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    const to = run % 2 ? 160 : 90;
    const from = run % 2 ? 90 : 160;
    const t0 = performance.now();
    let f = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, (t - t0) / 760);
      setV([40, Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 5) * 5]);
      if (k < 1) f = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(f);
  }, [run]);
  return (
    <div className="w-[262px]">
      <RangeDots label="Price" items={items} noun={["stay", "stays"]} format={pounds} min={20} max={240} step={5} value={v} suggest={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
