import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "roadmap",
  name: "Roadmap",
  kind: "Section",
  wide: true,
  purpose: "What is coming, what came, and what you said about it at the time.",
  behaviour:
    "Each thing has a trail from where it was first promised to where it is now. One hand goes through all of them: pull it back to any day, and the plan is as it was then, with things that slipped still where you said they'd be. The number is how many came when you first said.",
  file: "registry/moonlit/roadmap.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "today", label: "Today" },
    { id: "kept", label: "Nothing slipped" },
  ],
  checklist: [
    "Keeps every date you gave, and not only the last",
    "Something you decided against stays, struck out, with the reason",
    "Can't be pulled past today",
    "A few days late is as good as on time",
    "The whole plan is read out for the day the hand is on",
  ],
  keys: [
    ["← →", "A day"],
    ["Page up · Page down", "A month"],
    ["Home · End", "The first day, today"],
  ],
  props: [
    ["items", "RoadmapItem[]", "what, every promise with when it was said, done, dropped, and why"],
    ["grace", "number = 7", "Days late that nobody would mind"],
    ["now, locale", "Date, string", ""],
  ],
  motion: [
    ["Back to the start", "through the whole year · 1.9 s, and a hand can take over at any point"],
    ["Things", "go to where they were promised · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "they are there"],
  ],
  rules: [
    "Add a promise when you change a date. Never change the old one.",
    "Give a day, even if you say “spring” out loud. It is what you'll be held to.",
  ],
  usage: {
    imports: `import { Roadmap } from "@/components/moonlit/roadmap";`,
    code: `<Roadmap
  now={new Date()}
  items={[
    { id: "1", what: "Search in every note", promises: [{ said: new Date("2026-01-08"), for: new Date("2026-02-16") }], done: new Date("2026-02-18") },
    { id: "2", what: "Sums in tables", why: "We began again twice", promises: [
      { said: new Date("2026-01-08"), for: new Date("2026-05-11") },
      { said: new Date("2026-04-28"), for: new Date("2026-08-03") },
    ] },
  ]}
/>`,
  },
};
