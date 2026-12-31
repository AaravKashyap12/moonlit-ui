import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "correction",
  name: "Correction",
  kind: "Component",
  purpose: "Lets someone say exactly what was wrong in an answer, and what’s right.",
  behaviour:
    "Draw through the wrong words, as you would on paper, and write the right ones over them. Whatever else in the answer rested on those words is marked at once, since a wrong date is never wrong by itself, and only that is written again.",
  file: "registry/moonlit/correction.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "answer", label: "An answer" },
    { id: "alone", label: "Nothing rests on it" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "What’s reported is the wrong words, the right ones, and whether to remember it",
    "restingOn follows what rests on what, however many steps away",
    "Only the sentences that rested on it are written again; the rest never changes",
    "A press on a correction puts the first words back. What was written again because of it is marked once more",
    "One stroke stays within one sentence, and leaves its full stop",
    "A finger drawn along a line strikes; drawn up or down, the page scrolls",
  ],
  keys: [
    ["Tab", "Into the answer, then each correction"],
    ["← →", "From word to word; Shift for more"],
    ["Enter", "Strike them out, then put it right"],
    ["Escape", "Leave it"],
  ],
  props: [
    ["sentences", "{ text, rests? }[]", "rests are the places of the sentences it was worked out from"],
    ["onCorrect", "({ sentence, wrong, right, keep }) => void", "keep: hold to it from now on"],
    ["onRewrite", "(sentences, corrections) => void | Promise", "Write these again, and give sentences back changed"],
    ["restingOn", "(sentences, wrong) => number[]", "What else is wrong with it, from rests-on"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["The pen", "a line through each word as it’s reached · 110 ms"],
    ["What’s right", "written in · 400 ms · ease-quiet"],
    ["Written again", "in the live colour, drying to ink · 1400 ms"],
    ["Reduced motion", "none"],
  ],
  rules: ["Ask your model which sentences each one rests on, when it writes them.", "Do something with keep. If it can’t be remembered, leave it out of the words."],
  usage: {
    imports: `import { Correction } from "@/components/moonlit/correction";`,
    code: `<Correction
  sentences={[
    { text: "The invoice was due on 19 December." },
    { text: "That makes it 11 days late.", rests: [0] },
  ]}
  onCorrect={(c) => report(c)}
  onRewrite={async (which, corrections) => setSentences(await rewrite(which, corrections))}
/>`,
  },
};
