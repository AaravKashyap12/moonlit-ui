import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "gantt",
  name: "Gantt chart",
  kind: "Component",
  purpose: "A plan in bars, that shows what being late would really cost.",
  behaviour:
    "Push a bar later and it uses up its own spare time first. Then it meets the next one and shoves it, and the one after that, until the finish line moves and says by how much.",
  file: "registry/moonlit/gantt.tsx",
  deps: ["lucide-react", "motion"],
  states: [
    { id: "plan", label: "A plan" },
    { id: "late", label: "Running late" },
    { id: "small", label: "One week" },
  ],
  checklist: [
    "Time to spare is drawn behind each bar, so you can see what a delay would use up",
    "Strong bars have nothing to spare: if one slips, the end slips. A pale bar turns strong when its room is gone",
    "Pull it back before letting go and everything it pushed comes back",
    "The agreed plan stays faintly behind, and one press returns to it",
    "A task can’t start before what it waits for has ended",
    "A line in plain words says what moved, and by how many days",
    "Every bar can be moved and stretched by keyboard, and says its dates and what it has to spare",
    "Narrow, the names go over the bars",
    "Reduced motion: bars go straight to their days",
  ],
  keys: [
    ["↑ ↓", "The task above or below"],
    ["← →", "A day sooner or later"],
    ["Shift + ← →", "A day shorter or longer"],
    ["Esc", "While dragging: put it back"],
  ],
  props: [
    ["tasks / defaultTasks / onTasksChange", "GanttTask[]", "id, label, start, days, after, done"],
    ["plan", "GanttTask[]", "What was agreed; the first tasks given, if left out"],
    ["label", "string", "Names the chart"],
    ["today", "string", "Marks today, as 2027-01-07"],
    ["hint", "ReactNode | false", "The line under it before anything has moved"],
  ],
  motion: [
    ["Pushing", "1:1 with the hand, and so is everything it shoves"],
    ["Let go", "each bar settles on a whole day · spring (k260 c30)"],
    ["Colour", "pale to strong in 360 ms as the last of the room goes"],
    ["Laid down", "from the left, 620 ms each, 45 ms apart, once"],
  ],
  rules: [
    "A dozen tasks at most. A plan nobody can see at once is a list.",
    "Days are calendar days, so count the weekends in.",
    "Say what a task waits for only when it really does. Every needless link makes the end look closer than it is.",
  ],
  usage: {
    imports: `import { Gantt } from "@/components/moonlit/gantt";`,
    code: `<Gantt
  label="Plan for the new shop"
  today="2027-01-07"
  defaultTasks={[
    { id: "draw", label: "Draw the screens", start: "2027-01-04", days: 5, done: 0.6 },
    { id: "words", label: "Write the words", start: "2027-01-04", days: 3 },
    { id: "build", label: "Build it", start: "2027-01-09", days: 8, after: ["draw", "words"] },
    { id: "open", label: "Open the doors", start: "2027-01-19", days: 1, after: ["build"] },
  ]}
  onTasksChange={save}
/>`,
  },
};
