"use client";

import { useEffect, useRef, useState } from "react";
import { Count, useGlide } from "@/registry/moonlit/count";
import { Photographs, SAMPLE_PHOTOGRAPHS } from "@/registry/moonlit/photographs";
import type { Demo } from "./types";
import { part } from "@/site/parts/photographs";

function Proof({ state }: { state: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "one") [...(box.current?.querySelectorAll("button") ?? [])].find((b) => b.textContent?.includes("Keep one"))?.click();
  }, [state]);
  return (
    <div ref={box}>
      <Photographs key={state} className="mx-auto max-w-[760px]" />
    </div>
  );
}

/* a week in every four of the sample, three across */
const COLUMNS = Array.from({ length: 13 }, (_, k) => {
  const from = Date.UTC(2026, 0, 1) + k * 28 * 864e5;
  const all = SAMPLE_PHOTOGRAPHS.filter((p) => p.at.getTime() >= from && p.at.getTime() < from + 28 * 864e5).filter((_, i) => i % 5 === 0);
  const seen = new Set<string>();
  let few = 0;
  return all.map((p, i) => {
    const keep = !p.same || !seen.has(p.same);
    if (p.same) seen.add(p.same);
    return { c: p.colours[0], i, keep, few: keep ? few++ : 0 };
  });
});
const S = 5.6;
const KEPT = new Set(SAMPLE_PHOTOGRAPHS.map((p) => p.same ?? p.id)).size;
/** Tile: the same ones go, and the rest come down. */
function Tile({ run }: { run: number }) {
  const [one, setOne] = useState(false);
  const rects = useRef<(SVGRectElement | null)[][]>(COLUMNS.map(() => []));
  useEffect(() => {
    if (!run) return;
    setOne(true);
    const t = setTimeout(() => setOne(false), 2000);
    return () => clearTimeout(t);
  }, [run]);
  useGlide(
    [one ? 1 : 0],
    ([t]) =>
      COLUMNS.forEach((col, k) =>
        col.forEach((q, i) => {
          const el = rects.current[k][i];
          const at = (n: number) => [n % 3, Math.floor(n / 3)];
          const [[ax, ay], [bx, by]] = [at(q.i), at(q.keep ? q.few : q.i)];
          el?.setAttribute("x", String(k * 19 + (ax + (bx - ax) * t) * S));
          el?.setAttribute("y", String(110 - (ay + (by - ay) * t + 1) * S));
          el?.setAttribute("opacity", String(q.keep ? 1 : Math.max(0, 1 - t * 1.8)));
        }),
      ),
    1000,
  );
  return (
    <div className="w-[246px]">
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        <span className="min-w-[2.6em] text-[25px]/[30px] font-[580] tracking-[-0.035em] text-foreground tabular-nums">
          <Count to={one ? KEPT : SAMPLE_PHOTOGRAPHS.length} ms={1000} format={(n) => Math.round(n).toLocaleString("en-GB")} />
        </span>
        photographs
      </p>
      <svg viewBox="0 0 246 110" className="mt-2 w-full">
        {COLUMNS.map((col, k) =>
          col.map((q, i) => <rect key={`${k}-${i}`} ref={(el) => void (rects.current[k][i] = el)} width={S - 0.7} height={S - 0.7} fill={q.c} />),
        )}
      </svg>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
