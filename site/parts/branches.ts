import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "branches",
  name: "Branches",
  kind: "Component",
  purpose: "Keeps every way a question was asked, and the answer to each.",
  behaviour:
    "Change a question and ask again, and both are kept. The words you changed become the switch between them: they stand in the sentence with a catch beside them, and pressing them puts the other words there and the other answer below.",
  file: "registry/moonlit/branches.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "two", label: "Asked two ways" },
    { id: "three", label: "Three ways" },
    { id: "places", label: "In two places" },
    { id: "one", label: "Asked once" },
    { id: "apart", label: "Nothing in common" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "The words that differ are worked out from the versions; nothing has to be marked",
    "Two ways and a press goes to the other; three or more and it opens a list of just those words",
    "Words added to a sentence are shown with the word beside them, so there’s always something to press",
    "Questions with too little in common fall back to arrows and a count",
    "Editing happens where the question stands, and says the first one is kept",
    "Each switch is read out with what pressing it will change to",
  ],
  keys: [
    ["Enter / Space", "On the changed words: the other version, or the list"],
    ["Enter", "While editing: ask again. Shift + Enter for a new line"],
    ["Escape", "While editing: leave it as it was"],
  ],
  props: [
    ["versions", "{ id, text }[]", "Every way it was asked, oldest first"],
    ["active · defaultActive · onActiveChange", "string", "Default: the newest"],
    ["onEdit", "(text) => void", "Add a version with this text and make it the active one"],
    ["children", "ReactNode", "The answer to the active version"],
    ["readBranches", "(texts, now) => pieces | null", "Where they differ, from branch-words"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["The words", "change in place · 400 ms · ease-quiet"],
    ["The answer", "comes up 6 px · 520 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Keep everything that followed each version, not only its first answer.", "Never overwrite the first question."],
  usage: {
    imports: `import { Branches } from "@/components/moonlit/branches";`,
    code: `<Branches
  versions={[
    { id: "a", text: "Which invoices are late this month?" },
    { id: "b", text: "Which invoices are late this year?" },
  ]}
  onEdit={askAgain}
>
  <p>Three are late, £8,185 in all.</p>
</Branches>`,
  },
};
