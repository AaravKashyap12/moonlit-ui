import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pricing",
  name: "Pricing",
  kind: "Section",
  wide: true,
  purpose: "Plans, what each would really cost at your size, and where one overtakes another.",
  behaviour:
    "Here are the people, one for each you would pay for, and the pale ones are room to grow. The ground they stand on is marked with the plan that is cheapest there, so you can see how many more of you it would take to change that. Say how many you are and they come and stand. Each plan says what it would come to and how that is made up, and the cheapest steps forward.",
  file: "registry/moonlit/pricing.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "people", label: "By people" },
    { id: "usage", label: "By use" },
  ],
  checklist: [
    "Three ways to say how many: type it, slide along the ground, or press on the last of your people",
    "The cheapest plan is worked out from your prices, never set by hand",
    "A price can be worked out again from what is written under it: “£120, and 14 people at £4 each”",
    "What the ground shows is also said in a sentence, and announced when it changes",
    "No two people are alike, and the same one always stands in the same place",
    "On a phone your own price stays by the slider, where you can see it move",
    "A plan that can’t take that many says so",
    "Prices are plain numbers in your currency, so there is one place to change them",
  ],
  keys: [
    ["← →", "On the ground: one fewer or more"],
    ["Shift + ← →", "Ten at a time"],
    ["Home · End", "The least and the most"],
  ],
  props: [
    ["plans", "PricingPlan[]", "id, name, note, features, and the price: base, each, included, upTo, and yearly"],
    ["ask, unit", "string = \"We are\", [one, many] = [\"person\", \"people\"]", "The words before the number, and what is counted"],
    ["min, max", "number = 1, 60", "The fewest and the most. With more than seventy-two, each figure stands for several"],
    ["marks", "people · letters", "What stands on the ground. Left out, people where a person is counted, and letters in piles of ten where anything else is"],
    ["value, defaultValue, onValueChange", "number", "How many"],
    ["currency, locale", "string", "How money is written"],
    ["title, sub, yearlyNote", "ReactNode, ReactNode, string", ""],
  ],
  motion: [
    ["The panel", "glides to the cheapest plan · 560 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Prices", "change at once under a moving hand; a single step rolls · 480 ms"],
    ["The people", "come one after another with a step, 300 ms each, and closer together when there are many"],
    ["Reduced motion", "everybody is there at once, and so are the prices"],
  ],
  rules: [
    "Two to four plans. With more, there isn’t room for them side by side.",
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
