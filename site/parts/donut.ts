import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "donut",
  name: "Donut",
  kind: "Component",
  purpose: "Shows the parts of a whole as a ring, and unrolls so they can be compared.",
  behaviour:
    "Press the ring, or pull it, and it uncurls into a strip whose pieces drop into the rows beside their names. There they start from the same edge, so the bigger one is plain. Press again and it rolls up.",
  file: "registry/moonlit/donut.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "ring", label: "Ring" },
    { id: "rows", label: "Lined up" },
    { id: "few", label: "Three parts" },
  ],
  checklist: [
    "It is one shape all the way from ring to rows, so nobody loses their place",
    "It can be pulled open by hand, stopped, and sent back",
    "Names, amounts and shares are always written beside it and never move",
    "Point at a piece or its name: it comes forward, the rest step back, and its share is written in the middle",
    "One colour, from strong to pale, in the order given; give a part its own colour if it has one",
    "Very small parts are still drawn",
    "Arrow keys read each part and Enter opens or closes it; every value is in a hidden table",
    "Reduced motion: it changes from ring to rows at once",
  ],
  keys: [
    ["← →", "Read the parts one by one"],
    ["Home / End", "First or last part"],
    ["Enter / Space", "Line them up, or roll it up"],
    ["Esc", "Stop reading"],
  ],
  props: [
    ["data", "DonutDatum[]", "key, label, value, color"],
    ["label", "string", "Names the chart"],
    ["totalLabel", "string", "Under the total, in the middle"],
    ["flat / defaultFlat / onFlatChange", "boolean", "Lined up in rows, or a ring"],
    ["format", "Intl.NumberFormatOptions", "For the amounts"],
    ["thickness", "number = 26", "Of the ring, in pixels"],
    ["active / onActiveChange", "number | null", "The part being read"],
  ],
  motion: [
    ["Drawn", "round from the top, once, when first seen · 1000 ms"],
    ["Opening", "uncurls, then each piece drops to its row, 29 ms apart · 1150 ms in all, and can be turned back at any point"],
    ["Pulled", "follows the hand 1:1; let go and it finishes the way it was going"],
    ["Reading", "the piece grows 2 px all round · 280 ms in, 440 ms out"],
    ["New data", "the pieces take their new sizes together (k260 c34)"],
  ],
  rules: [
    "Two to six parts. Put the rest together as everything else.",
    "Largest first, so the rows read as a ranking.",
    "Only for parts of one whole. If they don’t add up to something, use bars.",
  ],
  usage: {
    imports: `import { Donut } from "@/components/moonlit/donut";`,
    code: `<Donut
  label="Studio spending in November"
  totalLabel="in November"
  data={[
    { key: "rent", label: "Studio rent", value: 1450 },
    { key: "paper", label: "Paper and ink", value: 1180 },
    { key: "post", label: "Postage", value: 1090 },
  ]}
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
/>`,
  },
};
