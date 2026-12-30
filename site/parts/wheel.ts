import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "wheel",
  name: "Wheel picker",
  kind: "Component",
  purpose: "Drums to flick, which open flat to show every value at once.",
  behaviour:
    "Flick a drum and it coasts to a stop on a value. Press the middle, or Show all, and the drum unrolls: the same numbers slide off it into a page, each one press away. Then it rolls up with your choice in the middle.",
  file: "registry/moonlit/wheel-picker.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "alarm", label: "An alarm" },
    { id: "birthday", label: "A birthday" },
    { id: "one", label: "One drum" },
  ],
  checklist: [
    "Any of sixty minutes in two presses: one to open, one to choose",
    "Or press, slide and lift: the value under your finger is on the tray until you let go",
    "A flick keeps the speed of the hand and slows down evenly onto a value",
    "Years open as a printed table: 1990 91 92, a decade to a row",
    "A value can be out of reach: choose June and 31 turns back to 30",
    "Type it: 4, 5 turns to 45",
    "Scrolling the page past it doesn’t turn it",
    "The panel keeps its size, unless there are more than seventy values",
    "Each drum is a list box, and says its value",
    "Reduced motion: the page is simply there",
  ],
  keys: [
    ["↑ ↓", "The next value. A row, when flat"],
    ["← →", "Along the row, when flat"],
    ["Page Up · Page Down", "Ten at a time"],
    ["Enter · Space", "Open flat, and roll up"],
    ["Escape", "Roll up, and leave it as it was"],
    ["0 to 9 · A to Z", "Go to what you type"],
  ],
  props: [
    ["columns", "{ id, label, options, unit, loop, across }[]", "Required. An option is a string, or { value, label, disabled }"],
    ["value, defaultValue", "{ [id]: string }", "One value for each drum"],
    ["onValueChange", "(value) => void", "As it turns"],
    ["onValueCommit", "(value) => void", "When it has come to rest"],
    ["open, defaultOpen, onOpenChange", "string | null", "The column that is open flat"],
    ["note", "ReactNode", "On the tray: what the choice comes to"],
    ["label", "string = “Choose”", "Read out for the whole"],
  ],
  motion: [
    ["A flick", "slows by the same share each moment, with a time constant of 325 ms"],
    ["Unrolling", "each number travels from its place on the drum to its place on the page, the middle ones first, in about half a second"],
    ["Turned back halfway", "it goes from where it is"],
  ],
  rules: [
    "For a time someone already knows, let them type it: use the time picker.",
    "Say what the choice comes to on the tray. “8 h 30 min of sleep” is what an alarm is for.",
    "Loop hours and minutes. Don’t loop years.",
  ],
  usage: {
    imports: `import { WheelPicker } from "@/components/moonlit/wheel-picker";`,
    code: `const two = (n: number) => String(n).padStart(2, "0");

<WheelPicker
  columns={[
    { id: "hour", label: "Hour", loop: true, options: Array.from({ length: 24 }, (_, i) => two(i)) },
    { id: "minute", label: "Minute", loop: true, options: Array.from({ length: 60 }, (_, i) => two(i)) },
  ]}
  defaultValue={{ hour: "07", minute: "30" }}
/>`,
  },
};
