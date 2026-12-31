import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "comparison",
  name: "Comparison",
  kind: "Section",
  wide: true,
  purpose: "A table of you and the others that can end by sending somebody to them.",
  behaviour:
    "It begins with what you are worse at. Press the things that matter, and each goes on the pile of whoever does it best, so that the tallest pile is who to buy from. The heading says who that is, and the button goes there, even when it isn’t you.",
  file: "registry/moonlit/comparison.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "all", label: "Nothing chosen" },
    { id: "them", label: "It’s one of the others" },
    { id: "us", label: "It’s you" },
  ],
  checklist: [
    "What you lose at comes first, and is counted in the heading",
    "Says what each does in words, and not with ticks",
    "Two can be as good as each other",
    "Says when somebody last looked, and where to say that it’s wrong",
    "Read out as a table, with who is best at each",
  ],
  keys: [
    ["Tab", "To the next thing"],
    ["Enter · Space", "It matters, or it doesn’t"],
  ],
  props: [
    ["columns", "ComparisonColumn[]", "id, name, note, href. You are the first"],
    ["rows", "ComparisonRow[]", "what, note, a cell for each column, and the places of whoever is best"],
    ["defaultMatters, onMattersChange", "string[]", "The rows they care about"],
    ["checked, wrong", "Date, { label, href }", ""],
    ["locale", "string", ""],
  ],
  motion: [
    ["A block", "drops on to the pile · 460 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "it is there"],
  ],
  rules: [
    "Look at the others yourself, and use them for a week. Then write what they do, as they would.",
    "If you lose at nothing you haven’t finished writing it.",
  ],
  usage: {
    imports: `import { Comparison } from "@/components/moonlit/comparison";`,
    code: `<Comparison
  columns={[
    { id: "us", name: "Fieldnotes", note: "£8 a month", href: "/start" },
    { id: "tally", name: "Tallywick", note: "£5 a month", href: "https://example.com" },
  ]}
  rows={[
    { id: "price", what: "What it costs", cells: ["£8", "£5"], best: [1] },
    { id: "off", what: "Without a connection", cells: ["Everything", "Reading only"], best: [0] },
  ]}
  checked={new Date("2026-12-14")}
/>`,
  },
};
