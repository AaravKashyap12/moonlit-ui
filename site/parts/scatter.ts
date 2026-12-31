import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "scatter",
  name: "Scatter",
  kind: "Component",
  purpose: "Shows things you could choose by two measures, and helps you choose.",
  behaviour:
    "A ruler is laid against the dots from the good corner, and the first one it touches is the best there is. Tilt it to say what matters more to you, and it rolls round to the next. Whatever is beaten both ways goes pale.",
  file: "registry/moonlit/scatter.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "lamps", label: "Price and battery" },
    { id: "battery", label: "Battery matters more" },
    { id: "flats", label: "Less is better, both ways" },
  ],
  checklist: [
    "What another one beats both ways is pale; point at it and it says which, and by how much",
    "The answer is in words and in your own units: if one more hour is worth £3 to you, it’s Heron",
    "The strip shows how long each one stays the best, so a close call looks like one",
    "Less or more can be the better way, on either axis",
    "Take hold of the ruler itself, or slide the strip",
    "Names are written on the good side of the dots, where there is nothing to run into",
    "By keyboard: one slider reads the dots, the other tilts the ruler, and Page Up goes to the next that wins",
    "Every value, and whether it is worth considering, is in a hidden table",
    "Reduced motion: the ruler is simply there",
  ],
  keys: [
    ["← →", "On the plot: read each dot. On the strip: tilt a little"],
    ["Page Up / Down", "On the strip: to the next one that wins"],
    ["Home / End", "Only one thing matters, or only the other"],
    ["Esc", "Stop reading"],
  ],
  props: [
    ["points", "ScatterPoint[]", "id, label, x, y"],
    ["x, y", "ScatterAxis", "label, better (less or more), format, formatTick, one"],
    ["label", "string", "Names the chart"],
    ["weight / defaultWeight / onWeightChange", "number", "What matters: 0 is x alone, 1 is y alone. It tells you which one wins"],
    ["height", "number = 260", "Of the plot, in pixels"],
  ],
  motion: [
    ["The ruler", "comes in from the good corner and stops at the first dot, once · 950 ms"],
    ["Tilting", "1:1 by hand; by key or press on a spring (k170 c25), rolling over every dot on the way"],
    ["The winner", "grows and takes the colour in 360 ms"],
  ],
  rules: [
    "Use it when each dot is something a person could choose. For a crowd of measurements, use another chart.",
    "Write one as you would say it: one more hour, a minute less each way.",
    "Two measures never tell the whole story. Say what is left out.",
  ],
  usage: {
    imports: `import { Scatter } from "@/components/moonlit/scatter";`,
    code: `<Scatter
  label="Reading lamps by price and battery"
  points={[
    { id: "wren", label: "Wren", x: 38, y: 11 },
    { id: "heron", label: "Heron", x: 72, y: 27 },
    { id: "kestrel", label: "Kestrel", x: 128, y: 41 },
    { id: "teal", label: "Teal", x: 108, y: 22 },
  ]}
  x={{ label: "Price", better: "less", format: { style: "currency", currency: "GBP" } }}
  y={{ label: "Battery", better: "more", one: "one more hour", format: { style: "unit", unit: "hour" } }}
/>`,
  },
};
