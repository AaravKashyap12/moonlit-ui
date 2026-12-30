import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "json-viewer",
  name: "JSON viewer",
  kind: "Component",
  purpose: "Opens up a piece of JSON, and finds the entries that aren’t like the rest.",
  behaviour:
    "A long list of like things is shown as one of them, each field with what it holds across them all. Whatever is different is named under the field where it differs: missing in 3, text in 2, a misspelt word that turns up once. Open that, and there they are.",
  file: "registry/moonlit/json-viewer.tsx",
  deps: ["lucide-react", "motion"],
  states: [
    { id: "orders", label: "A long list, folded" },
    { id: "settings", label: "Nothing to fold" },
    { id: "empty", label: "Next to nothing" },
  ],
  checklist: [
    "Numbers show their range and how they are spread; words, how many of each; the rest, one for example",
    "Finds what is missing, what is of another kind, and words used once among a few used often",
    "Looks inside groups within groups",
    "Every one can still be opened, one by one, fifty at a time",
    "The path of the line you are on is under it, to copy, and so is its value",
    "Find looks through all of it, open or not, and opens the way there",
    "A real tree to a screen reader; long values wrap and are never cut",
    "The odd ones are said in words as well as marked in amber",
  ],
  keys: [
    ["↑ ↓", "From line to line"],
    ["→ ←", "Open, or go in; shut, or go out"],
    ["Home / End, or type a name", "To the first, the last, or the next that begins so"],
    ["⌘ or Ctrl, and C", "Copy the value; with Shift, the path"],
    ["Enter, in the box", "To the next that is found; with Shift, the one before"],
  ],
  props: [
    ["value", "unknown", "Anything JSON.parse gives you"],
    ["label, root", "string", "Names it; and what the whole is called at the start of a path"],
    ["depth", "number", "How many levels are open to begin with. 2"],
    ["maxHeight", "number | string", "460 before it scrolls"],
    ["hideFind", "boolean", "Leave out the box"],
  ],
  motion: [
    ["The arrow", "turns in 280 ms"],
    ["The lines", "are there at once: opened a hundred times a day, nothing should slide"],
  ],
  rules: [
    "It folds lists of four or more, when at least four in five of them are groups.",
    "Different means one in ten or fewer. A field half of them have is not odd, and is written as in 43 of 240.",
    "It reads; it does not edit.",
  ],
  usage: {
    imports: `import { JsonViewer } from "@/components/moonlit/json-viewer";`,
    code: `<JsonViewer
  label="What came back"
  root="response"
  value={{
    ok: true,
    orders: [
      { id: 1, state: "Sent", total: 24.5 },
      { id: 2, state: "Sent", total: 11 },
      { id: 3, state: "Sent", total: "8.20" },
      { id: 4, state: "Packed", total: 41.75 },
    ],
  }}
/>`,
  },
};
