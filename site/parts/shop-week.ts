import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "shop-week",
  name: "A week in the shop",
  kind: "Section",
  wide: true,
  purpose: "Every hour a shop was open, against what it cost to be open, and what closing earlier would do.",
  behaviour:
    "Each hour stands for what it took: the pale part went on wages and lights, the blue is what was made, and the hatched amber is what it fell short by. The hours it was shut are shutters. Pull one across a slow evening, or close all the slow ends at once, and the week's figure follows.",
  file: "registry/moonlit/shop-week.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "closed", label: "Without the slow ends" },
  ],
  checklist: [
    "Counts what was left after the goods, the wages and the lights, and not what the till says",
    "Only offers to close the ends of a day, as nobody shuts for an hour at eleven",
    "Won't guess at hours you have never been open",
    "Says what it assumes about the customers who would be missed",
    "Each shutter is a slider, an hour at a time",
  ],
  keys: [
    ["← →", "Pull a shutter by an hour"],
    ["Tab", "To the next shutter"],
  ],
  props: [
    ["days", "ShopDay[]", "name, the hour it opened, and took and cost for each hour"],
    ["least", "number = 6", "Nobody comes in for less than this many hours"],
    ["onHoursChange", "(hours) => void", "The hours you would keep, by day"],
    ["currency, locale", "string", ""],
  ],
  motion: [
    ["The shutters", "come across, one day after another · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Under a hand", "160 ms from one hour to the next"],
    ["Reduced motion", "they are across"],
  ],
  rules: [
    "Use a few weeks together, not one. Any Tuesday can be wet.",
    "took is after the goods are paid for. The till's own figure will make every hour look well.",
  ],
  usage: {
    imports: `import { ShopWeek } from "@/components/moonlit/shop-week";`,
    code: `<ShopWeek
  days={[
    { name: "Monday", from: 8, hours: [{ took: 31, cost: 23 }, { took: 18, cost: 23 }, { took: 64, cost: 38 }] },
    { name: "Tuesday", from: 8, hours: [{ took: 28, cost: 23 }, { took: 22, cost: 23 }, { took: 71, cost: 38 }] },
  ]}
  onHoursChange={(hours) => plan(hours)}
/>`,
  },
};
