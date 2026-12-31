import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "chart",
  name: "Line chart",
  kind: "Component",
  purpose: "Shows change over a period, read point by point.",
  behaviour:
    "A hairline rule snaps to the nearest real point and its label in the margin rolls to the new values; at rest the same label is the lines' end label.",
  file: "registry/moonlit/line-chart.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "compare", label: "Two series" },
    { id: "brush", label: "Brush" },
  ],
  checklist: [
    "Straight segments; a missing value is a gap with dots across it, never a drop to zero",
    "One colour: the series it is about is in your brand colour over a light wash, with a dot on its latest point. The second is grey and dashed. Both are labelled in the legend and the margin",
    "Legend keys are toggle buttons: hover or focus previews a series, a press pins it, Clear or Escape lets go",
    "Pointer, touch and keyboard all reach the same pinned state",
    "The rule snaps to real points only, and skips gaps",
    "The plot is a slider: arrows walk the points, Home and End jump, Escape lets go",
    "A visually hidden table carries every value for screen readers",
    "Brush: drag the window, its edges, or the empty track; a flick coasts and settles",
    "Brush handles are sliders too, with arrow, Shift and Home/End steps",
    "Lines draw in once, when the chart is first seen",
    "Reduced motion: no draw, no glide; values change without rolling",
  ],
  keys: [
    ["← →", "Previous or next point"],
    ["Page Up / Down", "Jump a sixth of the range"],
    ["Home / End", "First or last point"],
    ["Esc", "Stop reading; on the brush, show everything; on the legend, clear the pin"],
    ["Enter / Space", "On a legend key: pin or unpin that series"],
    ["Shift + ← →", "Brush: move five points"],
  ],
  props: [
    ["data", "LineChartDatum[]", "key, label, axisLabel, values (null is a gap)"],
    ["series", "LineChartSeries[]", "key, label, dashed"],
    ["label", "string", "Names the chart"],
    ["format", "Intl.NumberFormatOptions", "For the rolling values and the table"],
    ["brush", "boolean", "Adds the overview strip; defaultRange and minSpan set the window"],
    ["active / onActiveChange", "number | null", "Controlled reading, for a headline elsewhere"],
  ],
  motion: [
    ["Rule", "follows the pointer on a critically damped spring (k640 c52, ~200 ms); keyboard moves are instant"],
    ["Margin label", "glides from the line ends to the rule on its own spring (k340 c37), then rides it exactly; glides back when you leave"],
    ["Values", "change at once while reading; they roll back to the latest as the label glides home · 560 ms (NumberFlow); no roll from the keyboard"],
    ["Rule and dots", "there in 90–100 ms, and let go over 440 ms as the label glides home"],
    ["Series focus", "the picked line strengthens (2 → 2.6 px) and the others drop to 40% ink · 280 ms, back over 440 ms · cubic-bezier(.2,.8,.12,1); Clear fades in 340 ms, out 220 ms"],
    ["Draw-in", "clip reveal left to right · 1100 ms · cubic-bezier(.5,0,.12,1), once"],
    ["Value axis", "rescales to the window on a spring (k260 c34, no bounce); gridlines fade 400 ms in, 220 ms out"],
    ["Brush", "1:1 while dragging, a fifth past the ends; release carries its velocity into a spring (k300 c30)"],
  ],
  rules: [
    "Use it for one or two measures over time; past two, use small multiples.",
    "Pass null for missing data; never fill it with zero.",
    "Give each point a full label (with year if it spans one) for the margin and screen readers.",
  ],
  usage: {
    imports: `import { LineChart } from "@/components/moonlit/line-chart";`,
    code: `<LineChart
  label="Weekly revenue, this year and last"
  series={[
    { key: "now", label: "2026" },
    { key: "then", label: "2025", dashed: true },
  ]}
  data={[
    { key: "2026-11-30", label: "Week of 30 Nov 2026", axisLabel: "30 Nov", values: { now: 18200, then: 15800 } },
    { key: "2026-12-07", label: "Week of 7 Dec 2026", axisLabel: "7 Dec", values: { now: null, then: 16100 } },
    { key: "2026-12-14", label: "Week of 14 Dec 2026", axisLabel: "14 Dec", values: { now: 21040, then: 16420 } },
  ]}
  format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
/>`,
  },
};
