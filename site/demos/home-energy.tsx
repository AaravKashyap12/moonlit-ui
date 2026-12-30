"use client";

import { useEffect, useRef, useState } from "react";
import { Count, useGlide } from "@/registry/moonlit/count";
import { HomeEnergy, SAMPLE_FLOOR } from "@/registry/moonlit/home-energy";
import type { Demo } from "./types";
import { part } from "@/site/parts/home-energy";

const LOST = SAMPLE_FLOOR.filter((a) => a.id !== "rail");
function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "off") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Turn off"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <HomeEnergy key={state} always={state === "lost" ? LOST : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const PEAKS = [0, 0, 0, 34, 20, 0, 3, 0, 12, 0, 0, 44, 26, 10, 4, 0, 0, 0, 0, 30, 24, 4, 0, 38, 30, 0, 8, 14, 50, 22, 9, 0, 0, 0];
const FLOOR = [8, 5, 11, 14];
/** Tile: the floor sinks, and everything on it comes down. */
function Tile({ run }: { run: number }) {
  const [off, setOff] = useState(false);
  const layers = useRef<(HTMLElement | null)[]>([]);
  const used = useRef<SVGGElement>(null);
  useEffect(() => {
    if (!run) return;
    setOff(true);
    const t = setTimeout(() => setOff(false), 2000);
    return () => clearTimeout(t);
  }, [run]);
  useGlide(
    FLOOR.map((w, i) => (off && i ? 0 : w)),
    (now) => {
      let low = 0;
      now.forEach((w, i) => {
        layers.current[i]?.style.setProperty("--low", String(low / 100));
        layers.current[i]?.style.setProperty("--tall", String(w / 100));
        low += w;
      });
      used.current?.setAttribute("transform", `translate(0 ${38 - low})`);
    },
    800,
    240,
  );
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[2.4em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={off ? 157 : 538} ms={1000} format={(n) => `£${Math.round(n)}`} />
        </span>
        a year for what is never off
      </p>
      <div className="moon-power mt-2 !h-[104px] !cursor-default">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <g ref={used}>
            <path className="moon-power-used" d={`M0 62${PEAKS.map((p, i) => `V${62 - p}H${(((i + 1) / PEAKS.length) * 100).toFixed(2)}`).join("")}V62Z`} />
          </g>
        </svg>
        {FLOOR.map((w, i) => (
          <span key={w} ref={(el) => void (layers.current[i] = el)} className="moon-power-layer" data-must={i ? undefined : ""} />
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
