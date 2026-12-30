import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "task-queue",
  name: "Task queue",
  kind: "Component",
  purpose: "Shows work that has been handed to an agent, by when each piece will be ready.",
  behaviour:
    "There are no positions, only times, and a line across the list at the moment you'll be back. What's above it will be waiting for you. Carry a task over the line and every time changes while it's still in your hand, so you see what gives before it does.",
  file: "registry/moonlit/task-queue.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "afternoon", label: "An afternoon's work" },
    { id: "asking", label: "One needs you" },
    { id: "plain", label: "No time set" },
    { id: "empty", label: "Nothing to do" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "While one is carried, each of the others says how much sooner or later it'll be",
    "What's being worked on stays first and can't be jumped",
    "One that's waiting for your answer has no time, and isn't counted as ready",
    "The line finds its own place when the time you're back changes",
    "readyAt is the same sum with no React in it",
    "Moves by keyboard, and says the new time",
    "On a phone only the grip carries a row, so the page still scrolls",
  ],
  keys: [
    ["Tab", "Each grip, each stop, then the time you're back"],
    ["↑ ↓", "On a grip: move it up or down"],
  ],
  props: [
    ["tasks", "{ id, label, minutes, state?, progress?, icon? }[]", "In the order they'll be done. state: waiting · working · asking · done"],
    ["now", "number", "Milliseconds since 1970"],
    ["back · onBackChange", "number · (at) => void", "When the person is back. Leave out for no line"],
    ["onReorder", "(tasks) => void", ""],
    ["onStop", "(id) => void", ""],
    ["timeZone", "string", "The zone times are shown in. Default: the reader's own"],
    ["readyAt", "(tasks, now) => Map<id, time>", "From queue-times"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Carrying", "follows the hand; the others step aside · 400 ms · ease-quiet"],
    ["The line", "goes to its new place · 400 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Keep minutes honest: revise them as the work goes on, and the times follow.", "Tell the person when something slips below the line while they're away."],
  usage: {
    imports: `import { TaskQueue } from "@/components/moonlit/task-queue";`,
    code: `<TaskQueue
  now={Date.now()}
  back={back}
  onBackChange={setBack}
  tasks={[
    { id: "ledger", label: "Check the ledger", minutes: 20, state: "working", progress: 0.4 },
    { id: "letters", label: "Write three reminders", minutes: 15 },
  ]}
  onReorder={setTasks}
/>`,
  },
};
