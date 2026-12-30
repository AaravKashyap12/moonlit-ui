import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "undo-bar",
  name: "Undo bar",
  kind: "Component",
  purpose: "Says what was just done, and takes it back.",
  behaviour:
    "Hold Before and the page is as it was, so you can see exactly what Undo would bring back. Let go and nothing has happened. The time waits while you look, while you point at the bar and while you are in another window.",
  file: "registry/moonlit/undo-bar.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "done", label: "Three put away" },
    { id: "page", label: "Before" },
  ],
  checklist: [
    "You can see what would come back before you take it back",
    "The time stops while the bar is held, pointed at, or has the focus, and while the window is away",
    "The last three seconds are counted, in place of the cross",
    "⌘Z does it as well, but never while you are typing",
    "The words keep their room, so no button moves while it is held",
    "Holding with Space or Enter works as with a finger",
    "What was done is read aloud, once",
    "Reduced motion: the bar is there or not there",
  ],
  keys: [
    ["⌘ Z · Ctrl Z", "Take it back"],
    ["Space · Enter, held", "On Before: see it as it was"],
    ["Tab", "Before, Undo, Close; the time waits"],
  ],
  props: [
    ["label", "string | null", "What was done: “Three letters put away”. Without it there is no bar"],
    ["onUndo, onDone", "() => void", "Take it back; or the time is up and it can be done for good"],
    ["onPeek", "(peeking) => void", "Show the page as it was while this is true"],
    ["seconds", "number = 8", "How long it can be taken back for; 0 is until it is closed"],
    ["hotkey", "boolean = true", "⌘Z or Ctrl Z"],
    ["useUndo(first)", "{ shown, peeking, act, undo, bar }", "Keeps the thing as it is and as it was; give `bar` to the part"],
  ],
  motion: [
    ["Bar", "rises 16 px over 520 ms"],
    ["Before", "at once, as the button is held"],
    ["Time", "a line that gets shorter, and stops when you look"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Use it instead of “Are you sure?” wherever a thing can be taken back.",
    "Do it for good only in `onDone`, or keep enough to put it back.",
    "Say what and how many: “Three letters put away”, not “Done”.",
    "What can’t be taken back needs a Confirm dialog.",
  ],
  usage: {
    imports: `import { UndoBar, useUndo } from "@/components/moonlit/undo-bar";`,
    code: `const letters = useUndo(first);

<List of={letters.shown} />
<button onClick={() => letters.act("Three letters put away", rest)}>
  Put away
</button>
<UndoBar {...letters.bar} />`,
  },
};
