"use client";

import { Lamp, type LampInk, type LampKind } from "@/registry/moonlit/lamps";
import { type SearchItem, SearchResults } from "@/registry/moonlit/search-results";
import { usePressed } from "./tile";
import type { Demo } from "./types";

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

const THREE: [LampKind, LampInk, LampInk, string][] = [["desk", "brass", "brass", "col-start-1 w-[121px] -ms-[13px]"], ["bedside", "paper", "oak", "w-[93px] -ms-[26px]"], ["desk", "black", "black", "w-[112px] -ms-[31px]"]];
/** Tile: one word is lifted out, and the lights come on. */
function Tile({ run }: { run: number }) {
  const off = usePressed(run, 2650);
  return (
    <div className="w-[222px]">
      <div className="-mx-0.5 flex items-center gap-1.5">
        <span className="moon-search-word !px-2.5 !py-1" data-off={off ? "" : undefined} data-blame={off ? undefined : ""}>
          <span className={`text-[13px]/[18px] font-[560] tracking-[-0.012em] ${off ? "text-(--moon-subtle-foreground)" : ""}`}>brass</span>
        </span>
        <span className="moon-search-word !px-2.5 !py-1">
          <span className="text-[13px]/[18px] font-[560] tracking-[-0.012em]">lamp</span>
        </span>
        <span className="ms-auto text-[12.5px] text-muted-foreground">{off ? "3 found" : "1 found"}</span>
      </div>
      <div className="mt-5 flex items-end border-b border-foreground">
        {THREE.map(([kind, shade, stem, place], i) => (
          <span key={i} className={`moon-search-item flex-none ${place} ${i ? "" : "z-10"}`} data-is={off || !i ? "found" : "kept"} style={{ "--k": i * 2.4 } as React.CSSProperties}>
            <Lamp kind={kind} shade={shade} stem={stem} />
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { Proof, Tile };
