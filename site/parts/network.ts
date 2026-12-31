import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "network",
  name: "Network",
  kind: "Component",
  purpose: "Shows what is joined to what, and what would fall if one of them went.",
  behaviour:
    "Everything hangs on threads from the thing that holds it up. Take one away: what had another thread stays, and what hung by that one alone drops to the floor. Point at it first, and it shows what would fall.",
  file: "registry/moonlit/network.tsx",
  deps: ["motion"],
  states: [
    { id: "shop", label: "Services" },
    { id: "without", label: "One taken away" },
    { id: "stations", label: "Stations" },
  ],
  checklist: [
    "At rest it already says which one the most hangs on, and a thread that holds something up all by itself is a heavier one",
    "Point at one, or reach it with Tab, to see what would fall before you take it",
    "Take away as many as you like; each leaves its place marked, and a press puts it back",
    "Two ways round means nothing falls, and it says so",
    "The layout is worked out, not left to chance: the same data always gives the same picture, and on a phone no thread runs behind somebody it isn’t joined to",
    "Take hold of one and its neighbours lean after it; let go and it swings home",
    "Every one is a button that says how many it holds up",
    "It stops completely once everything lies still",
    "Reduced motion: whatever falls is simply on the floor",
  ],
  keys: [
    ["Tab", "To each in turn, showing what would fall"],
    ["Enter / Space", "Take it away, or put it back"],
  ],
  props: [
    ["nodes", "NetworkNode[]", "id, label, anchor for what holds the rest up"],
    ["links", "NetworkLink[]", "from, to; which end is which makes no difference"],
    ["label", "string", "Names the chart"],
    ["taken / defaultTaken / onTakenChange", "string[]", "The ids of what has been taken away"],
    ["hideWords", "boolean", "Leave out the line of words under it"],
  ],
  motion: [
    ["Hanging up", "lets down from the top and swings once, when first seen"],
    ["Falling", "real weight: it drops, bounces a little, and comes to lie on what is already there"],
    ["Putting back", "each is drawn up to its own place on its thread"],
    ["Looking", "280 ms in, 440 ms out"],
  ],
  rules: [
    "Up to about thirty. More, and nobody can follow a thread.",
    "Mark what holds everything up. Without it, the first in the list does.",
    "It asks whether there is still a way round, not whether that way is good enough.",
  ],
  usage: {
    imports: `import { Network } from "@/components/moonlit/network";`,
    code: `<Network
  label="What the shop runs on"
  nodes={[
    { id: "net", label: "Internet", anchor: true },
    { id: "shop", label: "Shop" },
    { id: "pay", label: "Payments" },
    { id: "bank", label: "Bank link" },
  ]}
  links={[
    { from: "net", to: "shop" },
    { from: "shop", to: "pay" },
    { from: "pay", to: "bank" },
  ]}
/>`,
  },
};
