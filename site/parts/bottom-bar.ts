import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "bottom-bar",
  name: "Bottom bar",
  kind: "Component",
  purpose: "The main places of an app, under the thumb.",
  behaviour:
    "Each tab has a dot for every page you are past its first, so you know where it will put you. Hold it, and the way back is above your thumb: slide to a page to see it, and let go to be there.",
  file: "registry/moonlit/bottom-bar.tsx",
  deps: [],
  states: [
    { id: "deep", label: "Three pages in" },
    { id: "start", label: "At the start" },
  ],
  checklist: [
    "Every tab says how far in it is, the ones you are not on as well",
    "Hold, slide and let go in one movement, or hold, lift and press",
    "The page being pointed at can be shown before the finger lifts",
    "Pressing the tab you are on goes back to its first page",
    "Changing tab is done all day, so nothing moves: it is simply the other tab",
    "Dots keep their room, so no name shifts when one comes",
    "A screen reader hears how many are new, how far in, and at which page",
    "Targets 68 px tall; the bar keeps clear of the phone’s own edge",
  ],
  keys: [
    ["Tab", "From tab to tab"],
    ["Enter · Space", "Go there; on the tab you are on, to its first page"],
    ["↑", "The way back, then ↑ ↓ and Enter"],
    ["Esc", "Stay where you are"],
  ],
  props: [
    ["items", "BottomBarItem[]", "{ id, label, icon, count, trail }"],
    ["trail", "string[]", "The names of the pages from the first to the one you are on"],
    ["value, defaultValue, onValueChange", "string", "The tab you are on"],
    ["onReturn", "(id, index) => void", "Go back to this page of that tab’s trail"],
    ["onPeek", "({ id, index } | null) => void", "The page being pointed at, so you can show it early"],
    ["label", "string", "Names it for a screen reader"],
  ],
  motion: [
    ["Changing tab", "none"],
    ["The way back", "grows from its tab over 340 ms, gone in 220 ms"],
    ["Dots", "360 ms as one comes or goes"],
    ["The first time you are two pages in", "the dots rise a little and settle, once, over 900 ms: a tab can be held"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Three to five tabs. A sixth belongs somewhere else.",
    "One or two short words for each, and always the words as well as the drawing.",
    "Keep each tab’s place when you leave it, or the dots are not true.",
    "On a wide screen, use a Sidebar.",
  ],
  usage: {
    imports: `import { Mail, Map, Route } from "lucide-react";
import { BottomBar } from "@/components/moonlit/bottom-bar";`,
    code: `<BottomBar
  value={tab}
  onValueChange={setTab}
  onReturn={(id, index) => goBackTo(id, index)}
  items={[
    { id: "walks", label: "Walks", icon: <Route />, trail: ["Walks", "Coast path", "Day two"] },
    { id: "map", label: "Map", icon: <Map /> },
    { id: "letters", label: "Letters", icon: <Mail />, count: 2 },
  ]}
/>`,
  },
};
