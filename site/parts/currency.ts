import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "currency",
  name: "Currency field",
  kind: "Component",
  purpose: "Says what a price abroad will cost you, by each way to pay.",
  behaviour:
    "Each way to pay is a note as long as what it costs, and the piece that isn’t the price of the thing is torn off and lies apart. Type either amount, theirs or yours, and the other follows.",
  file: "registry/moonlit/currency-field.tsx",
  deps: [],
  states: [
    { id: "yen", label: "Dinner in Kyoto" },
    { id: "till", label: "The till asks" },
    { id: "small", label: "A coffee" },
  ],
  checklist: [
    "“Keeps £3.21” beside each way, however it is taken: in the rate, as a fee, or both",
    "“If the till asks to charge you in pounds, say no”, and what that costs",
    "The notes are to scale, and so are the pieces",
    "Type what it costs, or what you have to spend",
    "Reads 1,250.50 and 1.250,50",
    "The rate and the charges are yours to give. It looks nothing up",
    "Money without pennies, such as yen, has none",
    "Radio buttons and two text fields underneath, with their names",
    "Reduced motion: the piece is simply apart",
  ],
  keys: [
    ["↑ ↓", "Another way to pay"],
    ["Enter", "Keep what is typed"],
  ],
  props: [
    ["currency, home", "string, string = “GBP”", "Required. Theirs, and yours"],
    ["rate", "number", "Required. What one of theirs is worth in yours, by the real rate"],
    ["ways", "{ id, name, margin, fee, note }[]", "Required. margin 0.03 is three in a hundred, and fee is in your money"],
    ["value, defaultValue", "number", "How much, in their money"],
    ["onValueChange", "(value, { way, cost, kept }) => void", "The amount, and what it comes to"],
    ["way, defaultWay, onWayChange", "string", "How it is paid"],
    ["when", "string", "“Rate of 14:20”"],
    ["costOf", "(amount, rate, way) => { worth, cost, kept }", "The same sum, for your server"],
  ],
  motion: [["Chosen", "the piece comes a little further away, in 380 ms"]],
  rules: [
    "Use the rate in the middle of the market, and say when it is from.",
    "Put your own charge in with the others.",
    "Say how sure you are: a bank sets its rate on the day it takes the money.",
  ],
  usage: {
    imports: `import { CurrencyField } from "@/components/moonlit/currency-field";`,
    code: `<CurrencyField
  currency="JPY"
  rate={0.0052}
  defaultValue={12400}
  ways={[
    { id: "card", name: "Travel card", margin: 0.004 },
    { id: "bank", name: "Bank card", margin: 0.0275, fee: 0.5 },
    { id: "till", name: "In pounds, at the till", margin: 0.075, note: "If the till asks, say no" },
  ]}
/>`,
  },
};
