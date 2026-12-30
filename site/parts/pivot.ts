import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pivot",
  name: "Pivot table",
  kind: "Component",
  purpose: "Adds records up two ways at once, and says when the total misleads.",
  behaviour:
    "It tries every way of splitting the records, and tells you if one of them turns the answer round. Then give everybody the same mix: the strips under the rows slide level, the totals follow, and the rows change places.",
  file: "registry/moonlit/pivot.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "total", label: "The total alone" },
    { id: "split", label: "Split, and it turns round" },
    { id: "same", label: "With the same mix" },
    { id: "sums", label: "Plain sums" },
    { id: "empty", label: "Nothing yet" },
  ],
  checklist: [
    "Looks for the split that turns the answer round, among the fields you are not showing",
    "Says who is ahead, by how much, and why the total misleads",
    "A dot marks who is ahead in each column, so the odd one out is seen at once",
    "The strip under a row is its mix; the squares by the headings are its key",
    "On the way from one mix to the other every figure is true for the mix that is drawn",
    "A column a row has nothing in is left out of its mix, not counted as nought",
    "Works for sums as well as rates, and for less is better",
    "A real table to a screen reader; many columns scroll sideways inside it",
  ],
  keys: [
    ["Tab", "To what goes down, what goes across, and the mix"],
    ["← →", "Between the mix as it is, and the same for each"],
    ["Enter", "On the field named in the sentence: split by it"],
  ],
  props: [
    ["records", "Record<string, string | number>[]", "One for each combination, or one for each thing"],
    ["fields", "PivotField[]", "key and label: what they can be split by"],
    ["measure", "PivotMeasure", "label, of, per for a rate, better, format"],
    ["label, noun", "string", "Names the table; what per counts: parcels"],
    ["defaultDown, defaultAcross, onLayoutChange", "string", "What goes where"],
    ["level / defaultLevel / onLevelChange", "boolean", "Whether everybody is given the same mix"],
    ["hideFields", "boolean", "Leave out the lists over it"],
  ],
  motion: [
    ["The strips and the totals", "slide together on a spring (k130 c22, about 640 ms)"],
    ["The rows", "change places on the same spring"],
    ["A new split", "is there at once"],
  ],
  rules: [
    "Keep to fields with two to six values; a pivot by date is a chart.",
    "The same mix is the fair way to compare who did better. The total as it is, is what happened. Both are true.",
    "It can only look at the fields you give it. There may be a reason it has never heard of.",
  ],
  usage: {
    imports: `import { Pivot } from "@/components/moonlit/pivot";`,
    code: `<Pivot
  label="Parcels on time"
  noun="parcels"
  fields={[
    { key: "carrier", label: "Carrier" },
    { key: "distance", label: "Distance" },
  ]}
  measure={{ label: "On time", of: "ontime", per: "count" }}
  records={[
    { carrier: "Corvid", distance: "Near", count: 3744, ontime: 3388 },
    { carrier: "Corvid", distance: "Far", count: 1456, ontime: 1072 },
    { carrier: "Fleet", distance: "Near", count: 1012, ontime: 955 },
    { carrier: "Fleet", distance: "Far", count: 3588, ontime: 2917 },
  ]}
/>`,
  },
};
