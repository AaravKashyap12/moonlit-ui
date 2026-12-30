import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dashboard",
  name: "Dashboard",
  kind: "Section",
  wide: true,
  purpose: "Figures, a chart, what sold, where from and what happened, all for one day.",
  behaviour:
    "Point at a day on the chart and the whole page goes back to it: the date at the top, every figure, the table, the bars and the notes. Press to stay there, or leave and it is today again. Marks under the chart show the days when something happened.",
  file: "registry/moonlit/dashboard.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "month", label: "A month" },
    { id: "empty", label: "First day" },
  ],
  checklist: [
    "A dip in the line explains itself: the same day's table, sources and notes are already on the page",
    "Press a figure and the chart is about it",
    "By touch, drag along the chart; the page stays where you let go",
    "Every figure is set against the same day the week before",
    "Copy the day in view as text, or save the range as CSV",
  ],
  keys: [
    ["← →", "On the chart: a day back or on, and the page with it"],
    ["Enter", "Stay on that day"],
    ["Esc", "Back to today"],
  ],
  props: [
    ["days", "DashboardDay[]", "Oldest first: date, figures, items, sources and any notes"],
    ["measures", "DashboardMeasure[]", "The figures along the top: key, label, number format, and invert when lower is better"],
    ["ranges", "number[] = [30, 90]", "How far back the chart can go"],
    ["itemsTitle, sourcesTitle", "string", "Headings for the table and the bars"],
    ["locale, currency", "string", "How dates and money are written"],
    ["onDayChange", "(day | null) => void", "The day the page was put on, and null for today"],
  ],
  motion: [
    ["Figures", "change at once under a moving hand, so they can be read on the way; a single step rolls · 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Table", "numbers and bars follow the hand; the rows take their new places once it has rested for 130 ms"],
    ["Bars", "translate · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "everything changes at once"],
  ],
  rules: [
    "Send seven days more than the longest range, so the first day has a week before it.",
    "Write notes in a few words a stranger would understand. They are the reason the chart is worth reading.",
  ],
  usage: {
    imports: `import { Dashboard } from "@/components/moonlit/dashboard";`,
    code: `<Dashboard
  name="Small Hours"
  days={days}
  measures={[
    { key: "takings", label: "Takings", format: { style: "currency", currency: "GBP" } },
    { key: "returns", label: "Returns", invert: true },
  ]}
/>`,
  },
};
