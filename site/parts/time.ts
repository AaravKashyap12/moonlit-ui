import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "time",
  name: "Time picker",
  kind: "Component",
  purpose: "Picks a time against your own day: what is before it, what is after it, and whether it is light.",
  behaviour:
    "The day is a tape you pull under a line, with daylight, dark and your appointments on it. Or type into the figures any way you would say it, 930, half nine, quarter to three, after lunch, and the tape runs there as you type.",
  file: "registry/moonlit/time-picker.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "day", label: "Among your day" },
    { id: "alarm", label: "An alarm" },
    { id: "field", label: "In a form" },
  ],
  checklist: [
    "Reads 930, 9.30pm, half nine, quarter to three, noon, in 20 minutes, an hour later, after lunch",
    "Words are read in English only. In other languages people can still type figures, such as 14:30 or 1430, and pull the tape",
    "A bare 3 is the afternoon and a bare 9 the morning; the words beside the figures always say which",
    "Says how the time stands: free until when, straight after what, or during what",
    "Typing can give any minute; the tape rests on steps",
    "Enter keeps what is typed, Escape puts it back, and leaving the field keeps it if it makes sense",
    "Pull, throw, catch, press a place, or scroll sideways; up and down still scrolls the page",
    "Past the first or last time allowed it gives a little and comes back",
    "A slider to a screen reader, read as “09:30, free until 10:30, Design review”",
    "Only the tape’s place changes as it moves, and nothing runs while it is still",
    "Reduced motion: the tape is simply at the new time",
  ],
  keys: [
    ["← →", "One step earlier or later"],
    ["Shift + ← →", "An hour"],
    ["Page Up · Page Down", "An hour"],
    ["Home · End", "The first or last time allowed"],
    ["Enter, in the figures", "Keep what is typed"],
    ["Escape, in the figures", "Put it back"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "“HH:mm”", "Always on a 24-hour clock, however it is shown"],
    ["events", "{ from, to, label }[]", "What is already in the day. Also understood in words: after lunch"],
    ["step", "number = 5", "Minutes between resting places"],
    ["min, max", "“HH:mm”", "The first and last time allowed. The rest is hatched"],
    ["hour12", "boolean", "Shows 9:30 pm instead of 21:30"],
    ["sun", "[“HH:mm”, “HH:mm”]", "Sunrise and sunset"],
    ["now", "“HH:mm” · null", "The person’s own clock unless you give one; null leaves it out"],
    ["TimeField", "component", "The same behind a button. Also takes name, id and disabled"],
    ["sayTime", "(text, { from, now, events }) => number | null", "The words alone, in minutes after midnight"],
  ],
  motion: [
    ["Pulling", "none: the tape is where the hand is"],
    ["Let go", "carries on at the speed it had and settles on a step · critically damped, about 600 ms"],
    ["Typing, or a press on a place", "runs there, quick to leave and slow to arrive · 600 to 900 ms by distance"],
    ["Sun to moon", "400 ms as the line crosses sunset"],
    ["Past an end", "gives up to 40 minutes, less and less"],
  ],
  rules: [
    "Pass the person’s events if you have them. That is what makes a time easy to choose.",
    "To find a time that suits people in different places, use Hours.",
    "For a few fixed slots, offer the slots: a Radio group is quicker.",
  ],
  usage: {
    imports: `import { TimeField, TimePicker } from "@/components/moonlit/time-picker";`,
    code: `<TimePicker
  value={time}
  onValueChange={setTime}
  events={[{ from: "09:00", to: "09:15", label: "Standup" }]}
/>

<TimeField name="collect" min="09:00" max="18:00" />`,
  },
};
