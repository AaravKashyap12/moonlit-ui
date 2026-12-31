import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "heatmap",
  name: "Activity heatmap",
  kind: "Component",
  purpose: "Shows a year of daily activity at a glance.",
  behaviour:
    "Each day is a square of paper; busier days carry a denser halftone of dots, printed from the first paint and settling to size when the grid scrolls into view.",
  file: "registry/moonlit/activity-heatmap.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "year", label: "A year" },
    { id: "quarter", label: "A quarter, large cells" },
  ],
  checklist: [
    "One colour, your brand's: value is the size of halftone dots at a fixed 4 px ruling, never a change of colour",
    "Five levels from quartiles of the busy days, or your own thresholds",
    "Labelled legend, Less … More; the levels' ranges are read to screen readers",
    "One tab stop: arrows by day and week, Home and End along a row",
    "The focused or hovered day shows its date and value in a small slip",
    "View as table: the same numbers week by week, newest first",
    "Every value is printed from the first paint; nothing waits on scrolling",
    "Narrow screens scroll sideways, open at the newest weeks and name the months in view",
    "Reduced motion: the dots are simply there",
  ],
  keys: [
    ["↑ ↓", "Previous or next day"],
    ["← →", "Same day, previous or next week"],
    ["Home / End", "First or last week in the row"],
    ["Ctrl + Home / End", "First or last day"],
    ["Esc", "Hide the slip"],
  ],
  props: [
    ["data", "{ date: string; value: number }[]", "YYYY-MM-DD; missing days count as zero"],
    ["label", "string", "Names the grid and captions the table"],
    ["unit", "{ one, other }", "The value's noun, for the slip, labels and table"],
    ["thresholds", "[number, number, number]", "Upper bounds of levels 1–3; default quartiles"],
    ["cellSize", "12 | 16 | 20", "Three, four or five dots across"],
    ["weekStartsOn · locale", "0 | 1 · string", "Monday and en-US by default"],
    ["legend · tableToggle · entrance", "boolean", "All on by default"],
  ],
  motion: [
    ["Settle", "only if the grid scrolls into view (or is replayed): printed dots grow from 80 % to full size · 440 ms · cubic-bezier(.2,.8,.12,1); visible weeks 9 ms apart, at most 240 ms late, all done by 680 ms; once"],
    ["Slip", "opacity and scale .97 → 1 from the day · 340 ms; closes in 220 ms · cubic-bezier(.2,.8,.12,1), like the tooltips; moves between days at once"],
    ["View swap", "old view leaves in 220 ms (opacity, scale .985, blur 2 px); new one arrives on a spring (420 ms, no bounce) from blur 2 px"],
    ["Reduced motion", "no settle; the slip and the view swap fade in 100–120 ms"],
  ],
  rules: [
    "Use it for rhythm and streaks over months; use a line chart when exact comparison is the point.",
    "Write unit as the thing counted, so the slip reads “3 proofs”.",
    "Put it on a card, or set --heatmap-surface to the colour behind it for the table's sticky header.",
  ],
  usage: {
    imports: `import { ActivityHeatmap } from "@/components/moonlit/activity-heatmap";`,
    code: `<ActivityHeatmap
  label="Proofs pulled, last 12 months"
  unit={{ one: "proof", other: "proofs" }}
  data={[
    { date: "2026-12-14", value: 6 },
    { date: "2026-12-13", value: 0 },
    // one entry per day
  ]}
/>`,
  },
};
