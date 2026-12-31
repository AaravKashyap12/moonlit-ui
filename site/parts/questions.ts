import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "questions",
  name: "Questions",
  kind: "Section",
  wide: true,
  purpose: "Frequent questions, each answered in one word as big as there is room for.",
  behaviour:
    "Run down the list and the answer changes with you: Yes, £8, Never, Not yet. The word is as large as will fit, its letters coming up as the last ones go, and the why of it is one short paragraph underneath. Every answer can also be read in the list itself, in small, without touching anything.",
  file: "registry/moonlit/questions.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "list", label: "Questions" },
    { id: "long", label: "Longer answers" },
  ],
  checklist: [
    "One list of tabs and their panels: arrow keys move, and the answer is read out",
    "A pointer passing over a question on its way somewhere else doesn't ask it",
    "Every answer is on the page, so a search engine and the browser's own search find it",
    "On a phone the answer stays at the top while the list goes by",
    "An answer fits itself to its room: one word as large as it will go, a longer one on two or three lines",
  ],
  keys: [
    ["↑ ↓", "The question before, the next one"],
    ["Home · End", "The first, the last"],
  ],
  props: [
    ["questions", "{ ask, word, why, link? }[]", "word is the answer in a word or two; why is the rest of it"],
    ["title", "ReactNode", "The heading"],
    ["other", "{ text, label, href } | null", "The last line, for a question that isn't there"],
    ["defaultOpen", "number = 0", "The question answered at first"],
    ["--moon-questions-ground", "CSS colour = var(--background)", "What the page behind it is. On a phone the answer stays in sight, and the questions go by under it"],
  ],
  motion: [
    ["Letters in", "from below · 620 ms · cubic-bezier(.2,.8,.12,1) · 26 ms apart"],
    ["Letters out", "upwards · 300 ms · 14 ms apart"],
    ["Reduced motion", "one word fades into the next"],
  ],
  rules: [
    "Say no when it is no. A list of yeses isn't believed.",
    "The shorter the better, and up to about thirty letters works. If it needs “It depends”, split the question in two.",
    "Five to nine questions, the ones people really send you.",
  ],
  usage: {
    imports: `import { Questions } from "@/components/moonlit/questions";`,
    code: `<Questions
  questions={[
    { ask: "Can I leave whenever I like?", word: "Yes", why: "Press one button and it stops at the end of the month." },
    { ask: "What does it cost?", word: "£8", why: "A month, for each person." },
    { ask: "Is there an app for my phone?", word: "Not yet", why: "It is on the list for spring." },
  ]}
/>`,
  },
};
