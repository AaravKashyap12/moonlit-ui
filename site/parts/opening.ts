import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "opening",
  name: "Opening hours",
  kind: "Component",
  purpose: "Sets when a place is open, and says who could never come.",
  behaviour:
    "Draw across the days and the sign for the door writes itself. Beside it stand three people, and how many of those hours each of them could use. If somebody can never come, it says what would let them.",
  file: "registry/moonlit/opening-hours.tsx",
  deps: [],
  states: [
    { id: "week", label: "A shop" },
    { id: "never", label: "Weekdays only" },
    { id: "lunch", label: "Shut at lunch" },
  ],
  checklist: [
    "Draw over Monday to Friday in one go, and all five open",
    "Pull an end, move the middle, or push one end into the other to be rid of it",
    "Two times in a day, for a place that shuts at lunch",
    "The sign is as it would be painted: “Mon to Fri, 9 to 5.30”",
    "“At work nine to six can never come”, and “Thursday until 20:00 would let them in”",
    "Three people to begin with. Give your own, with the hours they are free",
    "Press a day to shut it, and again for the hours it had",
    "Every end is a slider with its day: “Monday opens, 09:00”",
    "Reduced motion: nothing slides",
  ],
  keys: [
    ["← →", "A quarter of an hour. An hour with Shift"],
    ["Delete", "Take that time away"],
    ["Enter · Space", "On a day: shut it, or open it"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "[string, string][][]", "For each day from Monday: [[“09:00”, “17:30”]]. Empty is closed"],
    ["visitors", "{ name, free }[]", "People, and when they are free, in the same form"],
    ["name", "string = “Open”", "On the sign"],
    ["from, to", "number = 6, 24", "The hours that are drawn"],
    ["locale", "string = “en-GB”", "For the names of days"],
    ["signFor, couldCome", "functions", "The sign and the sums, for your own page"],
  ],
  motion: [["A bar", "goes to new hours in 320 ms, and is under the hand when pulled"]],
  rules: [
    "Give it people who really live near you. Night shifts, market days, school hours.",
    "Holidays are another matter: keep them apart, by date.",
    "Put the same words on the door, the site and the map.",
  ],
  usage: {
    imports: `import { OpeningHours } from "@/components/moonlit/opening-hours";`,
    code: `<OpeningHours
  name="The Paper Shop"
  defaultValue={[
    [["09:00", "17:30"]], [["09:00", "17:30"]], [["09:00", "17:30"]],
    [["09:00", "17:30"]], [["09:00", "17:30"]], [["10:00", "16:00"]], [],
  ]}
  onValueChange={save}
/>`,
  },
};
