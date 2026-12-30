import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "data-answer",
  name: "Data answer",
  kind: "Component",
  purpose: "Answers a question about your figures, and lets you change what it took for granted.",
  behaviour:
    "Each thing it took for granted is a switch, and what that left out stays on the bars as an outline, so you see how much hangs on it before you touch it. Switch it off and the sentence, the sums and the order all follow. Press a bar, and the rows it’s made of are there, adding up to it.",
  file: "registry/moonlit/data-answer.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "owed", label: "Who owes most" },
    { id: "rows", label: "All of it counted" },
    { id: "plain", label: "Nothing left out" },
    { id: "empty", label: "Nothing" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "It does the sums itself from your rows, so what’s said can’t differ from what’s shown",
    "All the bars keep one scale whatever is switched on, so one only moves if its own sum does",
    "Rows with no number in them are counted and said, and not dropped in silence",
    "Left-out rows stay in the list, struck through, with why",
  ],
  keys: [
    ["Tab", "To each bar, then each switch"],
    ["Enter", "Show the rows a bar is made of"],
    ["Space", "Switch one on or off"],
  ],
  props: [
    ["question", "string", "In their words"],
    ["rows", "T[]", ""],
    ["by, value", "(row) => string, number", "What to add up by, and the number in a row"],
    ["leftOut", "{ id, label, rows }[]", "What it took for granted: rows says which it leaves out"],
    ["answer", "(sum) => ReactNode", "The answer in words, from the figures as they are"],
    ["row", "(row) => ReactNode", "What a row says about itself"],
    ["format", "(n) => string", "How a number is written"],
    ["sumRows", "(rows, by, value, leftOut)", "The sum itself, from sum-rows, without React"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["A bar", "fills or empties · 640 ms · ease-quiet"],
    ["Changing places", "slides to its new place · 640 ms"],
    ["Reduced motion", "at once"],
  ],
  rules: ["Have the model choose by, value and leftOut, and let this do the sums. A model that adds up in its head is sometimes wrong.", "Keep by, value and leftOut outside the component, so the sum isn’t done again for nothing."],
  usage: {
    imports: `import { DataAnswer } from "@/components/moonlit/data-answer";`,
    code: `<DataAnswer
  question="Who owes us the most?"
  rows={invoices}
  by={(i) => i.client}
  value={(i) => i.amount}
  leftOut={[{ id: "drafts", label: "Left out drafts", rows: (i) => i.state === "draft" }]}
  answer={({ groups: [first] }) => <>{first.key}, with {pounds(first.total)}.</>}
  row={(i) => \`Invoice \${i.number}\`}
  format={pounds}
/>`,
  },
};
