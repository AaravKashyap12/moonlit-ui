import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "nights",
  name: "Nights",
  kind: "Section",
  wide: true,
  purpose: "Every night of a season, and what going to bed earlier would have done to them.",
  behaviour:
    "Each night hangs from the hour it began to the hour it ended. Across them is the time you mean to be in bed by. Pull it up, and every night that began later gets its missing hour back where it was, while the number of short ones falls. Point at a night to hear about it, or draw across some to take them together.",
  file: "registry/moonlit/nights.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "eleven", label: "In bed by eleven" },
  ],
  checklist: [
    "The number is a count of nights, not a score",
    "Shows how much later the weekends run, which is what makes Monday hard",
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
    ["In bed by eleven", "goes through the nights from the first to the last · 1.3 s · cubic-bezier(.2,.8,.12,1)"],
    ["Under a hand", "the nights and the number keep up"],
    ["Reduced motion", "they are simply as they would be"],
  ],
  rules: [
    "About ninety nights is the most that can be told apart on a phone.",
    "Don't praise or scold. It is their sleep, and they can count.",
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
