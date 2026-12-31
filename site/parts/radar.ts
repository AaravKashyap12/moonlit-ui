import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "radar",
  name: "Radar",
  kind: "Component",
  purpose: "Draw what you want, and it finds what comes closest.",
  behaviour:
    "Pull the corners to say how much, how light, how dear. The one that comes closest is laid over your shape, red where it falls short, with the rest in order beside it. Press a corner’s name if it doesn’t matter to you.",
  file: "registry/moonlit/radar.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "bags", label: "Something has it all" },
    { id: "hard", label: "Nothing has it all" },
    { id: "coffee", label: "By taste" },
    { id: "empty", label: "Nothing yet" },
  ],
  checklist: [
    "Further out is always better, so for a price the rim is the cheapest",
    "Knows about, at least and at most: cheaper than you asked is never a miss",
    "Judged by how far each corner is out, never by the area, which means nothing",
    "Says what each one lacks, in its own units",
    "A corner can be left out, and the shape closes over it",
    "Two that both have it all are put in order by what they have to spare",
    "Every corner is a slider, and says what comes closest as it moves",
    "Reduced motion: shapes and rows change at once",
  ],
  keys: [
    ["Tab", "From corner to corner, then down the list"],
    ["← →", "Ask for a little less or more"],
    ["Page Up / Down, Home, End", "Further, and to the ends"],
    ["Space on a name", "It doesn’t matter, or it does again"],
  ],
  props: [
    ["axes", "RadarAxis[]", "key, label, want (about, at least, at most), format, miss, min, max"],
    ["items", "RadarItem[]", "id, label, and values by axis"],
    ["label", "string", "Names the chart"],
    ["wish / defaultWish / onWishChange", "Record<string, number>", "What is asked for; also gives what comes closest"],
    ["defaultIgnored", "string[]", "The axes that don’t matter to begin with"],
    ["show, hideList", "number, boolean", "How many to list, or none"],
  ],
  motion: [
    ["The corners", "1:1 under the hand"],
    ["What comes closest", "one shape turns into the next on a spring (k160 c23, about 560 ms)"],
    ["The list", "rows change place on the same spring"],
  ],
  rules: [
    "Five to seven corners, and four to thirty things.",
    "To compare two things closely, put their figures in a table: a radar is for asking, not for reading.",
    "Say miss in the words a shopper would use: heavier, dearer.",
  ],
  usage: {
    imports: `import { Radar } from "@/components/moonlit/radar";`,
    code: `<Radar
  label="Bags"
  axes={[
    { key: "price", label: "Price", want: "at most", miss: "dearer", format: { style: "currency", currency: "GBP" } },
    { key: "room", label: "Room", want: "at least", miss: "smaller", format: { style: "unit", unit: "liter" } },
    { key: "rain", label: "In the rain", want: "at least", miss: "less dry", format: { style: "unit", unit: "hour" } },
  ]}
  items={[
    { id: "ash", label: "Ash", values: { price: 48, room: 18, rain: 1 } },
    { id: "maple", label: "Maple", values: { price: 110, room: 28, rain: 6 } },
    { id: "rowan", label: "Rowan", values: { price: 84, room: 25, rain: 4 } },
  ]}
/>`,
  },
};
