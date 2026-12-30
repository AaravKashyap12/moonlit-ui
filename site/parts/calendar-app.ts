import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "calendar-app",
  name: "Calendar",
  kind: "Section",
  wide: true,
  purpose: "A working week, Monday to Friday, drawn by the time you have left in it.",
  behaviour:
    "The meetings are plain and the longest clear stretch of each day is in colour. Lift a meeting and the stretch grows and shrinks as you carry it, with what it would cost or save at the top of the day. “Make room” does it for the week: whatever is yours to move is put against something that isn't, and all of it can be put back.",
  file: "registry/moonlit/calendar-app.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "date-fns", "lucide-react", "motion", "react-day-picker"],
  states: [
    { id: "week", label: "A week" },
    { id: "weekend", label: "With the weekend" },
    { id: "empty", label: "Nothing in it" },
  ],
  checklist: [
    "Things never land on top of each other: a meeting settles in the nearest place it fits",
    "Meetings that aren't yours are locked, and “Make room” leaves them alone",
    "Moved meetings say when they were, until you keep the new week or put it back",
    "Press an empty place to begin something new there",
    "On a phone, a day at a time, with what is left of each day along the top",
  ],
  keys: [
    ["↑ ↓", "On a meeting that is yours: a quarter of an hour, stepping over anything in the way"],
    ["← →", "The day before, the day after"],
    ["Enter", "Open it"],
  ],
  props: [
    ["events", "CalendarEvent[]", "id, title, date, start, end, who, and fixed for what isn't yours to move"],
    ["onChange", "(events) => void", "After anything is moved, added, changed or taken out"],
    ["defaultDate", "string", "Any day in the week to open on. Defaults to this week"],
    ["hours, work", "[from, until]", "The hours shown, and the hours that count"],
    ["weekend", "boolean = false", "Show Saturday and Sunday too. Their time isn't counted, and “Make room” leaves them be"],
    ["locale", "string", "How dates are written"],
  ],
  motion: [
    ["Meetings and stretches", "620 ms · cubic-bezier(.2,.8,.12,1), from wherever they are; 130 ms in the hand"],
    ["Reduced motion", "everything is in its place at once"],
  ],
  rules: [
    "It is a working week, not a month and not a family diary. For a month, use the date picker's calendar.",
    "Dates and times are plain text with no time zone, so nothing shifts by an hour on the way.",
    "Mark as fixed whatever has other people in it, unless they have agreed that it can move.",
  ],
  usage: {
    imports: `import { CalendarApp } from "@/components/moonlit/calendar-app";`,
    code: `<CalendarApp
  events={[
    { id: "1", title: "Interview", date: "2026-12-17", start: "11:00", end: "11:45", fixed: true },
    { id: "2", title: "Budget", date: "2026-12-17", start: "14:30", end: "15:15" },
  ]}
  defaultDate="2026-12-17"
  onChange={save}
/>`,
  },
};
