import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "running-total",
  name: "Running total",
  kind: "Component",
  purpose: "A number that shows its working: what was added is written underneath, and the sum is done.",
  behaviour:
    "When the value changes, the difference is written under it, figure under figure, a line is ruled, and the columns are added from the right with a small one carried over where it is needed. Then the working is cleared away.",
  file: "registry/moonlit/running-total.tsx",
  deps: [],
  states: [
    { id: "basket", label: "A basket" },
    { id: "raised", label: "Large" },
    { id: "live", label: "Without the working" },
  ],
  checklist: [
    "Any currency, unit or language Intl.NumberFormat knows, with its own marks and places",
    "Room for the working is always kept, so nothing on the page moves",
    "Read out as one number, and with announce each new total is said once",
    "If changes come faster than anyone could follow, the figures simply turn over",
    "Another change halfway through starts from the right number, never from a wrong one",
    "Reduced motion: the difference is shown for a moment, and nothing moves",
  ],
  keys: [],
  props: [
    ["value", "number", "The number"],
    ["format", "Intl.NumberFormatOptions", "{ style: \"currency\", currency: \"GBP\" }"],
    ["locale", "string", "The reader’s own when left out"],
    ["working", "boolean = true", "Show the sum. Without it no room is kept, and the figures turn over"],
    ["pace", "number = 120", "Milliseconds from one column to the next"],
    ["announce", "boolean = false", "Read each new total out"],
  ],
  motion: [
    ["What is added", "written in 260 ms, and the line ruled from the right in 380 ms"],
    ["Each column", "120 ms after the one to its right; a figure turns in 420 ms"],
    ["The whole sum", "about 1.5 to 2 seconds, then it is cleared in 340 ms"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "For a total people are changing themselves: a basket, a budget, a score.",
    "Not for figures that never stop. Use working={false} for those, and only one on a page.",
    "For a figure beside its trend use Stat.",
  ],
  usage: {
    imports: `import { RunningTotal } from "@/components/moonlit/running-total";`,
    code: `<RunningTotal value={total} format={{ style: "currency", currency: "GBP" }} announce />`,
  },
};
