import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "code-stream",
  name: "Code stream",
  kind: "Component",
  purpose: "Shows a file as an agent writes it, and only the parts that are different.",
  behaviour:
    "Give it the file as it was, and the pen skims over what hasn't changed, counting the lines, then slows where something has: the old line is struck through and the new one written under it. A strip down the side is the whole file, with a mark for every change.",
  file: "registry/moonlit/code-stream.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "writing", label: "Rewriting a file" },
    { id: "done", label: "Finished" },
    { id: "new", label: "A new file" },
    { id: "stopped", label: "Stopped" },
    { id: "same", label: "Nothing changed" },
    { id: "long", label: "Long lines" },
  ],
  checklist: [
    "Lines are compared as they arrive, and what it has said about one never changes",
    "The words that differ are marked inside a line that's only partly new",
    "Lines that are the same fold behind their count; press to see them",
    "It follows the pen until you scroll away to read",
    "Falling behind, it writes faster rather than later",
    "Coloured by our own small reader, shared with Answer",
    "New and removed lines are marked as such for assistive tech, and the total is announced once",
    "Reduced motion: lines are simply there",
  ],
  keys: [
    ["Tab", "Next and previous change, copy, the code, each fold"],
    ["Arrow keys", "Scroll the code when it has focus"],
  ],
  props: [
    ["code", "string", "The new file so far"],
    ["before", "string", "The file as it was. Leave it out for a new one"],
    ["state", "writing · done · stopped", "Default done"],
    ["lang · name", "string", "What it's written in, and what it's called"],
    ["around", "number = 2", "Lines kept in sight either side of a change"],
    ["maxHeight", "number = 380", "Before it scrolls"],
    ["onStop, onCarryOn", "() => void", "Stop while it is writing, and write the rest once it has been stopped"],
    ["compareLines", "(before, after, over) => lines", "The same comparison, from code-lines"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["The pen", "about 200 lines a second where nothing has changed; 110 letters a second where something has"],
    ["A line that goes", "struck through left to right · 400 ms · ease-pen"],
    ["Going to a change", "smooth scroll, and the change dims for a moment · 700 ms"],
    ["Reduced motion", "none"],
  ],
  rules: ["Give it the file as it was, in “before”, whenever there was one. Nobody should have to watch code being typed that hasn’t changed.", "Pass the whole file as code, not a patch."],
  usage: {
    imports: `import { CodeStream } from "@/components/moonlit/code-stream";`,
    code: `<CodeStream name="late-fees.ts" lang="ts" before={file} code={written} state={state} onStop={stop} />`,
  },
};
