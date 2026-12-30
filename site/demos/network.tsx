"use client";

import { useEffect, useState } from "react";
import { Network, type NetworkLink, type NetworkNode } from "@/registry/moonlit/network";
import { part } from "@/site/parts/network";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const names = (...all: string[]): NetworkNode[] => all.map((label, i) => ({ id: label, label, anchor: i === 0 }));
const joins = (...all: string[]): NetworkLink[] => all.map((pair) => ({ from: pair.split(" > ")[0]!, to: pair.split(" > ")[1]! }));

const shop = names("Internet", "Shop", "Email", "Payments", "Stock", "Search", "Bank link", "Refunds", "Receipts", "Photos", "Warehouse", "Suppliers", "Newsletter");
const shopLinks = joins("Internet > Shop", "Internet > Email", "Shop > Payments", "Shop > Stock", "Shop > Search", "Payments > Bank link", "Payments > Refunds", "Payments > Receipts", "Email > Receipts", "Email > Newsletter", "Search > Photos", "Stock > Photos", "Stock > Warehouse", "Warehouse > Suppliers");
const line = names("Harbour", "Market Street", "Old Mill", "Castle", "Riverside", "Hill Top", "Quarry", "Long Lane", "Sandwick");
const lineLinks = joins("Harbour > Market Street", "Harbour > Old Mill", "Market Street > Castle", "Old Mill > Castle", "Castle > Riverside", "Riverside > Hill Top", "Riverside > Quarry", "Old Mill > Long Lane", "Long Lane > Sandwick");

function Proof({ state }: { state: string }) {
  if (state === "stations")
    return (
      <Tray title="Stations" note="Which one could we close for a week?">
        <Network label="Stations and the track between them" nodes={line} links={lineLinks} />
      </Tray>
    );
  return (
    <Tray title="What the shop runs on" note="Thirteen services, all hanging from one">
      <Network label="What the shop runs on" nodes={shop} links={shopLinks} defaultTaken={state === "without" ? ["Stock"] : undefined} />
    </Tray>
  );
}

const small = names("Internet", "Shop", "Email", "Stock", "Pay", "Bank", "Refunds");
const smallLinks = joins("Internet > Shop", "Internet > Email", "Shop > Stock", "Shop > Pay", "Pay > Bank", "Pay > Refunds");
/** Tile: one is taken away and two fall; then it is all hung up again. */
function Tile({ run }: { run: number }) {
  const [taken, setTaken] = useState<string[]>([]);
  useEffect(() => {
    if (run) setTaken(run % 2 ? ["Pay"] : []);
  }, [run]);
  return (
    <div className="w-[250px] scale-[0.82]">
      <Network label="Services" nodes={small} links={smallLinks} taken={taken} hideWords />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
