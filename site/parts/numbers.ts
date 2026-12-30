import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "numbers",
  name: "Numbers",
  kind: "Section",
  wide: true,
  purpose: "A band of figures that can be pulled back to the day they began.",
  behaviour:
    "Four numbers, each with the line it took to get there, from nothing to its most, all on one length of time. One hand goes through the four of them: pull it back through the years and they go back together, past the days when something happened, and one of them is a number nobody would be proud of. One press goes to the first day, and one comes back.",
  file: "registry/moonlit/numbers.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "today", label: "Today" },
    { id: "two", label: "Two figures" },
  ],
  checklist: [
    "Today's numbers are there at once, and nothing counts up from nothing at you",
    "Says how each one is counted",
    "Has a place for a bad one, in amber",
    "The day, and every figure on it, is read out as it changes",
    "Between two days it was counted, it goes straight from one to the other",
  ],
  keys: [
    ["← →", "A day"],
    ["Page up · Page down", "Three months"],
    ["Home · End", "The first day, today"],
  ],
  props: [
    ["figures", "NumbersFigure[]", "id, label, was: what it was and from when, counted, bad, format"],
    ["events", "{ at, text }[]", "What happened, and when"],
    ["title, now, locale", "", ""],
  ],
  motion: [
    ["To the first day", "back through all of it · 1.7 s, and a hand can take over at any point"],
    ["Under a hand", "the numbers keep up"],
    ["Reduced motion", "it is there at once"],
  ],
  rules: [
    "Four is plenty. Make one of them something you would rather not say.",
    "Use what was counted at the time. If you don't have it, begin the line where you do.",
  ],
  usage: {
    imports: `import { Numbers } from "@/components/moonlit/numbers";`,
    code: `<Numbers
  title="In numbers, including the bad one"
  figures={[
    { id: "teams", label: "teams use it", counted: "They opened it last week, and paid", was: [{ at: new Date("2023-03-06"), value: 1 }, { at: new Date("2026-12-31"), value: 4128 }] },
    { id: "down", label: "hours it was down", bad: true, was: [{ at: new Date("2023-03-06"), value: 0 }, { at: new Date("2026-12-31"), value: 28 }] },
  ]}
  events={[{ at: new Date("2024-06-14"), text: "The night it all fell over." }]}
/>`,
  },
};
