import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "overview",
  name: "Overview",
  kind: "Component",
  purpose: "A full-screen menu made of the pages themselves.",
  behaviour:
    "Step back, and the page you are on gets smaller until all the others are lying round it, just as you left them. You see where you are and what each of them is. Walk up to one, and that is the page you are on.",
  file: "registry/moonlit/overview.tsx",
  deps: [],
  wide: true,
  states: [
    { id: "open", label: "Stepped back" },
    { id: "page", label: "On a page" },
  ],
  checklist: [
    "The pages are the real ones, as far down as you had read them, not pictures of them",
    "It says which one you are on",
    "Turn round halfway: it goes back from where it is",
    "Names and edges stay the same size, however small the pages get",
    "On a page, only that page is drawn; the others cost nothing",
    "Lays them out as large as they will go, in any shape of window",
    "Arrow keys go across and down; the focus lands in the page you choose",
    "Reduced motion: you are there, or here",
  ],
  keys: [
    ["← → ↑ ↓", "From page to page"],
    ["Enter", "Go there"],
    ["Esc", "Back to the page you were on"],
  ],
  props: [
    ["pages", "OverviewPage[]", "{ id, label, page }; the page is given all the room when you are on it"],
    ["value, defaultValue, onValueChange", "string", "The page you are on"],
    ["open, defaultOpen, onOpenChange", "boolean", "Stepped back, or not. Give it a button"],
    ["columns", "number", "How many side by side; otherwise whatever makes them largest"],
    ["className", "string", "Give it a height"],
  ],
  motion: [
    ["Stepping back and up", "560 to 720 ms, a soft start and a long rest, in a straight line"],
    ["Names", "come 180 ms after, over 340 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For four to a dozen pages that look different from each other. If they all look alike, names do better.",
    "Heavy pages: give a light one until it is the page you are on.",
    "Keep one button for it, always in the same place, and a name on it.",
    "For a site with dozens of pages, use a Mega menu.",
  ],
  usage: {
    imports: `import { Overview } from "@/components/moonlit/overview";`,
    code: `<button onClick={() => setOpen(!open)}>All pages</button>
<Overview
  className="h-dvh"
  open={open}
  onOpenChange={setOpen}
  value={page}
  onValueChange={setPage}
  pages={[
    { id: "notes", label: "Notes", page: <Notes /> },
    { id: "board", label: "Board", page: <Board /> },
  ]}
/>`,
  },
};
