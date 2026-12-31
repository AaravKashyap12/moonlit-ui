"use client";

import { useEffect, useState } from "react";
import { Flow, type FlowLink, type FlowNode } from "@/registry/moonlit/flow";
import { part } from "@/site/parts/flow";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const nodes: FlowNode[] = [
  { id: "prints", label: "Prints" },
  { id: "classes", label: "Classes" },
  { id: "grant", label: "Grant" },
  { id: "studio", label: "Studio" },
  { id: "school", label: "School" },
  { id: "wages", label: "Wages" },
  { id: "rent", label: "Rent" },
  { id: "paper", label: "Paper" },
  { id: "saved", label: "Saved" },
];
const links: FlowLink[] = [
  { from: "prints", to: "studio", value: 5200 },
  { from: "classes", to: "studio", value: 700 },
  { from: "classes", to: "school", value: 2300 },
  { from: "grant", to: "school", value: 1800 },
  { from: "studio", to: "wages", value: 2400 },
  { from: "studio", to: "rent", value: 1500 },
  { from: "studio", to: "paper", value: 1100 },
  { from: "studio", to: "saved", value: 900 },
  { from: "school", to: "wages", value: 2900 },
  { from: "school", to: "rent", value: 700 },
  { from: "school", to: "paper", value: 500 },
];
const visits: { nodes: FlowNode[]; links: FlowLink[] } = {
  nodes: [
    { id: "search", label: "Search" },
    { id: "letter", label: "Newsletter" },
    { id: "friends", label: "Links from friends" },
    { id: "looked", label: "Looked round" },
    { id: "left", label: "Left at once" },
    { id: "bought", label: "Bought" },
    { id: "later", label: "Saved for later" },
    { id: "went", label: "Went away" },
  ],
  links: [
    { from: "search", to: "looked", value: 3100 },
    { from: "search", to: "left", value: 2600 },
    { from: "letter", to: "looked", value: 1900 },
    { from: "letter", to: "left", value: 300 },
    { from: "friends", to: "looked", value: 1200 },
    { from: "friends", to: "left", value: 500 },
    { from: "looked", to: "bought", value: 1400 },
    { from: "looked", to: "later", value: 1700 },
    { from: "looked", to: "went", value: 3100 },
  ],
};

function Proof({ state }: { state: string }) {
  if (state === "visits")
    return (
      <Tray title="Where visitors came from, and what they did" note="Last 28 days" wide>
        <Flow label="Visitors by source and result" {...visits} hint="Pull a source down to see who would be missing" />
      </Tray>
    );
  return (
    <Tray title="A year of the studio’s money" note="In on the left, out on the right" wide>
      <Flow label="Studio money, in and out" nodes={nodes} links={links} format={pounds} defaultLevels={state === "less" ? { grant: 0 } : undefined} height={320} />
    </Tray>
  );
}

const small = { nodes: nodes.filter((n) => n.id !== "paper"), links: links.filter((l) => l.to !== "paper") };
/** Tile: one source is turned down, then another, then all of it comes back. */
function Tile({ run }: { run: number }) {
  const [levels, setLevels] = useState<Record<string, number>>({});
  useEffect(() => {
    if (run) setLevels([{}, { prints: 0.25 }, { grant: 0 }][run % 3]!);
  }, [run]);
  return (
    <div className="w-[250px] [&_.moon-flow-name]:hidden!">
      <Flow label="Money in and out" {...small} height={150} levels={levels} hint={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
