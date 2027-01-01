import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "hours",
  name: "Hours",
  kind: "Component",
  purpose: "Finds a time for a call between people in different time zones, and says what it asks of each of them.",
  behaviour:
    "Everyone is a strip cut from one marbled sheet, with their working hours cut out of it. Where every opening meets, light comes through. Slide the ribbon along the day and each clock follows; it goes under the paper of anyone who isn’t at work.",
  file: "registry/moonlit/hours.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "common", label: "Hours in common" },
    { id: "clocks", label: "Clocks change" },
    { id: "none", label: "No hour in common" },
  ],
  checklist: [
    "Opens at the best time of the day: well inside the longest hours everyone shares",
    "When nobody’s hours meet it says so, and offers the time that asks least, counting sleep as worse than overtime",
    "Each person’s time in their own clock, with “next day” or “day before” in words",
    "Works on real instants: half-hour zones, night shifts, 23 and 25-hour days, and hours the clocks skip or repeat",
    "When one city has changed its clocks and another hasn’t, its strip lies an hour out of register and a note says until when",
    "If the shared hours cross midnight, the day is laid out from noon to noon so they aren’t cut in two",
    "A slider to assistive tech, read as “14:30 to 15:15, Thursday 17 December”; the people are a list, and the answer is announced when it changes",
    "Drag, throw, catch or tap with a mouse, pen or finger; up and down still scrolls the page",
    "Escape, or a cancelled gesture, puts the meeting back where it was",
    "The marbling is computed once for its size and kept as a picture. Nothing runs while it’s idle or off screen",
    "Reduced motion: the ribbon and papers are simply where they belong",
  ],
  keys: [
    ["← →", "Earlier or later by one step (15 minutes)"],
    ["Shift + ← →", "By an hour"],
    ["Page Up / Page Down", "Previous or next day that anyone works"],
    ["Home / End", "Start or end of the day"],
    ["Escape", "While dragging: back to where it was"],
  ],
  props: [
    ["people", "HoursPerson[]", "Required. { name, zone, place?, from?, to?, days?, id? }. Nine to six, Monday to Friday, unless you say otherwise"],
    ["duration", "number = 60", "Minutes. The ribbon is as wide as the meeting is long"],
    ["step", "number = 15", "Where it can start, in minutes"],
    ["zone", "string", "The zone the day is laid out in. The first person’s by default"],
    ["date", "string", "The day to open on, “2026-12-17”. Give it, or a value, when rendering on a server"],
    ["value · defaultValue", "Date", "When the meeting starts"],
    ["onValueChange", "(meeting) => void", "Every change as it moves: { start, end, everyone, away }"],
    ["onValueCommit", "(meeting) => void", "Once, when it’s let go or a key is pressed"],
    ["label", "string", "What it’s for, read out with the time: “Press check”"],
    ["locale", "string = “en-GB”", "For times and dates; the sentences are English"],
    ["action", "ReactNode", "Beside the answer: your Send button"],
    ["HoursPaper", "component", "The drawing alone, small: people, value, duration, zone, shuffle"],
    ["commonHours", "(people, from, to) => { start, end }[]", "The shared hours between two instants, without the drawing"],
  ],
  motion: [
    ["Ribbon", "exactly under the hand; the tail trails up to 28 px and is the last thing to stop · spring 120/8.5"],
    ["Let go", "settles on the nearest step · critically damped, about 500 ms"],
    ["Throw", "carries on for 130 ms at the speed it was let go with, over 0.4 px/ms · can be caught"],
    ["Papers", "drawn up to 3 px and 0.2° out of square as the ribbon passes, then settle in about 400 ms"],
    ["Past an end", "gives up to 16 px, then no more"],
    ["Arrival", "the ink comes up over 640 ms while the papers slide into register · about 900 ms, the lowest last"],
    ["Clocks change", "the strip slides over by its hour · about 900 ms"],
    ["Answer", "the new line fades in over 400 ms"],
    ["Reduced motion", "positions change at once; the answer fades in about 100 ms"],
  ],
  rules: [
    "Store and send start and end, which are real instants. Never rebuild them from the times on screen.",
    "Zones are IANA names (“Europe/Lisbon”), not offsets or abbreviations. Offsets are what change.",
    "The browser’s own time-zone data decides. When a country has just changed its rules an old browser can be an hour out, so confirm important times on your server.",
    "Two to six people read best. Past that, group by city.",
    "Set each person’s real hours and days when you know them; the answer is only as kind as what you tell it.",
    "Say how long the meeting is near the title. The ribbon shows it, but doesn’t print it.",
    "Load Newsreader, with its italic, as --font-newsreader for the answer. Without it, a serif such as Georgia stands in.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { Hours } from "@/components/moonlit/hours";`,
    code: `<Hours
  label="Press check"
  date="2026-12-17"
  duration={45}
  people={[
    { name: "Ines Marlow", zone: "Europe/London" },
    { name: "Ada Okafor", zone: "Africa/Lagos" },
    { name: "Theo Lark", zone: "America/New_York" },
    { name: "Priya Nair", zone: "Asia/Kolkata", place: "Mumbai", from: "12:30", to: "21:30" },
  ]}
  onValueCommit={({ start, end }) => save({ start, end })}
  action={<Button>Send invitation</Button>}
/>`,
  },
};
