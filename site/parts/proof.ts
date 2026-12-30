import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "proof",
  name: "Proof",
  kind: "Component",
  purpose: "Shows what to change in a piece of writing, marked on it in red pencil. Press a mark to take it.",
  behaviour:
    "What goes is struck through, with the printer's loop at the end of the stroke, and what comes is written above. The text underneath can still be read. Take a mark and the old words close up, the new ones drop into the line, and the pencil is gone.",
  file: "registry/moonlit/proof.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "page", label: "A page" },
    { id: "terms", label: "A long sentence" },
  ],
  checklist: [
    "Give it the words as they were and as they should be. It works out the marks",
    "Real insertions and deletions, each a button that says what it does",
    "The strokes fit the words, over as many lines as they take, and are drawn again when the page changes width",
    "Take one, take all, put any of them back. You are handed the text each time",
    "Something long to put in is written in the line, not over it",
    "Reduced motion: the marks are there and the words move at once",
  ],
  keys: [["Tab", "To the next mark"], ["Enter, Space", "Takes it, or puts it back"]],
  props: [
    ["was, now", "string", "The words as they are, and as they should be. Blank lines part the paragraphs"],
    ["by", "string", "Whose pencil it is"],
    ["onChange", "(text, left) => void", "The text as it stands, and how many marks are left"],
    ["controls", "boolean = true", "How many are left, Take all and Put back"],
    ["--moon-proof-red", "CSS colour", "The pencil"],
  ],
  motion: [
    ["The marks", "420 ms each, 110 ms apart, as it is first seen"],
    ["Taking one", "480 ms, from wherever the words are"],
    ["Reduced motion", "none of these"],
  ],
  rules: [
    "For writing, a few hundred words at a time. For code, use a diff.",
    "More pencil than print means it should be written again: show the new one plainly.",
    "Say whose marks they are, whether a person's or a program's.",
  ],
  usage: {
    imports: `import { Proof } from "@/components/moonlit/proof";`,
    code: `<Proof
  was="We have been utilising the same oven since 1931."
  now="We have used the same oven since 1931."
  by="Ines"
  onChange={(text) => save(text)}
/>`,
  },
};
