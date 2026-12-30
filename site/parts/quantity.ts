import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "quantity",
  name: "Quantity field",
  kind: "Component",
  purpose: "Takes how many, and says when one more would cost less.",
  behaviour:
    "Every quantity stands beside the next with what it comes to. Where the price drops, a larger one can cost less than a smaller one: those not worth buying are hollow, and if you are on one it says so and offers the better.",
  file: "registry/moonlit/quantity-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "five", label: "Five, when six cost less" },
    { id: "one", label: "One" },
    { id: "few", label: "Only a few left" },
  ],
  checklist: [
    "“6 cost less than 5, by £0.60”, and one press makes it six",
    "Rest on any quantity to see what it comes to. Press to take it",
    "Otherwise it says how far the next drop is: “Three more and each is £3.40”",
    "Type it, step it or slide along it",
    "Never more than there are, and it says so",
    "Any currency, written as it is there",
    "A spin button to a screen reader: “5 jars, £21.00”",
    "Up to 24 stand side by side. Past that, the number can still be typed",
    "Reduced motion: things are simply there",
  ],
  keys: [
    ["↑ ↓", "One more, one fewer"],
    ["Page Up · Page Down", "Ten"],
    ["Home · End", "The fewest, the most"],
  ],
  props: [
    ["price", "number", "Required. For one"],
    ["breaks", "{ from, price }[]", "From this many, this much for each"],
    ["value, defaultValue", "number = 1", "How many"],
    ["onValueChange", "(value, total) => void", "How many, and what it comes to"],
    ["min, max", "number = 1, 99", "max is how many there are"],
    ["noun", "[string, string]", "[“jar”, “jars”]"],
    ["currency, locale", "string = “GBP”, “en-GB”", "How money is written"],
    ["totalFor", "(n, price, breaks) => { each, total }", "The same sum, for your server"],
  ],
  motion: [
    ["The offer", "comes up in 260 ms"],
    ["Everything else", "answers at once"],
  ],
  rules: [
    "Work the total out again on your server.",
    "Only count breaks that are really given at the till.",
    "If more costs less, let them have the lower price for fewer, if you can.",
  ],
  usage: {
    imports: `import { QuantityField } from "@/components/moonlit/quantity-field";`,
    code: `<QuantityField
  price={4.2}
  breaks={[{ from: 6, price: 3.4 }, { from: 12, price: 2.95 }]}
  noun={["jar", "jars"]}
  max={40}
  onValueChange={(n, total) => setBasket(n, total)}
/>`,
  },
};
