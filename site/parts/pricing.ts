import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pricing",
  name: "Pricing",
  kind: "Section",
  wide: true,
  purpose: "Plans, what each would really cost at your size, and where one overtakes another.",
  behaviour:
    "Every plan is a line on one chart, and the thick line is the cheapest way along the bottom of them all. Slide the ruler to your size and each plan says what it would come to. The cheapest steps forward, and a sentence says at what size that changes.",
  file: "registry/moonlit/pricing.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "people", label: "By people" },
    { id: "usage", label: "By use" },
  ],
  checklist: [
    "Three ways to say how many: type it, slide the ruler, or drag on the chart",
    "The cheapest plan is worked out from your prices, never set by hand",
    "What the chart shows is also said in a sentence, and announced when it changes",
    "A plan that can’t take that many says so",
    "Prices are plain numbers in your currency, so there is one place to change them",
  ],
  keys: [
    ["← →", "On the ruler: one fewer or more"],
    ["Shift + ← →", "Ten at a time"],
    ["Home · End", "The least and the most"],
  ],
  props: [
    ["plans", "PricingPlan[]", "id, name, note, features, and the price: base, each, included, upTo, and yearly"],
    ["ask, unit", "string = \"We are\", [one, many] = [\"person\", \"people\"]", "The words before the number, and what is counted"],
    ["min, max", "number = 1, 60", "The ends of the ruler"],
    ["value, defaultValue, onValueChange", "number", "How many"],
    ["currency, locale", "string", "How money is written"],
    ["title, sub, yearlyNote", "ReactNode, ReactNode, string", ""],
  ],
  motion: [
    ["The panel", "glides to the cheapest plan · 560 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Prices", "change at once under a moving hand; a single step rolls · 480 ms"],
    ["The chart", "follows the hand, with no motion of its own"],
    ["Reduced motion", "the panel and the prices change at once"],
  ],
  rules: [
    "Two to four plans. With more, the lines can’t be told apart.",
    "Set max to about twice the size at which the last plan becomes the cheapest.",
    "Don’t add a “most popular” mark. The section already says which is right for the reader.",
  ],
  usage: {
    imports: `import { Pricing } from "@/components/moonlit/pricing";`,
    code: `<Pricing
  defaultValue={14}
  plans={[
    { id: "small", name: "Small", note: "For one or two", upTo: 3, features: ["Three people"] },
    { id: "team", name: "Team", note: "For a team", each: 8, yearly: { each: 6 }, features: ["Quiet hours"] },
    { id: "house", name: "House", note: "For several", base: 120, each: 4, features: ["Your own sign in"] },
  ]}
/>`,
  },
};
