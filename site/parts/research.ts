import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "research",
  name: "Research plan",
  kind: "Component",
  purpose: "Agrees what an AI will look into, and for how long, before it starts.",
  behaviour:
    "The time is a strip, and each question has a length of it. Pull the join between two and one gets the minutes the other gives up, with how many sources that buys. The same strip fills as it works, and each question ends with how many sources agree, how many don’t, or that nothing certain was found.",
  file: "registry/moonlit/research-plan.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "plan", label: "Planning" },
    { id: "running", label: "Looking" },
    { id: "done", label: "Found" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Minutes go from one question to its neighbour; the total only changes when asked to",
    "No question can be left with none: take it out instead",
    "Every question can be reworded where it stands, and more can be added",
    "Says how many sources disagree, and says when there was nothing certain",
    "Each join is a slider that reads out both sides",
  ],
  keys: [
    ["Tab", "Less, more, each join, each question, start"],
    ["← →", "On a join: a minute from one side to the other"],
  ],
  props: [
    ["questions", "{ id, text, minutes, progress?, agree?, against?, finding? }[]", ""],
    ["onChange", "(questions) => void", "Given, the plan can be changed"],
    ["onStart", "() => void", ""],
    ["state", "plan · running · done", "Default plan"],
    ["perMinute", "number = 4", "About how many sources it reads in a minute"],
    ["actions", "ReactNode", "More for the foot: where it may look"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["A join", "goes a minute at a time under the hand · 120 ms; by keyboard 340 ms · ease-quiet"],
    ["Working", "each piece fills as its question is looked into"],
    ["Reduced motion", "findings are simply there"],
  ],
  rules: ["Keep to the minutes that were agreed, or ask for more.", "Count a source as against only when it says otherwise, not when it says nothing."],
  usage: {
    imports: `import { ResearchPlan } from "@/components/moonlit/research-plan";`,
    code: `<ResearchPlan
  questions={[
    { id: "price", text: "What has paper cost since 2024?", minutes: 5 },
    { id: "who", text: "Who supplies printers in Yorkshire?", minutes: 3 },
  ]}
  onChange={setQuestions}
  onStart={start}
/>`,
  },
};
