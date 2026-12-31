import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "invoice",
  name: "Invoice",
  kind: "Section",
  wide: true,
  purpose: "A bill that says first why it isn’t the same as the last one.",
  behaviour:
    "The changes come first, each with its reason. A line comes down through them, from last month’s total to this one, stepping out for what was added and back for what has gone. Something charged only once is named, and the next bill is worked out without it. Any line can be asked about where it stands.",
  file: "registry/moonlit/invoice.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "more", label: "More than last time" },
    { id: "same", label: "The same" },
    { id: "first", label: "The first one" },
    { id: "late", label: "Late" },
    { id: "paid", label: "Paid" },
  ],
  checklist: [
    "Works out the difference, the tax and the next bill from the lines alone",
    "Something that has gone stays in the list, struck out, or nobody would know why it is less",
    "Each part of the bank details copies by itself",
    "Prints as a plain sheet, without the buttons",
    "A real table, with both months in it for anybody listening",
  ],
  keys: [
    ["Tab", "To ask about a line, to pay, to copy"],
    ["Esc", "Leaves a question"],
  ],
  props: [
    ["lines", "InvoiceLine[]", "name, detail, now, was, why, and once for what won’t come again"],
    ["period, before", "string", "What to call this bill, and the last"],
    ["tax, taxLabel", "number = 0.2, string", ""],
    ["number, from, to, date, due, next", "", "What every invoice has to say"],
    ["bank", "{ label, value }[]", "How to pay from a bank"],
    ["paid, onPay", "Date, () => Promise", ""],
    ["onAsk", "(line, question) => void", "Somebody wants to know about a line"],
    ["now, currency, locale", "", ""],
  ],
  motion: [
    ["The steps", "grow one after another, once · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "they are simply there"],
  ],
  rules: [
    "Write the reason as something that happened: “three joined on the 3rd”, not “seat adjustment”.",
    "Mark what is charged once, so that nobody plans around it.",
  ],
  usage: {
    imports: `import { Invoice } from "@/components/moonlit/invoice";`,
    code: `<Invoice
  number="FN 2031"
  period="December"
  before="November"
  lines={[
    { id: "people", name: "People", detail: "15 at £12", now: 180, was: 144, why: "Three joined, on the 3rd and the 9th" },
    { id: "guests", name: "Guest links", now: 0, was: 18, why: "You turned them off on 2 December" },
    { id: "move", name: "Moving your archive", now: 60, once: true },
  ]}
  onPay={pay}
/>`,
  },
};
