import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "surface",
  name: "Surface",
  kind: "Component",
  purpose: "Shows values over two things at once as a landscape, and lets you cut it to read one line.",
  behaviour:
    "Slide the cut and everything in front of it is taken away. Look straight at it and the block turns until the face of the cut is an ordinary area chart, with a scale down the side.",
  file: "registry/moonlit/surface.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "cut", label: "Cut at Friday" },
    { id: "facing", label: "Straight on" },
    { id: "whole", label: "Whole" },
  ],
  checklist: [
    "The face of the cut is the data itself, not a smoothed copy, whenever it stands on a row",
    "Drag to turn it; it always keeps inside its frame",
    "Heights start at zero and the scale has round numbers",
    "Point along the face to read it, in the block or straight on",
    "What was cut away stays as faint lines, so you know what is missing",
    "It takes its colours from the theme and needs no 3D library",
    "Arrow keys read along the cut and move it; Enter turns the block to face you",
    "Every value is in a hidden table",
    "Reduced motion: it changes view at once",
  ],
  keys: [
    ["← →", "Read along the cut"],
    ["↑ ↓", "Move the cut back or forward"],
    ["Enter / Space", "Look straight at it, or step back"],
    ["Home / End", "Either end of the cut"],
    ["Esc", "Stop reading"],
  ],
  props: [
    ["rows", "string[]", "Back to front, such as days"],
    ["columns", "string[]", "Left to right, such as hours"],
    ["values", "number[][]", "values[row][column], zero or more"],
    ["label", "string", "Names the chart"],
    ["cut / defaultCut / onCutChange", "number", "The row it is cut at"],
    ["facing / defaultFacing / onFacingChange", "boolean", "Looking straight at the cut"],
    ["format, formatTick", "Intl options, (value) => string", "The reading, and the scale"],
  ],
  motion: [
    ["Rising", "from flat, once, when first seen · 1000 ms"],
    ["Turned by hand", "1:1"],
    ["Facing", "the block turns, widens and clears together on a slow spring (k90 c20, about 700 ms), and can be turned back half-way"],
    ["The cut", "1:1 under the hand, then settles on a row (k190 c27)"],
  ],
  rules: [
    "Three to twelve rows, and up to about forty columns.",
    "Use it when the shape is the story. For exact figures across the board, use Heatmap or Table.",
    "Put the rows in their real order, or the landscape means nothing.",
  ],
  usage: {
    imports: `import { Surface } from "@/components/moonlit/surface";`,
    code: `<Surface
  label="People in the shop by day and hour"
  rows={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
  columns={hours}
  values={visitors}
  defaultCut={4}
/>`,
  },
};
