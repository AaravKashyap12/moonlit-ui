"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/registry/moonlit/avatar";
import { Onboarding } from "@/registry/moonlit/onboarding";
import type { Demo } from "./types";
import { part } from "@/site/parts/onboarding";

function Proof({ state }: { state: string }) {
  return <Onboarding key={state} defaultText={state === "blank" ? "" : undefined} className="mx-auto max-w-[1080px]" />;
}

/** Tile: three lines of a mess, each going to its place. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (!run) return;
    setN(0);
    const ts = [1, 2, 3].map((k) => setTimeout(() => setN(k), 500 + k * 380));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  const mess = ["mei.tanaka@small…", "doors open 2 march", "- count the lamps"];
  return (
    <div className="moon-tray w-[262px] text-[12px]/[17px]">
      <div className="space-y-1.5 px-2.5 pt-1.5 pb-3 font-mono text-[11.5px]">
        {mess.map((m, i) => (
          <p key={m} className={i < n ? "moon-mess-gone" : ""}>
            {m}
          </p>
        ))}
      </div>
      <div className="moon-panel h-[104px] space-y-2 px-3 py-3">
        {n > 0 && (
          <p className={`flex items-center gap-2 font-[540] ${run ? "moon-arrive" : ""}`}>
            <Avatar name="Mei Tanaka" tint="#0f8a8a" size="xs" /> Mei Tanaka
          </p>
        )}
        {n > 1 && (
          <p className={`flex gap-2.5 ${run ? "moon-arrive" : ""}`}>
            <span className="font-[560] text-(--moon-brand-text)">2 Mar</span> Doors open
          </p>
        )}
        {n > 2 && (
          <p className={`flex items-center gap-2.5 ${run ? "moon-arrive" : ""}`}>
            <span className="size-3.5 rounded-[4px] shadow-[inset_0_0_0_1.5px_var(--moon-border-strong)]" /> Count the lamps
          </p>
        )}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
