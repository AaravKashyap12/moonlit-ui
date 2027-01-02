"use client";

import { useEffect, useState } from "react";
import { Lamp, type LampInk, type LampKind } from "@/registry/moonlit/lamps";
import { type SearchItem, SearchResults } from "@/registry/moonlit/search-results";
import type { Demo } from "./types";
import { part } from "@/site/parts/search-results";

const ASKED: Record<string, string> = { few: "brass reading lamp under £60", none: "red brass lamp for the garden", many: "lamp" };
const RECIPES: SearchItem[] = [
  { id: "a", title: "Leek and potato soup", text: "Four things, and half an hour", words: "quick winter vegetable" },
  { id: "b", title: "Lemon pudding", text: "It makes its own sauce underneath", words: "quick sweet" },
  { id: "c", title: "Beetroot soup", text: "With a spoon of something sour", words: "winter vegetable" },
  { id: "d", title: "Winter slaw", text: "Nothing in it is cooked", words: "quick vegetable cabbage" },
  { id: "e", title: "Fish soup", text: "For when the boat comes in", words: "winter" },
  { id: "f", title: "Flatbreads", text: "In a dry pan, while the soup is on", words: "quick bread" },
];
function Proof({ state }: { state: string }) {
  if (state === "plain") return <SearchResults key={state} items={RECIPES} defaultQuery="quick winter soup" noun={["recipe", "recipes"]} className="mx-auto max-w-[1040px]" />;
  return <SearchResults key={state} defaultQuery={ASKED[state]} className="mx-auto max-w-[1040px]" />;
}

const SIX: [LampKind, LampInk, LampInk][] = [["desk", "brass", "brass"], ["desk", "green", "black"], ["bedside", "paper", "oak"], ["desk", "red", "black"], ["clip", "blue", "black"], ["desk", "black", "black"]];
/** Tile: one word is lifted out, and the lights come on. */
function Tile({ run }: { run: number }) {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!run) return;
    const ts = [setTimeout(() => setOff(true), 250), setTimeout(() => setOff(false), 2900)];
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-tray w-[248px] !rounded-[17px] !p-1">
      <div className="flex gap-1.5 px-2 pt-1.5 pb-2">
        <span className="moon-search-word bg-card !px-2.5 !py-1" data-off={off ? "" : undefined} data-blame={off ? undefined : ""}>
          <span className={`text-[13px]/[18px] font-[560] ${off ? "text-(--moon-subtle-foreground)" : ""}`}>brass</span>
        </span>
        <span className="moon-search-word bg-card !px-2.5 !py-1">
          <span className="text-[13px]/[18px] font-[560]">lamp</span>
        </span>
        <span className="ms-auto self-center pe-1 text-[12.5px] text-muted-foreground">{off ? "6 found" : "1 found"}</span>
      </div>
      <div className="moon-search-shelves !min-h-0 !grid-cols-3 !gap-[5px] !p-1.5">
        {SIX.map(([kind, shade, stem], i) => (
          <span key={i} className="moon-search-item !rounded-[5px]" data-is={off || !i ? "found" : "kept"} style={{ "--k": i * 1.6 } as React.CSSProperties}>
            <span className="moon-search-picture px-1.5 pt-1">
              <Lamp kind={kind} shade={shade} stem={stem} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
