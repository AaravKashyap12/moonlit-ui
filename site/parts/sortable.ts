import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "sortable",
  name: "Sortable list",
  kind: "Component",
  purpose: "Puts a short list in the order you choose.",
  behaviour:
    "A slip lifts by its handle and follows your hand; its neighbours step aside as it passes, so the space it will land in is always open. Let go and it drops in, and focus stays with it.",
  file: "registry/moonlit/sortable-list.tsx",
  deps: ["@base-ui/react", "lucide-react", "motion"],
  states: [{ id: "run", label: "Run order" }],
  checklist: [
    "Drag by the handle with a mouse, pen or finger; the rest of the slip stays clickable and the page still scrolls",
    "Keyboard: Space lifts, arrows (or Home / End) move, Space drops, Escape cancels; Tab away also cancels",
    "Every row has a menu with Move up, Move down, Move to top and Move to bottom",
    "Focus stays on the moved slip’s handle, or returns to its menu button",
    "A polite live region announces “Moved to position 3 of 6”, and each step while lifted",
    "Controlled: the order changes only through onReorder",
  ],
  keys: [
    ["Space / Enter", "Lift the focused slip, or drop it"],
    ["↑ ↓ · Home End", "Move the lifted slip"],
    ["Esc", "Cancel the move"],
    ["Tab", "Handle, then the row’s menu button"],
  ],
  props: [
    ["items", "T[] with a stable id", ""],
    ["onReorder", "(items, { id, from, to }) => void", "Set the new order here"],
    ["getLabel", "(item) => string", "Names the handle, the menu and the announcements"],
    ["children", "(item, { index, lifted }) => ReactNode", "The slip’s content"],
    ["numbered", "boolean", "Prints positions in the margin. Default true"],
  ],
  motion: [
    ["Lift", "on pointerdown or Space: scale 1.01 · spring 260 ms, bounce 0; a soft shadow fades in over 280 ms (out in 440 ms); no tilt"],
    ["Drag", "follows the pointer 1:1; past the ends, a fifth of the distance"],
    ["Making room", "a neighbour steps aside as the slip’s middle passes its own · spring 460 ms, bounce 0; 300 ms for keys, where the slip travels too"],
    ["Drop", "the slip settles into the open space, keeping its release velocity · 400 ms spring, bounce .12"],
    ["Keys and menu", "the same glide, 300 ms (keys) or 460 ms (menu), bounce 0"],
    ["Reduced motion", "slips change place at once, nothing scales; the shadow fades in 100 ms"],
  ],
  rules: [
    "Keep it to short lists you can see whole; long lists want explicit positions instead.",
    "Give every item a short label for getLabel: it is what screen reader users hear.",
    "Save the order in onReorder; don’t wait for a separate Save button unless the order is a draft.",
  ],
  usage: {
    imports: `import { useState } from "react";
import { SortableList } from "@/components/moonlit/sortable-list";`,
    code: `const [jobs, setJobs] = useState(initialJobs);

<SortableList
  aria-label="Run order"
  items={jobs}
  onReorder={setJobs}
  getLabel={(job) => job.title}
>
  {(job) => (
    <div>
      <p className="text-sm">{job.title}</p>
      <p className="text-[13px] text-muted-foreground">{job.client}</p>
    </div>
  )}
</SortableList>`,
  },
};
