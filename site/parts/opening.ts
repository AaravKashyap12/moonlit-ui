import type { Part } from "./types";

export const part: Part = {
  id: "opening",
  name: "Opening hours",
  purpose: "Sets when a place is open, with a window and its shutters for each day, and says who could never come.",
  behaviour:
    "The day runs down the glass from morning to night. What’s shut has its shutter down, with a slat for every half an hour, so the light between two of them is when it’s open. Pull a shutter, or draw across several windows, and the hours are written over them as they’d be on the door. Three people who might come have a number each, and their numbers are on the windows at the hour when each is free: filled in if they’d find it open, and only a ring if they wouldn’t. If somebody can never come, it says what would let them.",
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
    "The hours are written as they’d be on the door: “Mon to Fri, 9 to 5.30”",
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
    ["name", "string = “Open”", "Over the windows"],
    ["from, to", "number = 6, 24", "The hours that are drawn"],
    ["locale", "string = “en-GB”", "For the names of days"],
    ["signFor, couldCome", "functions", "The words over the windows, and the sums, for your own page"],
    ["--slat", "CSS length = 6px", "How tall a slat is, and so the windows: there are two to an hour. --tall sets them outright"],
  ],
  motion: [
    ["A shutter", "goes to new hours in 420 ms, and is under the hand when pulled"],
    ["A number", "is where that person would be then"],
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
