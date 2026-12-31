import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "event-calendar",
  name: "Event calendar",
  kind: "Component",
  purpose: "A month of events, that knows who has to be there.",
  behaviour:
    "Pick an event up and every day says whether it would suit everybody in it, or who it wouldn’t. One that has somebody missing where it stands is marked before you ask, with the nearest day that would do.",
  file: "registry/moonlit/event-calendar.tsx",
  deps: ["lucide-react", "motion"],
  states: [
    { id: "month", label: "A month" },
    { id: "settled", label: "All settled" },
    { id: "empty", label: "Nothing on" },
  ],
  checklist: [
    "Drag it, or press it and then press a day: the days answer either way",
    "Rest on a day and it says why not: Priya is away, Tom has Van booked",
    "You can still put it anywhere, and undo it",
    "Weeks grow to hold what is in them, so nothing hides behind three more",
    "Two events clash only at the same time, or if one of them takes the whole day",
    "Dates are plain days, with no time zone to go wrong",
    "On a phone the events are a list under the month: press one, then a day",
    "By keyboard: Enter picks it up, arrows go through the days, Home goes to the nearest that suits",
    "Reduced motion: events are simply on their new day",
  ],
  keys: [
    ["Enter / Space", "Pick an event up; on a day, put it there"],
    ["↑ ↓ ← →", "While holding one: a week or a day either way, into other months too"],
    ["Home", "While holding one: the nearest day that suits everybody"],
    ["Esc", "Leave it where it was"],
  ],
  props: [
    ["events / defaultEvents / onEventsChange", "CalendarEvent[]", "id, title, start, end, time, who, fixed"],
    ["people", "CalendarPerson[]", "id, name"],
    ["away", "CalendarAway[]", "who, from, to, why"],
    ["month / defaultMonth / onMonthChange", "string", "As 2027-01"],
    ["today", "string", "Marks the day, and offers nothing before it"],
    ["label", "string", "Names the calendar"],
    ["weekStartsOn", "0 to 6 = 1", "0 is Sunday"],
    ["closed", "number[]", "Days of the week that are never offered, such as [0, 6]"],
  ],
  motion: [
    ["The days’ answers", "come up in 340 ms, all together"],
    ["An event let go", "comes down from the hand, at the size it had there, into its day · spring k200 c27, about 450 ms; the rest of the week makes room"],
    ["An event moved by keys", "goes from its old day to the new one on the same spring, so it is seen where it went"],
    ["Turning the month", "no motion: this happens all day"],
  ],
  rules: [
    "Say who has to be there, not who might like to come.",
    "Give a reason somebody is away only if they would be happy to have it read out.",
  ],
  usage: {
    imports: `import { EventCalendar } from "@/components/moonlit/event-calendar";`,
    code: `<EventCalendar
  label="The studio's month"
  people={[
    { id: "amira", name: "Amira Osei" },
    { id: "priya", name: "Priya Nair" },
  ]}
  away={[{ who: "priya", from: "2027-01-11", to: "2027-01-13" }]}
  defaultEvents={[
    { id: "review", title: "Print review", start: "2027-01-12", time: "14:00", who: ["amira", "priya"] },
    { id: "photos", title: "Photographs", start: "2027-01-19", end: "2027-01-20", who: ["priya"] },
  ]}
/>`,
  },
};
