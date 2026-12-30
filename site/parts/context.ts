import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "context",
  name: "Context meter",
  kind: "Component",
  purpose: "Shows what a model still has in mind, and what it's about to forget.",
  behaviour:
    "The strip is as long as the model's memory, with everything in it to scale. What you're writing lands at the end and pushes: whatever would fall off the front turns amber before it's lost. Keep a piece and it moves to the front, where nothing can push it.",
  file: "registry/moonlit/context-meter.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "writing", label: "About to push" },
    { id: "closed", label: "Closed" },
    { id: "gone", label: "Things forgotten" },
    { id: "over", label: "Too much kept" },
    { id: "empty", label: "Nothing yet" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Everything is to scale: a piece is as long as the room it takes",
    "What would be lost is shown before the message is sent, and announced",
    "A kept piece slides to the front; the rest goes under it",
    "Says so when what's kept leaves no room",
    "fitContext is the same rule with no React in it, to choose what you really send",
    "Point at a piece in the strip or the list and the other one answers",
  ],
  keys: [["Enter / Space", "Open or close the list. On a pin: keep it or let it go"], ["Tab", "Each pin"]],
  props: [
    ["pieces", "{ id, label, tokens, icon?, kept?, fixed? }[]", "Oldest first. fixed is for instructions that are always there"],
    ["limit", "number", "How much the model can hold, in tokens"],
    ["coming", "number", "The size of what's being written now"],
    ["onKeep", "(id, kept) => void", "Given, pieces can be kept"],
    ["open · defaultOpen · onOpenChange", "boolean", ""],
    ["fitContext", "(pieces, limit, coming?) => { gone, leaving, used, over }", "From context-fit"],
    ["words", "Partial<Words>", "Every word in it, sizes included"],
  ],
  motion: [
    ["Pushing", "the line moves back by exactly what's needed · 520 ms · ease-quiet"],
    ["Keeping", "the piece goes to the front · 520 ms; its pin stands up · 390 ms · ease-thud"],
    ["Reduced motion", "things change place at once"],
  ],
  rules: ["Send what fitContext says is left, so that the meter is telling the truth.", "Give pieces names a person would know: “Halden contract”, not “msg_18”."],
  usage: {
    imports: `import { ContextMeter } from "@/components/moonlit/context-meter";`,
    code: `<ContextMeter
  limit={128_000}
  coming={countTokens(draft)}
  pieces={[
    { id: "system", label: "Instructions", tokens: 2_100, fixed: true },
    { id: "contract", label: "Halden contract", tokens: 48_000, kept: true },
    { id: "first", label: "Your first questions", tokens: 31_000 },
  ]}
  onKeep={keep}
/>`,
  },
};
