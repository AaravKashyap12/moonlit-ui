"use client";

import { useEffect, useState } from "react";
import { Funnel, type FunnelStep } from "@/registry/moonlit/funnel";
import { part } from "@/site/parts/funnel";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const steps = (...all: [string, number][]): FunnelStep[] => all.map(([label, count]) => ({ key: label, label, count }));
const shop = steps(["Looked at something", 12400], ["Basket", 7320], ["Address", 5860], ["Delivery", 3340], ["Payment", 3010], ["Bought", 2890]);
const joining = steps(["Opened the form", 840], ["Name and email", 790], ["Proof of address, with a photograph", 310], ["Joined", 296]);

function Proof({ state }: { state: string }) {
  if (state === "joining")
    return (
      <Tray title="Joining the library" note="This term">
        <Funnel label="Joining the library, step by step" steps={joining} outcome="joined" />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="From the shop window to the till" note="Opens on Monday">
        <Funnel label="From looking to buying" steps={[]} />
      </Tray>
    );
  return (
    <Tray title="From the shop window to the till" note="December, every visitor">
      <Funnel label="From looking to buying, step by step" steps={shop} outcome="bought" />
    </Tray>
  );
}

const few = steps(["Looked", 1000], ["Basket", 610], ["Delivery", 330], ["Bought", 290]);
/** Tile: some of those who would have bought are kept, and come out at the bottom. */
function Tile({ run }: { run: number }) {
  const [kept, setKept] = useState<Record<string, number>>({});
  useEffect(() => {
    if (run) setKept(run % 2 ? { Delivery: 0.6 } : {});
  }, [run]);
  return (
    <div className="w-[290px] scale-[0.8] [&_.moon-funnel-key]:hidden!">
      <Funnel label="From looking to buying" steps={few} kept={kept} hideWords />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
