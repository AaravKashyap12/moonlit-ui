import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "bar-chart",
  name: "Bar chart",
  kind: "Component",
  purpose: "Compares amounts, and lets you move the line they are measured from.",
  behaviour:
    "Press a bar, or pull the baseline up, and every bar is measured from there: what stands above it inks up, what falls short shows the gap, and the difference is written on each.",
  file: "registry/moonlit/bar-chart.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "one", label: "One measure" },
    { id: "raised", label: "Measured from a week" },
    { id: "two", label: "Against last year" },
    { id: "below", label: "Below zero" },
  ],
  checklist: [
    "Bars start at zero, always; only the line they are measured from moves",
    "The line catches on zero and on the top of each bar, so level with is easy to hit",
    "A missing value leaves a space, never a zero; a bar still filling up is hatched",
    "Takes the same data as Line chart, so one can be swapped for the other",
    "Read it with a pointer, a finger or the arrow keys; the value is written over the plot, not in a floating box",
    "The line is a slider of its own: arrows nudge it, Page Up and Page Down go bar to bar",
    "When the data changes, bars with the same key slide to their new place and height",
    "A visually hidden table carries every value, and the count above the line is announced",
    "Reduced motion: bars and line go straight to where they belong",
  ],
  keys: [
    ["← →", "Previous or next bar"],
    ["Page Up / Down", "Jump a sixth of the chart"],
    ["Home / End", "First or last bar"],
    ["Enter / Space", "Measure from this bar, or stop"],
    ["↑ ↓", "On the line: nudge it; Page Up and Page Down go to the next bar’s top"],
    ["Esc", "Put the line back on zero, then stop reading"],
  ],
  props: [
    ["data", "BarChartDatum[]", "key, label, axisLabel, values (null leaves a space), partial"],
    ["series", "BarChartSeries[]", "key, label, quiet"],
    ["label", "string", "Names the chart"],
    ["baseline / defaultBaseline / onBaselineChange", "number", "What every bar is measured from"],
    ["format, formatTick", "Intl options, (value) => string", "The reading and table; the axis and differences"],
    ["hint", "ReactNode | false", "The line that says what a press does; false hides the row"],
    ["active / onActiveChange", "number | null", "Controlled reading, for a headline elsewhere"],
  ],
  motion: [
    ["Growing in", "from the floor, 720 ms each, 22 ms apart, once, when first seen"],
    ["The line", "1:1 under the hand; to a bar and home on a spring (k210 c27, about 450 ms)"],
    ["Ink", "280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1)"],
    ["New data", "bars slide and resize together · 640 ms, and can be interrupted"],
    ["The reading", "rides with the pointer; glides home when you leave (k340 c37)"],
  ],
  rules: [
    "One or two measures. For parts of a whole, stack them instead.",
    "Give bars a short axisLabel and a full label; the full one is read aloud.",
    "Mark the week that isn’t over with partial, or it looks like a fall.",
  ],
  usage: {
    imports: `import { BarChart } from "@/components/moonlit/bar-chart";`,
    code: `<BarChart
  label="Weekly takings"
  series={[{ key: "now", label: "Takings" }]}
  data={[
    { key: "2026-12-14", label: "Week of 14 Dec", axisLabel: "14 Dec", values: { now: 17820 } },
    { key: "2026-12-21", label: "Week of 21 Dec", axisLabel: "21 Dec", values: { now: 20480 } },
    { key: "2026-12-28", label: "Week of 28 Dec", axisLabel: "28 Dec", values: { now: 9120 }, partial: true },
  ]}
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
/>`,
  },
};
