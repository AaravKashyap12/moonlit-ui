"use client";

import { useEffect, useState } from "react";
import { FileLibrary, SAMPLE_FILES } from "@/registry/moonlit/file-library";
import type { Demo } from "./types";
import { part } from "@/site/parts/file-library";

const day = (d: number) => new Date(2026, 11, d);
const TIDY = ["guest list.csv", "map of the quay.png", "speech.txt", "IMG_2041.jpg", "IMG_2042.jpg"].map((name, i) => ({ id: name, name, modified: day(10 + i) }));
function Proof({ state }: { state: string }) {
  const [opened, setOpened] = useState("");
  return (
    <div className="mx-auto max-w-[1040px]">
      <FileLibrary key={state} files={state === "tidy" ? TIDY : undefined} defaultView={state === "files" ? "files" : "things"} defaultOpen={state === "open" ? "harbour poster" : undefined} onOpenFile={(f) => setOpened(f.name)} />
      <p role="status" className="mt-3 min-h-[18px] px-2 text-[13px]/[18px] text-muted-foreground">
        {opened && `Here your app would open “${opened}”.`}
      </p>
    </div>
  );
}

const PAPERS = ["p1", "p2", "p3", "p4", "p6"].map((id) => SAMPLE_FILES.find((f) => f.id === id)!);
const NAMES = ["poster", "poster v2", "poster FINAL", "poster FINAL (1)", "poster v3 edited"];
/** Tile: a mess of names becomes one pile. */
function Tile({ run }: { run: number }) {
  const [piled, setPiled] = useState(true);
  useEffect(() => {
    if (!run) return;
    setPiled(false);
    const t = setTimeout(() => setPiled(true), 1500);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="relative h-[164px] w-[262px]">
      {NAMES.map((n, i) => {
        const top = NAMES.length - 1 - i;
        return (
          <span key={n} className="absolute top-0 left-0 w-[46px] text-center" style={{ transform: piled ? `translate(${108 + [0, 8, -9, 13, -13][top]}px, 27px) rotate(${[0, 4, -4, 7, -7][top]}deg) scale(1.55)` : `translate(${i * 54}px, 40px)`, transition: `transform 680ms cubic-bezier(.2,.8,.12,1) ${i * 24}ms`, transformOrigin: "50% 30px", zIndex: i }}>
            <span className="relative block h-[61px] overflow-hidden rounded-[2.5px] shadow-[0_0_0_.75px_rgb(12_13_16/.24),0_1px_2px_rgb(12_13_16/.14)] [&>svg]:block [&>svg]:size-full">{PAPERS[i].picture}</span>
            <span className="mt-1.5 block text-[10.5px]/[13px] font-[500] text-muted-foreground" style={{ opacity: piled ? 0 : 1, transition: "opacity 260ms" }}>
              {n}
            </span>
          </span>
        );
      })}
      <span className="absolute inset-x-0 top-[122px] text-center text-[14px]/[19px] font-[560]" style={{ opacity: piled ? 1 : 0, transition: `opacity 300ms ${piled ? 260 : 0}ms` }}>
        Harbour poster
        <span className="block text-[12px]/[17px] font-[520] text-(--moon-warning)">“Final” isn’t the last</span>
      </span>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
