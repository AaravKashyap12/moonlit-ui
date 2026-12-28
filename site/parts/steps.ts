import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "steps",
  name: "Steps",
  kind: "Component",
  purpose: "Shows where someone is in a short process.",
  behaviour:
    "One ink line fills to the current step on a spring, and each step it passes is inked in and gets a drawn tick. Going back drains it the same way.",
  file: "registry/moonlit/steps.tsx",
  deps: ["motion"],
  states: [
    { id: "job", label: "Print job" },
    { id: "vertical", label: "Vertical" },
  ],
  checklist: [
    "Current, completed and not-started states written out, not only drawn",
    "aria-current=\"step\" on the step in progress; a polite announcement on each move",
    "One line for the whole process, broken around each marker, filling to the current step",
    "Interrupt a move halfway and the line turns around from where it is",
    "Completed steps can be revisited when onStepSelect is given",
    "Long labels wrap; horizontal or vertical",
    "Reduced motion: the line jumps, states fade in 100 ms",
  ],
  keys: [
    ["Tab", "Reach a completed step (when they can be chosen)"],
    ["Enter / Space", "Return to that step"],
  ],
  props: [
    ["steps", "{ id, label, description? }[]", ""],
    ["current", "number", "Index in progress; steps.length means all complete"],
    ["orientation", "\"horizontal\" | \"vertical\"", "Default horizontal"],
    ["onStepSelect", "(index) => void", "Makes completed steps buttons"],
    ["label, completeLabel", "string", "Accessible name, and the final announcement"],
  ],
  motion: [
    ["Ink line", "spring, 640 ms visual duration, bounce .08, from its current length and speed"],
    ["Ink on a passed step", "scale .8 → 1 · 520 ms; opacity 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Tick", "the number fades in 220 ms while one stroke draws over it · 640 ms · cubic-bezier(.5,0,.12,1); it finishes last"],
    ["Current halo", "opens 200 ms after the line sets off · 520 ms; lets go in 220 ms"],
    ["State text", "crossfade in one cell: out 220 ms, in 400 ms, 2 px blur, no layout shift"],
    ["Press on a completed step", "marker scale .96 on pointerdown · 160 ms; release 260 ms"],
    ["Reduced motion", "line jumps; opacity only, 100 ms"],
  ],
  rules: [
    "Use Steps for three to six stages people move through in order; use Tabs when they can go anywhere.",
    "Keep Back and Next buttons beside the content; the indicator alone is not navigation.",
  ],
  usage: {
    imports: `import { Steps } from "@/components/moonlit/steps";`,
    code: `<Steps
  label="Print job"
  current={1}
  steps={[
    { id: "art", label: "Upload artwork" },
    { id: "stock", label: "Choose paper stock" },
    { id: "proof", label: "Approve the proof" },
    { id: "press", label: "Go to press" },
  ]}
/>`,
  },
};
