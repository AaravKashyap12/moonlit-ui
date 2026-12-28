"use client";

import { useEffect, useState } from "react";
import { ImageCompare } from "@/registry/moonlit/image-compare";
import type { Demo } from "./types";
import { part } from "@/site/parts/compare";

/*
 * The house by the mere, twice: as it was printed, and as the print came out
 * of a drawer many winters later. Both are cut from one drawing (see
 * `tools/art/scan.ts`), so they register to the pixel.
 */
type Grade = "scan" | "clean";
const ALT: Record<Grade, string> = {
  scan: "The scan as received: yellowed and foxed, with a crease across the sky, a tide mark and a torn corner",
  clean: "The same print restored: a snowed-in boathouse at night, one window lit over dark water",
};

function Plate({ grade, small, className }: { grade: Grade; small?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/art/plate-${grade}${small ? "-small" : ""}.avif`} width={960} height={768} alt={ALT[grade]} draggable={false} className={className} />;
}

function Restoration() {
  return (
    <figure className="mx-auto w-full max-w-[560px] rounded-xl bg-card p-3 shadow-[inset_0_0_0_1px_var(--border)]">
      <ImageCompare
        aspectRatio="5 / 4"
        label="Restoration divider"
        before={<Plate grade="scan" />}
        after={<Plate grade="clean" />}
      />
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1.5 pt-3 pb-1">
        <span className="text-sm text-foreground">Someone’s up, plate 14</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Foxing, crease and torn corner repaired</span>
      </figcaption>
    </figure>
  );
}

function Detail() {
  // the same plate under a loupe, where the crease runs into the sky and the smoke
  const loupe = "origin-[8%_22%] scale-[2.2]";
  return (
    <figure className="mx-auto w-full max-w-[380px] rounded-xl bg-card p-3 shadow-[inset_0_0_0_1px_var(--border)]">
      <ImageCompare
        aspectRatio="1 / 1"
        defaultPosition={42}
        label="Detail divider"
        before={<Plate grade="scan" className={loupe} />}
        after={<Plate grade="clean" className={loupe} />}
      />
      <figcaption className="flex items-baseline justify-between gap-4 px-1.5 pt-3 pb-1">
        <span className="text-sm text-foreground">Detail, 2.2×</span>
        <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">The crease, upper left</span>
      </figcaption>
    </figure>
  );
}

function Proof({ state }: { state: string }) {
  return state === "detail" ? <Detail /> : <Restoration />;
}

/** Tile: the hairline glides across the plate, the caption it reaches fades, and it settles home. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(50);
  useEffect(() => {
    if (!run) return;
    setAt(80);
    const back = window.setTimeout(() => setAt(50), 820);
    return () => window.clearTimeout(back);
  }, [run]);
  return (
    <div className="w-[228px]">
      <ImageCompare
        position={at}
        aspectRatio="228 / 136"
        label="Before and after"
        before={<Plate grade="scan" small className="object-[50%_62%]" />}
        after={<Plate grade="clean" small className="object-[50%_62%]" />}
      />
    </div>
  );
}

function Default() {
  const [v, setV] = useState(50);
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="relative aspect-[3/2] overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
        <div className="absolute inset-0">
          <Plate grade="clean" className="size-full object-cover" />
        </div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
          <Plate grade="scan" className="size-full object-cover" />
        </div>
        <div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${v}%` }} />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        onChange={(e) => setV(+e.target.value)}
        aria-label="Compare"
        className="mt-3 w-full accent-blue-600"
      />
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
