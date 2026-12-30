import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "product",
  name: "Product page",
  kind: "Section",
  wide: true,
  purpose: "One thing in a shop, at any age, and what it will have cost by then.",
  behaviour:
    "Slide the years, and the thing in the picture gets older: it fades, it slumps, somebody mends a corner. Two lines under it are what it will have cost by then, mended and all, and what buying a cheap one every other year would have. The price is given by the year as well, and says from which year it is the cheaper of the two.",
  file: "registry/moonlit/product.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "new", label: "New" },
    { id: "ten", label: "Ten years old" },
    { id: "dear", label: "When it isn’t cheaper" },
  ],
  checklist: [
    "Draws anything: give it a function of the age, or ten photographs",
    "Says what it will need, when, and what that costs",
    "If the cheap one is cheaper for good, it says that",
    "The age and both sums are read out as they change",
    "Colours are radios, and the picture says which it is",
  ],
  keys: [
    ["← →", "A month or so, on the years"],
    ["Page up · Page down", "A year"],
    ["Home · End", "New, and as old as it goes"],
  ],
  props: [
    ["name, text, price", "", ""],
    ["picture", "(age, colour) => ReactNode", "The thing itself, at any age"],
    ["colours", "{ id, label, colour }[]", ""],
    ["repairs", "{ year, what, price }[]", "What it will need"],
    ["instead", "{ what, price, lasts }", "What they'd buy if not this"],
    ["onAdd", "(colour) => Promise", ""],
    ["years, defaultAge, delivery, currency, locale", "", ""],
  ],
  motion: [
    ["Keep it for ten years", "it ages as you watch · 2.4 s, and a hand can take over at any point"],
    ["Reduced motion", "it is that old at once"],
  ],
  rules: [
    "Show a real one, that somebody really used. If you have none that old, stop at the age you have.",
    "Use what repairs really cost, and the price of something people really buy instead.",
  ],
  usage: {
    imports: `import { Product } from "@/components/moonlit/product";`,
    code: `<Product
  name="The Saturday bag"
  price={140}
  picture={(age) => <img src={\`/bag/\${Math.round(age)}.jpg\`} alt="" />}
  colours={[{ id: "moss", label: "Moss", colour: "#59623f" }]}
  repairs={[{ year: 6, what: "A patch where the corner went", price: 12 }]}
  instead={{ what: "a £45 one every other year", price: 45, lasts: 2 }}
  onAdd={(colour) => add("bag", colour)}
/>`,
  },
};
