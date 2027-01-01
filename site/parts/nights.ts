import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "nights",
  name: "Nights",
  kind: "Section",
  wide: true,
  purpose: "Every night of a season, and what going to bed earlier would have done to them.",
  behaviour:
    "It is all one sky, from the evening at the top to the morning at the foot, and each night is a slice of it. Lamplight hangs down to when you slept: bright if it cost you the night, and low if it didn’t. Daylight comes up to when you woke. The dark between them is your sleep. Across it all is the time you mean to be in bed by. Pull it up and the lamps go out as it passes, while the number of short nights falls. Point at a night to hear about it, or draw across some to take them together.",
  file: "registry/moonlit/nights.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "eleven", label: "In bed by eleven" },
  ],
  checklist: [
    "The number is a count of nights, not a score",
    "Shows how much later the weekends run, which is what makes Monday hard",
    "The sun comes up when it did on that date, and there is a moon for each week, as it was",
    "Where a lamp would have gone out sooner, a trace of it stays, so you can see what you got back",
    "The bedtime is one slider, taken hold of anywhere along its line, or by its label with a finger",
    "Before it is moved it lies where it changes nothing",
    "Midnight is not the end of a day here: one in the morning belongs to the evening before",
  ],
  keys: [
    ["↑ ↓", "Bedtime, by a quarter of an hour"],
    ["← →", "On the nights: from one to the next"],
  ],
  props: [
    ["nights", "{ evening, asleep, awake }[]", "The evening it began, and two times such as “00:50”"],
    ["need", "number = 7", "How many hours are enough"],
    ["early", "number = 23", "What the button chooses"],
    ["season", "string", "What to call it: “this autumn”"],
    ["onBedtimeChange", "(hour | null) => void", ""],
    ["locale", "string", ""],
  ],
  motion: [
    ["In bed by eleven", "the line goes up like a blind, and each lamp goes out as it passes · 1.4 s, slowing all the way"],
    ["Under a hand", "the lamps and the number keep up · 130 ms"],
    ["Reduced motion", "they are simply as they would be"],
  ],
  rules: [
    "About ninety nights is the most that can be told apart on a phone.",
    "It looks the same in light and in dark, because it is a picture of the night.",
    "Don’t praise or scold. It is their sleep, and they can count.",
  ],
  usage: {
    imports: `import { Nights } from "@/components/moonlit/nights";`,
    code: `<Nights
  season="this month"
  nights={[
    { evening: "2026-10-13", asleep: "23:40", awake: "06:45" },
    { evening: "2026-10-14", asleep: "00:50", awake: "06:40" },
    { evening: "2026-10-15", asleep: "22:55", awake: "06:50" },
  ]}
/>`,
  },
};
