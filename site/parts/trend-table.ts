import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "trend-table",
  name: "Trend table",
  kind: "Component",
  purpose: "Rows with a small line each, ranked by how they have changed since a day you choose.",
  behaviour:
    "Drag the day across the table. Every change is counted from there, each line is drawn strong from there on, and the rows take their new order as you go. The words say when another day would put somebody else on top.",
  file: "registry/moonlit/trend-table.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "shop", label: "What sells" },
    { id: "early", label: "Counted from the spring" },
    { id: "less", label: "Less is better" },
  ],
  checklist: [
    "The strip over the lines shows who would come top for each day you might have counted from",
    "It says when the answer turns, so nobody picks a day to suit themselves without it showing",
    "Rows can be put in order by change, by the figure now, or by name",
    "Green and red mean better and worse, whichever way that is",
    "A week with no figure leaves a gap in the line",
    "A real table to a screen reader, in the order it is drawn; the day is a slider",
    "Narrow, the figure now gives way to the line",
    "Reduced motion: rows change place at once",
  ],
  keys: [
    ["← →", "A date earlier or later"],
    ["Page Up / Down", "To where the answer turns"],
    ["Home / End", "The first date, or the last but one"],
  ],
  props: [
    ["rows", "TrendRow[]", "id, label, values (null for a gap), better"],
    ["dates", "string[]", "A name for each value, oldest first"],
    ["label, rowLabel", "string", "Names the table, and its first column"],
    ["since / defaultSince / onSinceChange", "number", "The date it is counted from, as an index"],
    ["defaultSort", "change · now · name", "The order to begin with"],
    ["format", "Intl.NumberFormatOptions", "For the figures"],
  ],
  motion: [
    ["The day", "1:1 under the hand, from date to date"],
    ["Rows", "change places on a spring (k230 c29, about 420 ms), and can be turned back on the way"],
    ["The figures", "change at once: they are being read"],
  ],
  rules: [
    "Three to twelve rows.",
    "Each line has a scale of its own, so compare their shapes and the figures, not their heights.",
    "Say more or less for better, or a slower page will look like good news.",
  ],
  usage: {
    imports: `import { TrendTable } from "@/components/moonlit/trend-table";`,
    code: `<TrendTable
  label="What sells, month by month"
  rowLabel="Product"
  dates={["Aug", "Sep", "Oct", "Nov", "Dec"]}
  rows={[
    { id: "posters", label: "Posters", values: [260, 330, 350, 352, 360] },
    { id: "cards", label: "Postcards", values: [560, 480, 560, 610, 700] },
    { id: "bags", label: "Tote bags", values: [310, 300, 250, null, 214] },
  ]}
/>`,
  },
};
