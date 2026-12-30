import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "run",
  name: "Run",
  kind: "Component",
  purpose: "Shows what an agent is doing, and everything it did, on one line.",
  behaviour:
    "Every step is a piece of one strip, as long as the time it took. Open the line and each piece drops straight into its own row. Closed, run a pointer or a finger along it and it says what was being done at that moment.",
  file: "registry/moonlit/run.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "working", label: "At work" },
    { id: "done", label: "Finished" },
    { id: "open", label: "Opened" },
    { id: "asking", label: "Needs a person" },
    { id: "retry", label: "Tries again" },
    { id: "failed", label: "Can't go on" },
    { id: "stopped", label: "Stopped halfway" },
    { id: "many", label: "Many steps" },
    { id: "long", label: "Long words" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "One line of one height for as long as it works; a step too quick to read never flickers past",
    "A finished run says what came of it, not how long it thought",
    "Time spent waiting for a person, or standing stopped, isn't counted as work",
    "Each try of a step that was tried again is shown; two steps at once lie side by side",
    "Failure says what broke, why, and what was kept, with Try again and Skip",
    "Stop finishes the step it's on, then offers to carry on from there",
    "An Approval put inside it becomes part of the same card",
    "The list is a real list; the strip is for the eye and is hidden from assistive tech",
    "Nothing runs once the work is over; reduced motion opens without travel",
  ],
  keys: [
    ["Tab", "Stop, then the steps' button, then each step with more to show"],
    ["Enter / Space", "Open or close the steps, or one step"],
  ],
  props: [
    ["steps", "{ id, doing, did?, note?, state, spans?, icon?, detail? }[]", "As they stand now. spans are the stretches of time each took, in ms since 1970"],
    ["step.spans", "{ from, to?, kind? }[]", "No “to” while it's going. kind: work · failed · pause · asking"],
    ["step.error · reason · retryAt", "string · ReactNode · number", "What went wrong, why, and when it will try again by itself"],
    ["state", "working · stopping · stopped · failed · done", "How the whole of it stands"],
    ["summary", "ReactNode", "What came of it, for when it's done"],
    ["children", "ReactNode", "What it needs from the person, shown while a step is asking"],
    ["onStop · onCarryOn", "() => void", ""],
    ["onRetry · onSkip", "(step) => void", ""],
    ["open · defaultOpen · onOpenChange", "boolean", ""],
    ["words", "Partial<Words>", "Every word in it, to change or translate"],
  ],
  motion: [
    ["The strip", "grows with the clock; when it runs out of room it takes a longer measure and everything draws together, slowly"],
    ["Opening", "each piece drops into its row · 620 ms, 16 ms apart · ease-glide"],
    ["Closing", "the pieces go up exactly as fast as the card folds · 520 ms · ease-quiet"],
    ["The words", "400 ms · ease-quiet, and each is held at least 640 ms"],
    ["Reduced motion", "nothing travels"],
  ],
  rules: [
    "Write summary as a result: “3 invoices are late”, not “Completed 4 steps”.",
    "Give each step two wordings: “Reading 12 invoices” and “Read 12 invoices”.",
    "Keep the timestamps with the message, so an old run can still be opened.",
  ],
  usage: {
    imports: `import { Run } from "@/components/moonlit/run";`,
    code: `<Run
  steps={steps}
  state={state}
  summary="3 invoices are late, £8,185 in all"
  onStop={stop}
  onRetry={(step) => resume(step.id)}
/>`,
  },
};
