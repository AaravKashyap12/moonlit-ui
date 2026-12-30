import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "billing",
  name: "Billing and usage",
  kind: "Section",
  wide: true,
  purpose: "What somebody has paid, and what the same year would have cost them on your other plans.",
  behaviour:
    "It takes what was used each month and works it out again on every plan. If another would have cost less, that is the first thing it says; if theirs is the right one, it says so and by how much. Point at a month to see what it is made of. The most they will pay is a line across the same months, so they can see when it would have stopped them.",
  file: "registry/moonlit/billing.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "wrong", label: "On the wrong plan" },
    { id: "right", label: "On the right one" },
    { id: "capped", label: "With a limit" },
    { id: "new", label: "Two months in" },
  ],
  checklist: [
    "Every figure is worked out from what was used and what you charge, so it can't flatter you",
    "Says nothing until there are three months to go on",
    "Shows the months when the cheaper plan would have cost more",
    "Moving can be taken back from the same place",
    "Each month is read out with what was paid and what it might have been",
  ],
  keys: [
    ["← →", "Between months, once one has focus"],
    ["Home · End", "The first month, the last"],
    ["↑ ↓", "Between plans"],
  ],
  props: [
    ["months", "{ month, used }[]", "What was used in each, by measure"],
    ["plans", "BillingPlan[]", "base, what it includes, and what one more costs"],
    ["measures", "BillingMeasure[]", "What you count: people, gigabytes, letters sent"],
    ["plan, onPlanChange", "string, (plan) => Promise", "The one they are on"],
    ["from", "Date", "When a new plan would begin"],
    ["defaultCap, onCapChange", "number | null", "The most they will pay in a month"],
    ["card, onCardChange, currency, locale", "", ""],
  ],
  motion: [
    ["The bars", "settle to another plan, one after another · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The limit", "420 ms"],
    ["Reduced motion", "the bars change at once"],
  ],
  rules: [
    "Leave the cheaper plan first, even when it isn't the one you would like them to buy.",
    "Give what was really used, not what was billed. The two are often different.",
  ],
  usage: {
    imports: `import { Billing } from "@/components/moonlit/billing";`,
    code: `<Billing
  plan="studio"
  measures={[{ id: "people", name: "people", each: "person" }]}
  plans={[
    { id: "team", name: "Team", base: 120, includes: { people: 10 }, more: { people: 12 } },
    { id: "studio", name: "Studio", base: 240, includes: { people: 20 }, more: { people: 8 } },
  ]}
  months={[
    { month: "2026-10", used: { people: 6 } },
    { month: "2026-11", used: { people: 14 } },
    { month: "2026-12", used: { people: 15 } },
  ]}
  onPlanChange={move}
/>`,
  },
};
