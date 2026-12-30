import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "treemap",
  name: "Treemap",
  kind: "Component",
  purpose: "Shows what takes up the room, and what would have to go for it to fit.",
  behaviour:
    "The limit is a line across the map. Press a tile and it moves below, at just the size it was, and the rest closes up; when the top part ends above the line, it fits. The least that would have to go is already marked.",
  file: "registry/moonlit/treemap.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "storage", label: "Storage" },
    { id: "fits", label: "It fits" },
    { id: "page", label: "A page's weight" },
  ],
  checklist: [
    "Nothing ever changes size: what stays and what goes always add up to the whole",
    "It works out the least that would have to go, as few things as possible, and will find another way",
    "Some things can be marked as having to stay",
    "The line can be moved, and it works it out again as you go",
    "Without a limit it is an ordinary treemap",
    "Tiles too small for words still say what they are, to a pointer and to a screen reader",
    "Arrow keys go to the nearest tile that way; Enter takes it out or puts it back",
    "Reduced motion: tiles change place at once",
  ],
  keys: [
    ["↑ ↓ ← →", "The nearest tile that way; on the line, move it"],
    ["Enter / Space", "Take it out, or put it back"],
    ["Shift + ↑ ↓", "On the line: ten steps"],
  ],
  props: [
    ["items", "TreemapItem[]", "id, label, value, keep"],
    ["limit / defaultLimit / onLimitChange", "number", "How much there is room for"],
    ["out / defaultOut / onOutChange", "string[]", "The ids of what has been taken out"],
    ["label", "string", "Names the chart"],
    ["format", "Intl.NumberFormatOptions", "For the sizes"],
    ["height", "number = 300", "In pixels"],
  ],
  motion: [
    ["Taking out", "the tile goes below and the rest closes up together · spring (k170 c25, about 500 ms), and can be sent back on the way"],
    ["The line", "1:1 under the hand"],
    ["Marks", "come and go in 440 ms"],
  ],
  rules: [
    "Five to thirty tiles. Put the crumbs together.",
    "Mark what has to stay, or it will suggest losing it.",
    "It finds the least that would do, not the least you would miss. That part is yours.",
  ],
  usage: {
    imports: `import { Treemap } from "@/components/moonlit/treemap";`,
    code: `<Treemap
  label="What takes up the storage"
  defaultLimit={100}
  items={[
    { id: "photos", label: "Photos", value: 41.2, keep: true },
    { id: "videos", label: "Videos", value: 22.6 },
    { id: "backup", label: "Old backup", value: 16.3 },
    { id: "music", label: "Music", value: 11.5 },
  ]}
  format={{ style: "unit", unit: "gigabyte" }}
/>`,
  },
};
