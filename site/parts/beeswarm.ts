import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "beeswarm",
  name: "Beeswarm",
  kind: "Component",
  purpose: "Shows where you stand in a crowd, and lets you choose the crowd.",
  behaviour:
    "Everybody is a dot, and so are you. Move along and the others part to let you through. Then choose who you are held against: the rest drop out, the crowd closes up, and the answer changes.",
  file: "registry/moonlit/beeswarm.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "pay", label: "What bakers are paid" },
    { id: "north", label: "Held against fewer" },
    { id: "runs", label: "A small crowd" },
    { id: "empty", label: "Nobody yet" },
  ],
  checklist: [
    "Every dot stands at its own value; only up and down are for making room",
    "The dots are as large as the space allows, from ten people to about four hundred",
    "Each group says where you would stand in it before you choose it",
    "Whoever is left out stays as a mark on the line, not gone",
    "Those behind you are dark, those ahead are pale, and it is said in words",
    "Those level with you count as half",
    "Press anywhere and you come to it; take hold and it is 1:1",
    "Reduced motion: the crowd is there, and closes up, at once",
  ],
  keys: [
    ["← →", "Move yourself a little; ten times as far with Shift"],
    ["Home / End", "To either end"],
    ["Tab, Space", "To a group, and choose it or leave it"],
  ],
  props: [
    ["points", "BeeswarmPoint[]", "id, value, and in: the keys of the groups it belongs to"],
    ["groups", "BeeswarmGroup[]", "key, label, and phrase: how it is said in the sentence"],
    ["label, noun, verb", "string", "Names the chart; bakers; are paid more than"],
    ["youLabel, everybody", "string", "What you, and no group in particular, are called"],
    ["you / defaultYou / onYouChange", "number", "Where you are; also gives the share behind you"],
    ["among / defaultAmong / onAmongChange", "string[]", "The groups that count"],
    ["format, formatTick", "Intl.NumberFormatOptions, (value) => string", "For the figures, and along the bottom"],
    ["height", "number", "200 if left out"],
  ],
  motion: [
    ["You", "1:1 under the hand; pressed elsewhere, a spring (k110 c20, about 760 ms)"],
    ["The crowd", "opens from a line once, and closes up on the same spring when fewer count"],
    ["Those left out", "drop to the line and shrink to a mark"],
  ],
  rules: [
    "Twenty to four hundred dots. For thousands, draw how many there are at each value instead.",
    "Give it real people's figures only if they can't be known by them.",
    "Offer two to five groups, the ones people would argue about.",
  ],
  usage: {
    imports: `import { Beeswarm } from "@/components/moonlit/beeswarm";`,
    code: `<Beeswarm
  label="What bakers are paid in a year"
  noun="bakers"
  verb="are paid more than"
  defaultYou={24200}
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
  groups={[{ key: "north", label: "In the north", phrase: "in the north" }]}
  points={[
    { id: "1", value: 23100, in: ["north"] },
    { id: "2", value: 26400 },
    { id: "3", value: 24900, in: ["north"] },
  ]}
/>`,
  },
};
