import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "small-multiples",
  name: "Small multiples",
  kind: "Component",
  purpose: "Many small charts, and which of them moved together.",
  behaviour:
    "Press one. Its line is laid over the others and slides along each until it fits, and how far it had to go is the answer: three days after, or two days before. What moved with it comes to the front; what didn’t goes pale.",
  file: "registry/moonlit/small-multiples.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "late", label: "Held against the rest" },
    { id: "all", label: "All of them" },
    { id: "orders", label: "Nothing moved with it" },
    { id: "empty", label: "Nothing yet" },
  ],
  checklist: [
    "Says what moved before it as well as after: that is where to look for the cause",
    "A line that went the other way is matched upside down, and says so",
    "Steady climbs and a day’s jitter are left out, so two things that only grow are not called alike",
    "Two lines have to be high together and turn together. Tried on wandering lines with nothing to do with each other, it was fooled by at most one pair in five hundred over sixty dates",
    "Point at a day in one and it is read in all of them",
    "Each chart is a button that says its value and how it moved",
    "Days with no figure leave a gap",
    "Reduced motion: the charts change place, and the line is laid, at once",
  ],
  keys: [
    ["← ↑ → ↓", "From chart to chart"],
    ["Enter / Space", "Hold it against the rest, or put it back"],
    ["Escape", "Put it back"],
  ],
  props: [
    ["series", "SmallMultiple[]", "id, label, values (null for a gap), format"],
    ["dates", "string[]", "A name for each value, oldest first"],
    ["label, unit", "string", "Names the set; what one step is called: day"],
    ["against / defaultAgainst / onAgainstChange", "string | null", "The one held against the rest, by id"],
    ["reach", "number", "The furthest one may lag behind another"],
    ["hideWords", "boolean", "Leave out the line under them"],
  ],
  motion: [
    ["The line", "slides along each chart to where it fits, on a spring (k90 c19, about 800 ms)"],
    ["The charts", "change place on a spring (k150 c24), and can be turned back on the way"],
    ["The day", "1:1 with the pointer"],
  ],
  rules: [
    "Four to sixteen charts, over sixty dates or more; with fewer, it asks for a closer fit.",
    "Moving together is a reason to look, not a proof that one caused the other.",
    "Each has a scale of its own: compare shapes, and read the figures.",
  ],
  usage: {
    imports: `import { SmallMultiples } from "@/components/moonlit/small-multiples";`,
    code: `<SmallMultiples
  label="The shop, day by day"
  dates={dates}
  defaultAgainst="late"
  series={[
    { id: "late", label: "Late parcels", values: late },
    { id: "ill", label: "Packers off ill", values: ill },
    { id: "refunds", label: "Refunds", values: refunds, format: { style: "currency", currency: "GBP" } },
    { id: "visits", label: "Visits", values: visits },
  ]}
/>`,
  },
};
