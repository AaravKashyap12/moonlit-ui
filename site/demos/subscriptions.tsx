"use client";

import { useEffect, useRef, useState } from "react";
import { Count, useGlide } from "@/registry/moonlit/count";
import { SAMPLE_SUBSCRIPTIONS, Subscriptions } from "@/registry/moonlit/subscriptions";
import type { Demo } from "./types";
import { part } from "@/site/parts/subscriptions";

const USED = SAMPLE_SUBSCRIPTIONS.filter((s) => s.opened);
function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "less") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("End what"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Subscriptions key={state} subscriptions={state === "used" ? USED : undefined} className="mx-auto max-w-[760px]" />
    </div>
  );
}

const STREAMS = [
  { from: 0, w: 12, ink: 92, blue: true },
  { from: 14, w: 9, ink: 60, blue: true },
  { from: 28, w: 15, ink: 34 },
  { from: 42, w: 17, ink: 84, blue: true },
  { from: 54, w: 13, ink: 34 },
];
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Tile: the river narrows after today. */
function Tile({ run }: { run: number }) {
  const [less, setLess] = useState(true);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  useEffect(() => {
    if (!run) return;
    setLess(false);
    const t = setTimeout(() => setLess(true), 950);
    return () => clearTimeout(t);
  }, [run]);
  useGlide(
    STREAMS.map((s) => (less && !s.blue ? 0 : 1)),
    (keep) => {
      const xs = Array.from({ length: 51 }, (_, i) => i * 2);
      const w = STREAMS.map((s, k) => xs.map((x) => s.w * ease((x - s.from) / 12) * (x > 70 ? keep[k] + (1 - keep[k]) * ease(1 - (x - 70) / 9) : 1)));
      const low = xs.map((_, i) => 50 + w.reduce((n, r) => n + r[i], 0) / 2);
      STREAMS.forEach((_, k) => {
        const bottom = [...low];
        const top = bottom.map((b, i) => (low[i] = b - w[k][i]));
        paths.current[k]?.setAttribute("d", `M${top.map((v, i) => `${xs[i]} ${v.toFixed(2)}`).join("L")}L${bottom.map((_, i) => `${xs[50 - i]} ${bottom[50 - i].toFixed(2)}`).join("L")}Z`);
      });
    },
    900,
  );
  return (
    <div className="w-[244px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[3.4em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={less ? 79.97 : 114.94} ms={1000} format={(n) => `£${n.toFixed(2)}`} />
        </span>
        a month
      </p>
      <div className="relative mt-2 h-[104px]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
          {STREAMS.map((s, k) => (
            <path key={s.from} ref={(el) => void (paths.current[k] = el)} className="moon-river-stream" data-used={s.blue ? "" : undefined} style={{ "--ink": s.ink } as React.CSSProperties} />
          ))}
        </svg>
        <span className="moon-river-today" style={{ left: "70%", top: 2, bottom: 2 }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
