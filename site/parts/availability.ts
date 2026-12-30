import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "availability",
  name: "When to meet",
  kind: "Section",
  wide: true,
  purpose: "An hour for people in different places, and whose turn it is to be put out by it.",
  behaviour:
    "Everybody's day lies on yours, and one hour goes through all of them, with each person's own time beside it. Under each is a dot for every time you met, amber where it fell outside their day. The number is how many the hour would put out, and it says how often the worst off have done it already. One press finds the fairest hour, and not the usual one.",
  file: "registry/moonlit/availability.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "usual", label: "The usual hour" },
    { id: "near", label: "One that suits everybody" },
  ],
  checklist: [
    "Remembers who has stayed up before, and counts it",
    "The whole hour has to fit in somebody's day, and not only its beginning",
    "Follows the clocks as they change, by the day it's for",
    "Doesn't wake anybody unless there's nothing else",
    "Asks everybody, and books nothing",
  ],
  keys: [
    ["← →", "Half an hour"],
    ["Page up · Page down", "Three hours"],
  ],
  props: [
    ["people", "AvailabilityPerson[]", "id, name, place, zone, and their own day. You are the first"],
    ["past", "Date[]", "Every time you met before"],
    ["usual", "number", "The hour it's usually held, by your clock"],
    ["day", "Date", "The day it is for"],
    ["onChoose", "(hour) => void", "Put it to everybody"],
    ["locale", "string", ""],
  ],
  motion: [
    ["Whose turn is it", "the hour slides there by quarters · 900 ms · quartic out"],
    ["Reduced motion", "it is there"],
  ],
  rules: [
    "Ask people for the hours they'd like, and not the ones they are paid for.",
    "Show it to everybody. The count is what makes it change.",
  ],
  usage: {
    imports: `import { Availability } from "@/components/moonlit/availability";`,
    code: `<Availability
  day={new Date("2027-01-14T12:00Z")}
  usual={14}
  people={[
    { id: "1", name: "Ines", place: "London", zone: "Europe/London", from: 9, to: 18 },
    { id: "2", name: "Noor", place: "Singapore", zone: "Asia/Singapore", from: 9, to: 18 },
  ]}
  past={[new Date("2026-12-03T14:00Z"), new Date("2026-12-10T14:00Z")]}
  onChoose={(hour) => ask(hour)}
/>`,
  },
};
