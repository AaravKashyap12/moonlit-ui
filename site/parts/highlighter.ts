import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "highlighter",
  name: "Highlighter",
  kind: "Component",
  purpose: "Lets readers go over your text with a felt-tip pen and keep what they marked. Or marks one phrase for them.",
  behaviour:
    "Pick up a pen and the ink follows your hand along the line, then settles to the ends of the words. The marks belong to the words, not the page, so they stay put when the text is set in another width. Two inks over one another mix.",
  file: "registry/moonlit/highlighter.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "reader", label: "For readers" },
    { id: "phrases", label: "A phrase" },
  ],
  checklist: [
    "Works with a mouse, a finger, or words you have already selected",
    "Keyboard: arrow keys go sentence by sentence, Enter marks one or takes its mark away",
    "Marks are kept as places in the text, with the words, so they can be saved and put back",
    "Press a mark to change its colour, copy it or take it away",
    "Ink lies under the letters: the text stays sharp and can be copied, searched and read aloud",
    "On a phone, up and down still scrolls the page while a pen is in hand",
    "Reduced motion: the ink is simply there",
  ],
  keys: [
    ["↓ ↑", "Next · last sentence, with the text focused"],
    ["Enter", "Mark the sentence, or take its mark away"],
    ["Esc", "Put the pen down"],
  ],
  props: [
    ["Highlighter", "label, children", "The text readers can mark, and its name"],
    ["defaultMarks, marks", "{ id, start, end, color, text }[]", "Marks already there"],
    ["onMarksChange", "(marks) => void", "Every mark, whenever one is made, changed or taken away"],
    ["colors", "(\"yellow\" | \"green\" | \"blue\" | \"pink\")[]", "The pens in the tray"],
    ["defaultPen", "color | null", "The pen already in hand"],
    ["tray", "boolean = true", "The pens, the count and Copy marks"],
    ["Highlight", "color?, delay?", "Marks a phrase of yours. It can wrap over any number of lines"],
    ["Highlight on", "\"view\" · \"still\" · boolean", "When the ink goes on: as it comes into view, with no movement, or when you say"],
  ],
  motion: [
    ["A stroke", "260 ms and about 0.9 ms a pixel, line after line, with the slanted edge of the tip"],
    ["Under your hand", "one to one; on letting go the ends ease to the words in 260 ms"],
    ["Pen", "set down in 90 ms, lifted in 260 ms"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "One or two Highlight phrases a screen. If everything is marked, nothing is.",
    "Don’t put controls inside Highlighter: a pen in hand is for words.",
    "Save marks with the version of the text they were made on.",
  ],
  usage: {
    imports: `import { Highlight, Highlighter } from "@/components/moonlit/highlighter";`,
    code: `<Highlighter label="Our terms" onMarksChange={save}>
  <p>You can leave whenever you like, and take your work with you.</p>
</Highlighter>

<h2>Read <Highlight>the four lines that matter</Highlight></h2>`,
  },
};
