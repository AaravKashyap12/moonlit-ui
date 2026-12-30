import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "waterfall",
  name: "Waterfall",
  kind: "Component",
  purpose: "Shows how one figure became another, and what it would take to end up somewhere else.",
  behaviour:
    "Pull the end to a goal, and each step shows what it would have to be to get there by itself; the ones that never could say so. Press one to try it, or drag a few of them a little each.",
  file: "registry/moonlit/waterfall.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "year", label: "A year" },
    { id: "goal", label: "With a goal" },
    { id: "members", label: "From a starting figure" },
  ],
  checklist: [
    "The easiest way there comes first, in words: Wages down 22% would do it alone",
    "A step can shrink to nothing but never change sides, and can be given limits of its own",
    "Try one, and what the others would still have to do changes with it",
    "It lies on its side, so names of any length can be read, and it is the same chart on a phone",
    "The scale never moves while something is being pulled",
    "The goal and every step are sliders, and say what they would have to be",
    "One press puts everything back",
    "Reduced motion: nothing slides",
  ],
  keys: [
    ["Tab", "To each step, then the goal"],
    ["← →", "A hundredth of the scale; with Shift, five"],
    ["Enter / Space", "On a step: let it make up all that is missing"],
    ["Esc", "Put the step, or the goal, back"],
  ],
  props: [
    ["steps", "WaterfallStep[]", "key, label, value, and least or most if it has a limit"],
    ["start", "{ label, value }", "Where it begins; nothing, if left out"],
    ["endLabel", "string", "What the end is called"],
    ["label", "string", "Names the chart"],
    ["goal / defaultGoal / onGoalChange", "number | null", "Where you want to end up"],
    ["tried / onTriedChange", "Record<string, number>", "What has been tried, by key"],
    ["format, formatTick", "Intl options, (value) => string", "The amounts, and the scale"],
    ["hint", "ReactNode | false", "The line under it before anything is pulled"],
  ],
  motion: [
    ["Coming in", "each step in turn, 520 ms, 70 ms apart, once"],
    ["Pulling", "1:1; everything after a step moves with it"],
    ["Trying one", "it goes there on a spring (k210 c27, about 450 ms)"],
    ["What it would take", "drawn at once; the figures come up in 340 ms"],
  ],
  rules: [
    "Three to eight steps. Put the small ones together.",
    "Give a step its limit when it has one: rent that is fixed until May is not a way out.",
    "It does sums, not advice. Whether wages can fall by a fifth is another question.",
  ],
  usage: {
    imports: `import { Waterfall } from "@/components/moonlit/waterfall";`,
    code: `<Waterfall
  label="How the studio's year added up"
  endLabel="Left over"
  steps={[
    { key: "prints", label: "Prints", value: 21400 },
    { key: "classes", label: "Classes", value: 9600 },
    { key: "wages", label: "Wages", value: -14200 },
    { key: "rent", label: "Rent", value: -7800, most: -7800 },
  ]}
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
/>`,
  },
};
