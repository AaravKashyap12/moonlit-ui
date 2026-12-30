import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "explain",
  name: "Explain",
  kind: "Component",
  purpose: "Shows how a figure was worked out, from the numbers already on the page.",
  behaviour:
    "Press the figure and each number it is made of comes down from where it stands and takes its line in the sum. Point at a line and its place on the page is marked. If the parts don’t come to the whole, it says by how much.",
  file: "registry/moonlit/explain.tsx",
  deps: ["@base-ui/react"],
  wide: true,
  states: [
    { id: "open", label: "The sum" },
    { id: "page", label: "Before" },
    { id: "rest", label: "It doesn’t add up" },
  ],
  checklist: [
    "Which rows count, and which don’t, can be seen on the page itself",
    "Every line leads to its place; one that is off the screen is brought into sight",
    "The parts are added up here, and what is left over is never hidden",
    "Under a figure in a sentence, a heading or a cell, it takes on their type",
    "A real button and a real popover: the focus goes in and comes back",
    "Read aloud: what the figure is, that it can be explained, then each line",
    "Reduced motion: the sum is simply there, and the places are marked",
  ],
  keys: [
    ["Enter · Space", "Show the sum"],
    ["Tab", "From line to line; each marks its place"],
    ["Enter", "On a line: bring its place into sight"],
    ["Esc", "Put it away"],
  ],
  props: [
    ["value, label", "number, string", "The figure, and what it is"],
    ["parts", "ExplainPart[]", "{ label, value, from, why }; what is taken off is below nought"],
    ["from", "string", "The id of the element that shows this number on the page"],
    ["format", "(n) => string", "How numbers are written; two places if not given"],
    ["rest", "string = \"Rounding\"", "What to call what the parts leave over"],
    ["note", "ReactNode", "One line under the sum"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether the sum is there"],
  ],
  motion: [
    ["Each number", "520 to 780 ms by distance, 75 ms apart, from its place to its line"],
    ["The rule", "drawn over 520 ms"],
    ["Marks on the page", "280 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For figures people may doubt: what they owe, what is left, a total with exceptions.",
    "Up to six or seven lines. More than that is a table.",
    "Give the ids of what is really on the page, not copies made for this.",
    "To explain a word, use a Hover card.",
  ],
  usage: {
    imports: `import { Explain } from "@/components/moonlit/explain";`,
    code: `<p>
  You owe{" "}
  <Explain
    label="What you owe"
    value={197}
    parts={[
      { label: "Three nights", value: 252, from: "row-nights" },
      { label: "The boat", value: 45, from: "row-boat" },
      { label: "Paid in May", value: -100, from: "row-deposit" },
    ]}
  />
</p>`,
  },
};
