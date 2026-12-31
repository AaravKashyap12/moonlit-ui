import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "stat",
  name: "Stat",
  kind: "Component",
  purpose: "Shows a headline number with its change and its recent shape.",
  behaviour:
    "When the value changes the digits roll in tabular figures, one change arrow tilts up or down with the sign, and the sparkline, drawn once when first seen, reshapes in place.",
  file: "registry/moonlit/stat.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "row", label: "Overview" },
    { id: "single", label: "Single" },
  ],
  checklist: [
    "Digits roll on change in tabular figures, so nothing beside them shifts",
    "One arrow that tilts: up for a rise, down for a fall, level for no change",
    "Signed percentage beside the arrow, so the change never relies on colour",
    "invert for metrics where lower is better: colour follows meaning, the arrow follows the number",
    "Sparkline draws once, the first time it is seen; new data reshapes it in place",
    "One screen-reader sentence stands in for the visuals; live announces it politely",
    "Reduced motion: values change at once; the line is already drawn",
  ],
  keys: [],
  props: [
    ["Stat", "label, value, format?, locale?", "The headline number; format is Intl.NumberFormat options"],
    ["Stat change", "change?, period?, invert?", "change is a fraction (0.124 = +12.4%); period is what it changed from, such as on last month"],
    ["Stat extras", "data?, live?", "Sparkline values, oldest first; live announces changes politely"],
    ["Sparkline", "data", "The line on its own; fills its box"],
  ],
  motion: [
    ["Digit roll", "700 ms · cubic-bezier(.2,.8,.12,1); fades 360 ms"],
    ["Arrow tilt", "rotate 0 / −45° / 45° on --moon-ease-glide · 700 ms spring"],
    ["Sparkline draw", "path length 0 → 1 · 1100 ms · cubic-bezier(.5,0,.12,1), once; end dot lands at 800 ms · 360 ms"],
    ["Reshape", "line and dot move to new data · 640 ms · cubic-bezier(.5,0,.12,1)"],
    ["Reduced motion", "no roll, no draw, no tilt travel"],
  ],
  rules: [
    "Always pass period so the change has a reference.",
    "Use invert for costs, churn and errors, where a fall is good.",
    "Animate only on a deliberate change (a filter or a refresh), not on every poll.",
  ],
  usage: {
    imports: `import { Stat } from "@/components/moonlit/stat";`,
    code: `<Stat
  label="Revenue"
  value={48210}
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
  change={0.124}
  period="on last month"
  data={[31, 34, 33, 38, 36, 41, 44, 43, 48]}
/>`,
  },
};
