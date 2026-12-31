import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "flow",
  name: "Flow",
  kind: "Component",
  purpose: "Shows where something comes from and where it goes, and what happens if some of it stops.",
  behaviour:
    "The sources are taps. Pull one down and less runs through everything it feeds, and each place empties from the top, so what is missing can be seen. Every ribbon keeps the colours of where it came from, to the very end.",
  file: "registry/moonlit/flow.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "money", label: "Money" },
    { id: "less", label: "Without the grant" },
    { id: "visits", label: "Visitors" },
  ],
  checklist: [
    "Give it places and the amounts between them; it works out the columns",
    "Nothing else moves while a source is turned: each place keeps the room it had",
    "A line in plain words says how much less comes in and who loses the most",
    "Point at a place to follow what reaches it and what leaves it, and read what it is made of",
    "Each source is a slider for the keyboard; the other places can be reached with Tab",
    "Names never overlap: every place has room for its own, however little runs through it",
    "The amounts are in a hidden table",
    "Reduced motion: no drawing in, and the taps turn at once",
  ],
  keys: [
    ["Tab", "To each source, then each place"],
    ["↑ ↓", "Turn a source by 5%; with Shift, by 25%"],
    ["Home / End", "Off, or full on"],
    ["Esc", "Full on again"],
  ],
  props: [
    ["nodes", "FlowNode[]", "id, label, and a color for a source; in the order they should stand"],
    ["links", "FlowLink[]", "from, to, value"],
    ["label", "string", "Names the chart"],
    ["levels / defaultLevels / onLevelsChange", "Record<string, number>", "How far each source is turned on, 0 to 1"],
    ["format", "Intl.NumberFormatOptions", "For the amounts"],
    ["height", "number = 300", "In pixels; the width follows the container"],
    ["hint", "ReactNode | false", "The line under it before anything is turned"],
  ],
  motion: [
    ["Drawn", "from left to right, once, when first seen · 1100 ms"],
    ["Turned by hand", "1:1; the last 3% at either end is taken for you"],
    ["By keyboard, and back on", "a spring (k210 c28, about 450 ms), no bounce"],
    ["Following", "280 ms in, 440 ms out"],
  ],
  rules: [
    "Three or four sources, and three or four ends. More, and it's a tangle.",
    "Order the places so that the thickest ribbons cross least.",
    "It assumes each place passes on what it gets in the same shares. Say so if yours doesn't.",
  ],
  usage: {
    imports: `import { Flow } from "@/components/moonlit/flow";`,
    code: `<Flow
  label="Studio money, in and out"
  nodes={[
    { id: "prints", label: "Prints" },
    { id: "grant", label: "Grant" },
    { id: "studio", label: "Studio" },
    { id: "rent", label: "Rent" },
    { id: "saved", label: "Saved" },
  ]}
  links={[
    { from: "prints", to: "studio", value: 5200 },
    { from: "grant", to: "studio", value: 1800 },
    { from: "studio", to: "rent", value: 5400 },
    { from: "studio", to: "saved", value: 1600 },
  ]}
/>`,
  },
};
