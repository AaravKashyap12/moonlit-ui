import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "spending",
  name: "A month of spending",
  kind: "Section",
  wide: true,
  purpose: "Every pound of a month, in the order they went, and what was left.",
  behaviour:
    "There is a square for each pound there was on payday, laid out as writing is. The dark ones were spoken for, the blue were chosen, and the green at the end are what was left. Take out a kind of thing, or everything under ten pounds, and all the rest close up along the page, while the green grows. Point at any of them and it says what it was.",
  file: "registry/moonlit/spending.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "small", label: "Without the small things" },
    { id: "over", label: "It ran out" },
  ],
  checklist: [
    "Says how much was gone before anything was chosen",
    "Rent and the like can't be taken out: nobody could have not paid them",
    "A pale square is where the next thing begins, so a month of small things looks like one",
    "If the month went below nothing, the squares that weren't there are red",
    "Each kind of thing is an on and off button that says how often, and how much",
  ],
  keys: [
    ["← →", "From one thing to the next, on the picture"],
    ["Enter · Space", "Take a kind of thing out, or put it back"],
  ],
  props: [
    ["purchases", "Purchase[]", "id, what, at, amount, kind, and fixed if it was spoken for"],
    ["start", "number", "What there was on payday"],
    ["from", "Date", "Payday"],
    ["small", "number = 10", "Anything less is small"],
    ["onWithoutChange", "(kinds) => void", ""],
    ["currency, locale", "string", ""],
  ],
  motion: [
    ["The squares", "close up along the lines, or make room again · 1.2 s · quartic out, and can be turned back half way"],
    ["Reduced motion", "they are at once where they would be"],
  ],
  rules: [
    "Name things as people would: “Lunch on the quay”, not the shop's company number.",
    "Don't call anything a waste. Show it, and let them take it out.",
  ],
  usage: {
    imports: `import { Spending } from "@/components/moonlit/spending";`,
    code: `<Spending
  start={2640}
  from={new Date("2026-11-27")}
  purchases={[
    { id: "1", what: "Rent", at: new Date("2026-11-28"), amount: 890, kind: "Home", fixed: true },
    { id: "2", what: "Coffee by the station", at: new Date("2026-11-30T08:20"), amount: 3.4, kind: "Coffee" },
  ]}
/>`,
  },
};
