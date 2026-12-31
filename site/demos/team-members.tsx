"use client";

import { useEffect, useState } from "react";
import { TeamMembers } from "@/registry/moonlit/team-members";
import type { Demo } from "./types";
import { part } from "@/site/parts/team-members";

function Proof({ state }: { state: string }) {
  return <TeamMembers key={state} members={state === "one" ? [{ id: "ada", name: "Ada Okafor", email: "ada@smallhours.example", role: "owner", tint: "#2f5bff" }] : undefined} className="mx-auto max-w-[1080px]" />;
}

const ROLES = [
  { name: "Packer", ways: ["open", "look", "shut"] },
  { name: "Bookkeeper", ways: ["look", "shut", "open"] },
  { name: "Owner", ways: ["open", "open", "open"] },
] as const;
/** Tile: three doors, and three people trying them. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run) return;
    const ts = [1, 2, 0].map((r, k) => setTimeout(() => setI(r), k * 1050));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-plan w-[252px] !grid-rows-[auto_auto]">
      <div className="moon-plan-row" data-side="top">
        {["Orders", "Stock", "Takings"].map((r, k) => (
          <div key={r} className="moon-plan-room h-[104px]" data-way={ROLES[i].ways[k]}>
            <span className="moon-plan-window" />
            <span className={`-mx-1 rounded-[4px] px-1 text-[12px]/[17px] font-[570] ${ROLES[i].ways[k] === "shut" ? "bg-card" : ""}`}>{r}</span>
            <svg viewBox="0 0 34 34" className="moon-plan-door" aria-hidden>
              <path d="M0 35.5H34" stroke="var(--card)" strokeWidth="3.4" />
              <path className="moon-plan-sweep" pathLength={100} d="M34 35.5A34 34 0 0 0 1 1.5" />
              <path className="moon-plan-leaf" d="M0 35.5H34" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </div>
        ))}
      </div>
      <div className="moon-plan-hall !min-h-[42px] !border-b-0 text-[12.5px] font-[560]">
        <span key={i} className={run ? "moon-arrive" : undefined}>
          {ROLES[i].name}
        </span>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
