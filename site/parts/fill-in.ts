import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "fill-in",
  name: "Fill in",
  kind: "Component",
  purpose: "Fills in a form from a document, and shows the words each answer came from.",
  behaviour:
    "Go to a field and the words it came from light up in the document. If they're the wrong ones, point at the right ones: draw across them and they're the answer. What it wasn't sure of says so, and what it couldn't find is left empty, never filled with something that sounds right.",
  file: "registry/moonlit/fill-in.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "invoice", label: "An invoice" },
    { id: "field", label: "One field in hand" },
    { id: "looked", label: "All looked at" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Quotes are looked for in the document; one that isn't there lights nothing",
    "Pointing keeps the field in hand, so a second try is one more stroke",
    "A finger drawn along a line points; drawn up or down, the document scrolls",
    "What you've pointed at, typed or passed has a line of ink beside it",
    "It can't be used until everything it doubted has been looked at",
    "Words can be chosen by keyboard as well",
  ],
  keys: [
    ["Tab", "Into the document, then each field"],
    ["← →", "In the document: from word to word; Shift for more"],
    ["Enter", "Use those words"],
  ],
  props: [
    ["title · text", "string", "The document's name and its words"],
    ["fields", "{ id, label, value?, quote?, sure?, yours?, read? }[]", "quote is copied exactly from the text; read turns words pointed at into a value"],
    ["onChange", "(fields) => void", ""],
    ["onDone", "(values) => void", "Offered once everything has been looked at"],
    ["defaultField", "string", "Start with one in hand"],
    ["useWordRange", "({ count, onPick }) => { range, area }", "The pointing itself, for parts of your own"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Words", "light under the pointer at once, and let go · 280 ms · ease-quiet"],
    ["Yours", "the line of ink is drawn · 400 ms · ease-pen"],
    ["Reduced motion", "none"],
  ],
  rules: ["Ask your model for the exact words, and leave the field empty when it can't give them.", "Never guess a value for a field that wasn't found."],
  usage: {
    imports: `import { FillIn } from "@/components/moonlit/fill-in";`,
    code: `<FillIn
  title="invoice-2039.pdf"
  text={text}
  fields={[
    { id: "number", label: "Number", value: "INV-2039", quote: "INV-2039" },
    { id: "due", label: "Due", value: "9 December 2026", quote: "9 December 2026", sure: 0.5 },
    { id: "vat", label: "VAT number" },
  ]}
  onChange={setFields}
  onDone={save}
/>`,
  },
};
