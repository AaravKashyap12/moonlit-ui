import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "booking",
  name: "Booking page",
  kind: "Section",
  wide: true,
  purpose: "Somewhere to choose a time, which shows what it will take out of your day.",
  behaviour:
    "Each free time is drawn from your own door and back to it: the way there, how late they usually run by that hour, the visit, and the way home. Say how long it takes you to get there and when you have to be back, and the times that won’t do step aside. If nothing is left, it finds the next day that has something.",
  file: "registry/moonlit/booking.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "date-fns", "lucide-react", "motion", "react-day-picker"],
  states: [
    { id: "open", label: "Any time" },
    { id: "tight", label: "An hour away, back by two" },
    { id: "taken", label: "Somebody was quicker" },
  ],
  checklist: [
    "Tells people how late you run, which is the one thing they can’t look up",
    "What goes in their calendar is the whole outing, and not only your half hour",
    "Times that don’t fit stay readable, and can still be chosen",
    "Never a dead end: it knows which day to try next",
    "If the time was taken meanwhile, what they typed is kept",
  ],
  keys: [
    ["↑ ↓", "Between times"],
    ["← →", "Move an end of your day by a quarter of an hour"],
    ["Arrows", "Between days"],
  ],
  props: [
    ["times", "(day) => { time, late }[]", "What is free, and how late you usually are by then"],
    ["minutes", "number = 30", "How long it takes, once it begins"],
    ["title, place, lateNote", "string", ""],
    ["defaultDate, defaultTime, now", "Date, string, Date", ""],
    ["defaultFree", "[from, to]", "When they are free, such as [\"09:00\", \"13:00\"]"],
    ["defaultTravel", "number = 25", "Minutes to get there"],
    ["hours", "[from, to] = [8, 18]", "The hours that are drawn"],
    ["onBook", "({ date, time, name, email }) => Promise", "Throw an Error if somebody was quicker"],
    ["locale", "string", ""],
  ],
  motion: [
    ["The way there and back", "stretches as you say how far it is · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Times that don’t fit", "fade as the end of your day passes them · 400 ms"],
    ["Reduced motion", "nothing slides"],
  ],
  rules: [
    "Work the lateness out from what happened, by the hour, and keep it up to date.",
    "If you don’t know, leave it out. A guess here is worse than nothing.",
  ],
  usage: {
    imports: `import { Booking } from "@/components/moonlit/booking";`,
    code: `<Booking
  title="An eye test"
  place="The Eye Room, 4 Sample Street"
  minutes={30}
  defaultDate={new Date()}
  now={new Date()}
  times={(day) => (day.getDay() % 6 ? [{ time: "09:00" }, { time: "11:00", late: 15 }, { time: "14:00", late: 2 }] : [])}
  onBook={(booking) => fetch("/api/book", { method: "POST", body: JSON.stringify(booking) })}
/>`,
  },
};
