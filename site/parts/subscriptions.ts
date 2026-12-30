import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "subscriptions",
  name: "Subscriptions",
  kind: "Section",
  wide: true,
  purpose: "Everything somebody pays for by the month, since the first of them, and what they still open.",
  behaviour:
    "Each one is a stream as wide as its price, joining on the day it began and widening when it went up. The more it is opened, the deeper the blue; what isn't opened is grey. End what you don't open, with one press or one at a time, and the river narrows from today on, while the number falls to what you would pay.",
  file: "registry/moonlit/subscriptions.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "all", label: "All of them" },
    { id: "less", label: "Without the ones not opened" },
    { id: "used", label: "Every one is used" },
  ],
  checklist: [
    "Says what each one costs every time it is opened",
    "Remembers what it cost when they began",
    "What is still to come is drawn lighter than what has been paid",
    "The least used for the money is at the top of the list",
    "Every stream has a switch in the list, for keys and for anybody listening",
  ],
  keys: [
    ["Arrows", "From one stream to the next"],
    ["Enter", "End it, or keep it after all"],
  ],
  props: [
    ["subscriptions", "Subscription[]", "id, name, prices with the days they began, opened, last, ended"],
    ["now", "Date", ""],
    ["ahead", "number = 12", "How many months to come are drawn"],
    ["onChange", "(ended: string[]) => void", "The ones they want to end"],
    ["currency, locale", "string", ""],
  ],
  motion: [
    ["The river", "narrows after today · 1.2 s · quartic out, and widens again if they are kept"],
    ["Reduced motion", "it is at once as wide as it would be"],
  ],
  rules: [
    "Ending one here should end it. If it can't, link to the page where it can be done.",
    "opened is for the last three months. Without it, leave this out and use a table.",
  ],
  usage: {
    imports: `import { Subscriptions } from "@/components/moonlit/subscriptions";`,
    code: `<Subscriptions
  now={new Date()}
  subscriptions={[
    { id: "music", name: "Music", opened: 81, prices: [{ from: "2021-03-01", amount: 7.99 }, { from: "2025-09-01", amount: 11.99 }] },
    { id: "words", name: "Spanish lessons", opened: 0, last: "2024-08-19", prices: [{ from: "2022-06-01", amount: 9.99 }] },
  ]}
  onChange={(ended) => plan(ended)}
/>`,
  },
};
