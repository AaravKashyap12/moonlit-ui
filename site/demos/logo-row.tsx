"use client";

import { useEffect, useState } from "react";
import { LogoRow, SAMPLE_CUSTOMERS } from "@/registry/moonlit/logo-row";
import type { Demo } from "./types";
import { part } from "@/site/parts/logo-row";

const BIG = SAMPLE_CUSTOMERS.filter((c) => c.people > 100);
function Proof({ state }: { state: string }) {
  return <LogoRow key={state} customers={state === "none" ? BIG : undefined} defaultPeople={state === "large" ? 2000 : state === "none" ? 5 : undefined} className="mx-auto max-w-[900px]" />;
}

const SHOWN = [[1, 6, 0], [2, 20, 1], [4, 34, 0], [5, 47, 1], [6, 60, 0], [8, 76, 1], [9, 92, 0]] as const;
/** Tile: a hand goes along, and the ones it passes light up. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(27);
  useEffect(() => {
    if (!run) return;
    const ts = [56, 84, 27].map((v, i) => setTimeout(() => setAt(v), i * 900));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[248px]">
      <div className="relative h-[72px]">
        {SHOWN.map(([k, x, row]) => {
          const c = SAMPLE_CUSTOMERS[k];
          return (
            <span key={k} className="moon-logos-one !h-7 !px-0 [&>svg]:!size-[25px]" data-near={Math.abs(x - at) < 16 ? "" : undefined} style={{ left: `calc(${x}% - 12px)`, bottom: row * 36 + 4 }}>
              {c.mark}
            </span>
          );
        })}
      </div>
      <div className="moon-logos-ruler">
        <span className="moon-logos-reach" style={{ left: `${Math.max(0, at - 16)}%`, right: `${Math.max(0, 84 - at)}%`, transition: "left 700ms cubic-bezier(.2,.8,.12,1), right 700ms cubic-bezier(.2,.8,.12,1)" }} />
        <span className="moon-logos-hand absolute top-0" style={{ left: `${at}%`, marginLeft: -22, transition: "left 700ms cubic-bezier(.2,.8,.12,1)" }}>
          <span>We are {at < 40 ? 12 : at < 70 ? 150 : "2,000"}</span>
        </span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
