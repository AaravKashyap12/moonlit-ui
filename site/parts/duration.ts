import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "duration",
  name: "Duration field",
  kind: "Component",
  purpose: "Takes how long something will take, beside how long it took before.",
  behaviour:
    "The last few times stand as dots along the same line. Those that would have been done in the time you typed are filled, and the rest are out beyond it. One press makes it long enough for three times in four.",
  file: "registry/moonlit/duration-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "hope", label: "Hopeful" },
    { id: "wise", label: "Long enough" },
    { id: "new", label: "Nothing to go by" },
  ],
  checklist: [
    "“2 of the last 9 were done in that time”, as you type",
    "Reads 45, 45 min, 1h30, 1:30, 1.5 h, “an hour and a half” and “half an hour”",
    "Pull the line, and the dots fill as it passes them",
    "Make it 1 h 15 min: long enough for three times in four, to the next five minutes",
    "Give it a start, and it says when it would be done",
    "Lasts from minutes to days, and the line’s marks follow",
    "A text field and a slider underneath, each with its name",
    "Reduced motion: the line is simply there",
  ],
  keys: [
    ["↑ ↓", "Five minutes, in the field"],
    ["← →", "Five minutes, on the line"],
    ["Escape", "Leave it as it was"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "number", "In minutes"],
    ["past", "number[]", "How long it took the last few times, in minutes"],
    ["startAt", "string", "“09:30”. Then it says when it would be done"],
    ["label", "string", "Required. What it is: “Proofreading”"],
    ["readDuration, sayDuration", "functions", "The same reading and writing, for your server"],
  ],
  motion: [
    ["The line", "goes to a new time in 360 ms, and is under the hand when pulled"],
    ["The dots", "fill in 200 ms as it passes"],
  ],
  rules: [
    "Give it times of the same kind of work, by the same person if you can. Six to a dozen is plenty.",
    "Count from start to finish, with the interruptions in. They will happen again.",
    "Never use it to judge somebody. It is there to help them say a time they can keep.",
  ],
  usage: {
    imports: `import { DurationField } from "@/components/moonlit/duration-field";`,
    code: `<DurationField
  label="Proofreading"
  defaultValue={45}
  past={[40, 55, 70, 65, 90, 45, 75, 60, 110]}
  startAt="09:30"
  onValueChange={setMinutes}
/>`,
  },
};
