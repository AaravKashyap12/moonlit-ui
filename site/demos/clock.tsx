"use client";

import { useEffect, useState } from "react";
import { Clock } from "@/registry/moonlit/clock";
import type { Demo } from "./types";
import { part } from "@/site/parts/clock";

const cities = [
  ["Montréal", "America/Toronto"],
  ["Lisbon", "Europe/Lisbon"],
  ["Bengaluru", "Asia/Kolkata"],
  ["Osaka", "Asia/Tokyo"],
] as const;
/** Ten past six in the evening, in London, in June: something different on every face. */
const JUNE = Date.UTC(2027, 5, 20, 17, 10, 36);

function Proof({ state }: { state: string }) {
  if (state === "one") return <Clock timeZone="Europe/Lisbon" label="Lisbon" className="mx-auto max-w-[340px]" locale="en-GB" />;
  return (
    <div className="mx-auto grid w-full max-w-[860px] grid-cols-4 gap-8 max-md:grid-cols-2 max-sm:gap-6">
      {cities.map(([name, zone]) => <Clock key={name} label={name} timeZone={zone} at={state === "june" ? JUNE : undefined} locale="en-GB" />)}
    </div>
  );
}

/** Tile: the hands go on a few hours, and it gets dark. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(JUNE);
  useEffect(() => {
    if (!run) return;
    const from = JUNE + (run - 1) * 9.4 * 36e5;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setAt(from + 9.4 * 36e5);
    let raf = 0;
    const t0 = performance.now();
    const go = (t: number) => {
      const k = Math.min(1, (t - t0) / 1500);
      setAt(from + (k * k * (3 - 2 * k)) * 9.4 * 36e5);
      if (k < 1) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return (
    <div inert className="w-[168px]">
      <Clock timeZone="Europe/Lisbon" at={at} figures={false} seconds={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
