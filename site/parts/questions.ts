import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "questions",
  name: "Questions",
  kind: "Section",
  wide: true,
  purpose: "Frequent questions, each answered by a poster with one big word on it.",
  behaviour:
    "Run down the list and the answer changes with you: Yes, £8, Never, Not yet. Each is a poster in its own colour, pasted over the last one, with a thing on it that says the same: a door that opens, eight coins, a diary that locks. The why of it is one short paragraph at the foot. Every answer can also be read in the list itself, on a small label, without touching anything.",
  file: "registry/moonlit/questions.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "list", label: "Questions" },
    { id: "long", label: "Longer answers" },
  ],
  checklist: [
    "One list of tabs and their panels: arrow keys move, and the answer is read out",
    "A pointer passing over a question on its way somewhere else doesn’t ask it",
    "Every answer is on the page, so a search engine and the browser’s own search find it",
    "On a phone the answer stays at the top while the list goes by",
    "An answer fits itself to its room: one word as large as it will go, a longer one on two or three lines",
    "Ten things are drawn for it, and it takes a picture of your own. Without one the word has the poster to itself",
  ],
  keys: [
    ["↑ ↓", "The question before, the next one"],
    ["Home · End", "The first, the last"],
  ],
  props: [
    ["questions", "{ ask, word, why, link?, picture?, tone? }[]", "word is the answer in a word or two; why is the rest of it"],
    ["picture", "\"door\" | \"coins\" | \"diary\" | \"kettle\" | \"glass\" | \"sprout\" | \"suitcase\" | \"chairs\" | \"calendar\" | \"pencil\" | ReactElement", "What stands beside the word"],
    ["tone", "\"yellow\" | \"mint\" | \"red\" | \"sky\" | \"pink\" | \"green\" | \"cream\"", "The colour of its poster. They go round if it’s left out"],
    ["QuestionPoster", "{ word, picture, tone }", "One poster, without the list"],
    ["title", "ReactNode", "The heading"],
    ["other", "{ text, label, href } | null", "The last line, for a question that isn’t there"],
    ["defaultOpen", "number = 0", "The question answered at first"],
    ["--moon-questions-ground", "CSS colour = var(--background)", "What the page behind it is. On a phone the answer stays in sight, and the questions go by under it"],
  ],
  motion: [
    ["A poster", "is pasted over the last one from the foot up · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The word", "its letters come up · 560 ms, 24 ms apart"],
    ["The thing", "does what the answer says, once: the door opens, the coins drop, the lock shuts · up to 1.1 s"],
    ["Reduced motion", "one poster fades in over the other, and nothing on it moves"],
  ],
  rules: [
    "Say no when it is no. A list of yeses isn’t believed.",
    "The shorter the better, and up to about thirty letters works. If it needs “It depends”, split the question in two.",
    "Five to nine questions, the ones people really send you.",
  ],
  usage: {
    imports: `import { Questions } from "@/components/moonlit/questions";`,
    code: `<Questions
  questions={[
    { ask: "Can I leave whenever I like?", word: "Yes", picture: "door", why: "Press one button and it stops at the end of the month." },
    { ask: "What does it cost?", word: "£8", picture: "coins", why: "A month, for each person." },
    { ask: "Is there an app for my phone?", word: "Not yet", picture: "sprout", why: "It is on the list for spring." },
  ]}
/>`,
  },
};
