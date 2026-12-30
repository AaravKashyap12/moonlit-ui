import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "money",
  name: "Money field",
  kind: "Component",
  purpose: "Takes an amount of money, and counts it out from your pile to theirs, so a nought too many is plain to see.",
  behaviour:
    "The money is on the table. As the sum is typed, notes go from your pile to theirs; what you haven’t got is drawn as empty outlines. Beneath, it is written in words, as on a cheque, and it speaks up when the sum is nothing like the usual.",
  file: "registry/moonlit/money-field.tsx",
  deps: [],
  states: [
    { id: "send", label: "Sending money" },
    { id: "nought", label: "A nought too many" },
    { id: "yen", label: "Yen" },
    { id: "empty", label: "Empty" },
  ],
  checklist: [
    "Both piles are counted in the same note, a round one, so they can be compared at a glance",
    "Your own pile goes down as theirs goes up, and what is missing is drawn in outline",
    "Groups the figures as they are typed, and the caret keeps its place in the middle too",
    "Follows the currency and the locale: 1.250,40 €, ₹12,50,000, ¥5,000 with nothing after it",
    "Writes the sum in words, in English",
    "Says what would be left, and by how much it is too much",
    "Speaks up at four times the usual amount, or a fifth of it",
    "A sum can be typed: 1250/3, 2.5k or 200+20%",
    "Empty is empty, not nought",
    "Reduced motion: the money is simply there",
  ],
  keys: [
    ["↑ ↓", "One more or less"],
    ["Shift + ↑ ↓", "Ten more or less"],
    ["Enter", "Work out a sum"],
  ],
  props: [
    ["label", "string", "Required"],
    ["value, defaultValue, onValueChange", "number | null", "null is empty"],
    ["currency, locale", "“GBP”, “en-GB”", "Any currency and locale the browser knows"],
    ["balance", "number", "What the person has: the pile the notes come from. Without it there is one pile"],
    ["usual", "number", "What they usually send. It speaks up when this is nothing like it"],
    ["table", "boolean = true", "False leaves out the picture"],
    ["step, name, disabled", "", "name adds the plain number to a form"],
    ["moneyInWords", "(amount, currency, digits) => string", "The words alone"],
  ],
  motion: [
    ["Notes going across", "720 ms each, 4 ms after the one before, the top of the pile first"],
    ["A new sum of another size", "the piles are counted out again in the new note, in under a second"],
    ["Figures", "none"],
  ],
  rules: [
    "Give it usual whenever you can. Most wrong payments are a slip of one key.",
    "Work in the smallest unit on your server, never in fractions.",
    "In a dense form, set table to false and keep the words.",
  ],
  usage: {
    imports: `import { MoneyField } from "@/components/moonlit/money-field";`,
    code: `<MoneyField
  label="To Ines"
  currency="GBP"
  balance={1562.4}
  usual={125}
  onValueChange={setAmount}
/>`,
  },
};
