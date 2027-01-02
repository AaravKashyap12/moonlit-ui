import type { Part } from "./types";

export const part: Part = {
  id: "opening",
  name: "Opening hours",
  purpose: "Sets when a place is open, on a shop front with a window for each day, and says who could never come.",
  behaviour:
    "The day runs down the glass from morning to night. What’s open is lit, and the rest has its shutters down. Pull a shutter, or draw across several windows, and the hours are painted on the board over them. Three people stand on the pavement, and their faces are on the windows at the hour when each is free: behind the glass if they’d find it open, and on the shutter if they wouldn’t. If somebody can never come, it says what would let them.",
  file: "registry/moonlit/opening-hours.tsx",
  deps: [],
  states: [
    { id: "week", label: "A shop" },
    { id: "never", label: "Weekdays only" },
    { id: "lunch", label: "Shut at lunch" },
  ],
  checklist: [
    "Draw over Monday to Friday in one go, and all five open",
    "Pull a shutter, move what’s between two of them, or push one into the other to shut that day",
    "Each shutter has its time on its edge",
    "Two times in a day, for a place that shuts at lunch",
    "The sign is as it would be painted: “Mon to Fri, 9 to 5.30”",
    "“At work nine to six can never come”, and “Thursday until 20:00 would let them in”",
    "Three people to begin with. Give your own, with the hours they are free",
    "Press a day to shut it, and again for the hours it had",
    "Every shutter is a slider with its day: “Monday opens, 09:00”",
    "Reduced motion: the shutters are simply where they should be",
  ],
  keys: [
    ["↑ ↓", "A quarter of an hour. An hour with Shift. Down is later, and so is →"],
    ["Delete", "Take that time away"],
    ["Enter · Space", "On a day: shut it, or open it"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "[string, string][][]", "For each day from Monday: [[“09:00”, “17:30”]]. Empty is closed"],
    ["visitors", "{ name, free }[]", "People, and when they are free, in the same form"],
    ["name", "string = “Open”", "On the board"],
    ["from, to", "number = 6, 24", "The hours that are drawn"],
    ["locale", "string = “en-GB”", "For the names of days"],
    ["signFor, couldCome", "functions", "The words on the board, and the sums, for your own page"],
    ["--board, --slat, --wall, --sky, --tall", "CSS values", "The shop’s colours, and how tall its windows are"],
  ],
  motion: [
    ["A shutter", "goes to new hours in 420 ms, and is under the hand when pulled"],
    ["A face", "goes to where it would be then, over the same time"],
  ],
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
