import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "date",
  name: "Date picker",
  kind: "Component",
  purpose: "Picks one date or a start and end, typed or from a calendar.",
  behaviour:
    "Paging turns a leaf: the old month lifts away as the next settles in from its side, on a grid that never changes size. In a range one fine rule runs through the chosen days, with Start and End slips at its ends.",
  file: "registry/moonlit/date-picker.tsx",
  deps: ["@base-ui/react", "date-fns", "lucide-react", "motion", "react-day-picker"],
  states: [
    { id: "single", label: "Single date" },
    { id: "range", label: "Range" },
    { id: "calendar", label: "Calendar" },
  ],
  checklist: [
    "Type a date in the locale's format, or open the calendar",
    "Unreadable text is kept and flagged, with a day that works; typing obeys the same limits as the calendar",
    "Always six weeks tall: paging never moves anything around it",
    "Range: the first day is the start, the second the end, a third starts again",
    "While the end is open the rule previews to the day under the pointer or focus",
    "Locale-aware formats, week start, month names and labels (date-fns locales)",
    "Full calendar keyboard model from react-day-picker; month changes are announced",
    "Keyboard paging swaps instantly; reduced motion is a 120 ms fade",
  ],
  keys: [
    ["← → ↑ ↓", "Move by day or week"],
    ["Page Up / Page Down", "Previous or next month"],
    ["Shift + Page Up / Down", "Previous or next year"],
    ["Home / End", "Start or end of the week"],
    ["Enter / Space", "Choose the day"],
    ["Esc", "Close and return to the field"],
    ["Enter (in the field)", "Read the typed date"],
  ],
  props: [
    ["DatePicker", "value, defaultValue, onValueChange(Date | undefined)", "Single date with typed entry"],
    ["DateRangePicker", "value, defaultValue, onValueChange(DateRange | undefined)", "Two typed ends and a range calendar"],
    ["locale", "date-fns Locale", "Formats, parsing, week start; default en-US"],
    ["disabledDays · startMonth · endMonth", "react-day-picker matchers and dates", "Limit what can be chosen and paged to"],
    ["hint", "ReactNode", "A line under the field; a typing mistake takes its place"],
    ["labels", "{ start, end }", "Words on the range slips and fields"],
    ["Calendar", "every DayPicker prop, size: 'sm' | 'md'", "The calendar on its own"],
  ],
  motion: [
    ["Leaf, incoming", "x ±8 px → 0, spring (bounce 0, visual 400 ms); opacity and blur 2 px → 0 over 400 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Leaf, outgoing", "lifts y −4 px, x ∓3 px, scale .985, blur 2 px, opacity 0 · 220 ms; both run at once (popLayout), so spamming never queues"],
    ["Keyboard paging", "instant swap, no motion"],
    ["Chosen-day mark", "one shared slip glides between days, spring (bounce 0, visual 360 ms); instant from the keyboard"],
    ["End slip", "scale .96 → 1, opacity, spring 400 ms; leaves in 220 ms"],
    ["Range rule", "drawn once on commit, cell by cell, 40 ms a day and at most 440 ms, linear; the calendar closes 160 ms after it is drawn; preview is instant at 40%; a replaced rule fades in 220 ms"],
    ["Popover", "from the field (--transform-origin): scale .97 → 1, y −4 px, opacity · 340 ms · cubic-bezier(.2,.8,.12,1); closes in 220 ms to scale .985"],
    ["Day press", "scale .96 on pointerdown · 100 ms; releases over 260 ms; tint in 280 ms, out 440 ms"],
    ["Reduced motion", "opacity only, 120 ms or less; no travel, scale, blur or draw"],
  ],
  rules: [
    "Keep the typed field: some people find typing a date faster than paging to it.",
    "Pass a date-fns locale rather than formatting dates yourself.",
    "Use disabledDays for days that can't be booked, and say why near the field.",
    "A range picker closes itself once the end is chosen; don't add an OK button.",
  ],
  usage: {
    imports: `import { DatePicker, DateRangePicker } from "@/components/moonlit/date-picker";`,
    code: `<DatePicker aria-label="Publish on" defaultValue={new Date(2026, 11, 18)} disabledDays={{ before: new Date() }} />
<DateRangePicker aria-label="Studio booking" disabledDays={{ before: new Date() }} />`,
  },
};
