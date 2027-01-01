import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "stamp",
  name: "Stamp",
  kind: "Component",
  purpose: "Marks a final status on a document: Paid, Approved, Received, Void.",
  behaviour: "Punched through the paper, the way a bank used to cancel a cheque, because a thing that is done can’t be made not to have been. What you see in the letters is what lies under the sheet. The pins go through from left to right, and what falls out is the paper the word was made of.",
  file: "registry/moonlit/stamp.tsx",
  deps: [],
  states: [
    { id: "invoice", label: "Mark as paid" },
    { id: "inks", label: "What lies under it" },
    { id: "sizes", label: "Sizes" },
    { id: "words", label: "In any writing" },
  ],
  checklist: [
    "Read as a status in its own words: “Paid, 14 Dec 2026, Northfield Studio, INV-2041”",
    "Goes through again whenever the word, date or ink changes",
    "Any word in any writing: what the two dot faces haven’t got is read off the browser’s own letters",
    "A longer word is set in smaller holes, so that it keeps to its place",
    "Small still badge for tables: one hole, with the same under it",
    "Three shapes and a date, so a page of them costs nothing",
    "Under reduced motion it is simply there, and nothing falls",
  ],
  keys: [],
  props: [
    ["children", "string", "The status word, written normally"],
    ["date", "string | Date", "Punched under the word, in smaller holes"],
    ["around", "string | [top, bottom]", "Who did it, and a reference, in small type under the holes"],
    ["waves", "boolean", "A row of holes on from the word, so that nothing can be added after it; it takes no room"],
    ["ink", "oxblood · green · blue · graphite", "What lies under the sheet. Goes by the word: paid, received → blue; approved → green; overdue, void → oxblood"],
    ["size", "badge · sm · md · lg", "29, 43 or 63 px tall; badge is for tables and never animates"],
    ["rotate", "number = 0", "Degrees"],
    ["appear", "boolean = true", "Go through on first mount; false only on change"],
    ["animate", "boolean = true", "false never animates"],
    ["delay", "number", "ms before it goes through, to stagger several"],
  ],
  motion: [
    ["The pins", "go through from left to right · 420 ms, linear, like a machine"],
    ["What falls out", "is one round of paper for each hole, and is gone in a second and a half"],
    ["Reduced motion", "the word is simply there"],
  ],
  rules: [
    "Use it for a final state only: Paid, Approved, Received, Void.",
    "Keep it to one word. Put the rest in the date or under it, not in the word.",
    "Keep some blank paper for it. It goes through whatever is there.",
    "If something shows at the edge of the document, give it the colour that is in the holes.",
    "Use size=\"badge\" in tables and lists; it does not animate.",
    "Set appear={false} on pages that load already stamped, so only real changes go through.",
  ],
  usage: {
    imports: `import { Stamp } from "@/components/moonlit/stamp";`,
    code: `<Stamp date="14 Dec 2026" around={["Northfield Studio", "INV-2041"]}>Paid</Stamp>
<Stamp size="badge">Approved</Stamp>`,
  },
};
