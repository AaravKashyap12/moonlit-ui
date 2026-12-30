import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "side-by-side",
  name: "Side by side",
  kind: "Component",
  purpose: "Two versions of a text beside each other: a contract before and after, or two languages.",
  behaviour:
    "Scroll either side and the other keeps level, so the same clause is always opposite itself however different their lengths. Each pair is joined across the middle. Where only one side has something, the join runs to a point, and you see where it would go.",
  file: "registry/moonlit/side-by-side.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "terms", label: "Two contracts" },
    { id: "languages", label: "Two languages" },
  ],
  checklist: [
    "What belongs together stays level, whichever side is moved, by wheel, finger or keys",
    "The words that differ are marked, on both sides, and nothing else is",
    "What was taken out and what was put in say so in words, not by colour alone",
    "Two buttons go from one difference to the next",
    "Both sides begin and end together",
    "On a phone, one side at a time: change over, and you are at the same place in the other",
    "Marked words are real ins and del, so a screen reader can tell them",
  ],
  keys: [
    ["↑ ↓ · Page · Home · End", "Scroll the side you are in; the other follows"],
    ["Tab", "The two arrows, then the two sides"],
  ],
  props: [
    ["left, right", "{ label, pieces }", "The two versions"],
    ["pieces", "SidePiece[]", "{ id, heading, text, children }; the same id on both sides for what belongs together"],
    ["words", "boolean = true", "Mark the words that differ; turn it off for two languages"],
    ["noun", "[one, many]", "What a difference is called: [\"change\", \"changes\"]"],
    ["className", "string", "Give it a height"],
  ],
  motion: [
    ["Following", "in the same frame"],
    ["To the next difference", "the browser’s own smooth scrolling"],
    ["Reduced motion", "straight there"],
  ],
  rules: [
    "Give each clause or paragraph its own id. That is what keeps them level.",
    "The older on the left, the newer on the right.",
    "For code, use a view that knows about lines.",
    "For two pictures, use Image compare.",
  ],
  usage: {
    imports: `import { SideBySide } from "@/components/moonlit/side-by-side";`,
    code: `<SideBySide
  className="h-[70vh]"
  left={{ label: "What you signed", pieces: old }}
  right={{ label: "What they sent", pieces: next }}
/>

// a piece
{ id: "rent", heading: "Rent", text: "The rent is 640 a month, on the first." }`,
  },
};
