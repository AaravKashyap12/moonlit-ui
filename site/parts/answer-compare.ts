import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "answer-compare",
  name: "Answer compare",
  kind: "Component",
  purpose: "Sets two models’ answers side by side, only where they differ.",
  behaviour:
    "What both say is said once and steps back. Where they part, the two stand opposite each other with the differing words marked, and you take one or the other, so the best of both becomes one answer. Which model wrote which isn’t told until you’ve chosen.",
  file: "registry/moonlit/answer-compare.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "blind", label: "Names kept back" },
    { id: "named", label: "Names shown" },
    { id: "agree", label: "They agree" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Sentences are matched by what they’re about, in order, with nothing to mark up",
    "The same sentence with a different figure always counts as a difference",
    "A point only one of them makes stands opposite “Doesn’t mention it”",
    "Names stay back until the last choice, for screen readers too",
    "Each difference is a set of radios: arrow keys go from one side to the other",
    "Under 420 px the two stand one above the other",
  ],
  keys: [["Tab", "Next difference"], ["Arrow keys", "The other side"], ["Space", "Take this one"]],
  props: [
    ["answers", "[{ id, name, text }, { id, name, text }]", "Plain sentences read best"],
    ["blind", "boolean = true", "Keep names back until every choice is made"],
    ["onUse", "(text, ids) => void", "The answer put together, and whose each choice was"],
    ["alignAnswers", "(a, b) => points", "The matching itself, from align-answers"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Choosing", "the tick lands · 390 ms · ease-thud; the other side steps back · 400 ms"],
    ["The names", "come up once it’s all chosen · 520 ms, 90 ms apart"],
    ["Reduced motion", "none"],
  ],
  rules: ["Put them in a random order each time, or people learn which side is which.", "Keep the choices: they say more about which model to use than a score does."],
  usage: {
    imports: `import { AnswerCompare } from "@/components/moonlit/answer-compare";`,
    code: `<AnswerCompare
  answers={[
    { id: "quick", name: "Quick", text: quick },
    { id: "careful", name: "Careful", text: careful },
  ]}
  onUse={(text, ids) => save(text, ids)}
/>`,
  },
};
