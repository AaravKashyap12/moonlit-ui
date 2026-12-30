import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "meetings",
  name: "What meetings take",
  kind: "Section",
  wide: true,
  purpose: "A year of the meetings that repeat, by who was in the room, and what fewer of them would give back.",
  behaviour:
    "Every week is a bar as tall as the people who came, in front of a pale one for everybody asked, so a meeting that has quietly emptied can be seen to. Hold it every other week, for half as long or not at all, and the bars thin out while the number of hours falls. One press halves the ones that have emptied.",
  file: "registry/moonlit/meetings.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "half", label: "Fewer of the emptied ones" },
  ],
  checklist: [
    "Counts people's hours, and not money, which nobody believes",
    "Leaves out the weeks it wasn't held",
    "Says in words how many still come",
    "Each meeting has its own choice, by key as well",
    "Point at a week for who came and what it took",
  ],
  keys: [
    ["Tab", "From one meeting to the next"],
    ["↑ ↓", "How it should be held"],
  ],
  props: [
    ["meetings", "Meeting[]", "id, name, asked, minutes, and how many came each week, null where it wasn't held"],
    ["from", "Date", "The Monday of the first week"],
    ["onChange", "(choices) => void", "as, half, short or none, by meeting"],
    ["week", "number = 37.5", "The hours in a working week"],
    ["locale", "string", ""],
  ],
  motion: [
    ["The bars", "leave one after another through the year · 1.1 s · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "they are gone at once"],
  ],
  rules: [
    "Show it to whoever holds the meeting, before anybody else.",
    "Count who came, not who said yes.",
  ],
  usage: {
    imports: `import { Meetings } from "@/components/moonlit/meetings";`,
    code: `<Meetings
  from={new Date("2026-01-05")}
  meetings={[
    { id: "all", name: "Monday, all of us", asked: 14, minutes: 60, came: [14, 13, 13, null, 11, 9, 7, 6, 5] },
    { id: "plan", name: "What to do next", asked: 8, minutes: 60, came: [8, 7, 8, 7, 7, 8, 7, 7, 7] },
  ]}
  onChange={(choices) => suggest(choices)}
/>`,
  },
};
