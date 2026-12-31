import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "funnel",
  name: "Funnel",
  kind: "Component",
  purpose: "Shows where people leave, and which of those losses costs the most.",
  behaviour:
    "Each dot is one person in a hundred. Those who left but would have made it are drawn as rings, so the step worth mending is the one with the most rings, not the longest gap. Pull a row to keep some of them, and see how many come out at the bottom.",
  file: "registry/moonlit/funnel.tsx",
  deps: ["motion"],
  states: [
    { id: "shop", label: "A shop" },
    { id: "joining", label: "Joining, in four steps" },
    { id: "empty", label: "Nobody yet" },
  ],
  checklist: [
    "Says which step costs most in words, and why it isn’t the one that loses most",
    "Rings, dots and pale dots: told apart by shape and strength, not by colour alone",
    "Pull more than one row; the words add them up",
    "The figures are the real ones; the dots are for the eye",
    "On a phone the names go over the rows, and the dots keep the whole width",
    "Every row can be pulled by keyboard, and a table has the figures",
    "Reduced motion: the dots are simply there",
  ],
  keys: [
    ["Tab", "From row to row"],
    ["← →", "Keep 5% fewer or more of those who leave there"],
    ["Page Up / Down, Home, End", "25% at a time, none, or all"],
  ],
  props: [
    ["steps", "FunnelStep[]", "key, label, and count: how many got through it"],
    ["label", "string", "Names the chart"],
    ["outcome", "string", "What getting to the end is, after “would have”: bought"],
    ["kept / onKeptChange", "Record<string, number>", "How much of each loss is kept, from 0 to 1"],
    ["hideWords", "boolean", "Leave out the line under it"],
  ],
  motion: [
    ["At first", "the dots drop in row by row, 110 ms apart, once"],
    ["Once, by itself", "the dear row gives a little, and the bottom answers"],
    ["Kept", "1:1 under the hand, then a spring (k130 c22)"],
  ],
  rules: [
    "Three to seven steps.",
    "It supposes that whoever is kept would go on as the others did. They may not, so read it as the most there is to win.",
    "Every step has to follow from the last: nobody may join half way.",
  ],
  usage: {
    imports: `import { Funnel } from "@/components/moonlit/funnel";`,
    code: `<Funnel
  label="From looking to buying, step by step"
  outcome="bought"
  steps={[
    { key: "looked", label: "Looked", count: 12400 },
    { key: "basket", label: "Basket", count: 7320 },
    { key: "delivery", label: "Delivery", count: 3340 },
    { key: "bought", label: "Bought", count: 2890 },
  ]}
/>`,
  },
};
