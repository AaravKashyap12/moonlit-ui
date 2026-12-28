import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "radio",
  name: "Radio",
  kind: "Component",
  purpose: "Picks one option from a few that stay in view.",
  behaviour: "A punch: the ring gives under the finger, and the chosen dot seats in it while the old one lifts out.",
  file: "registry/moonlit/radio-group.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "list", label: "List" },
    { id: "cards", label: "Cards" },
  ],
  checklist: [
    "Arrow keys move and choose at once; Tab leaves the group",
    "The dot lands the same for pointer and keys, and never on load",
    "Radio cards with a title and description",
    "Disabled options",
    "44 px hit area on touch",
    "Reduced motion: the dot only fades",
  ],
  keys: [
    ["↑ ↓ ← →", "Move and choose"],
    ["Tab", "Leave the group"],
  ],
  props: [
    ["RadioGroup", "Base UI RadioGroup props", "value, defaultValue, onValueChange, disabled"],
    ["Radio", "Base UI Radio.Root props", "value"],
    ["RadioCard", "Base UI Radio.Root props", "A whole card as the option"],
  ],
  motion: [
    ["Dot", "scale .6 → 1 and opacity · 360 ms · cubic-bezier(.2,.8,.12,1); the old dot leaves in 220 ms"],
    ["Press", "ring scale .95 (cards .985) on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Ring ink", "hairline by opacity · in 280 ms, out 440 ms"],
  ],
  rules: [
    "Use radios for up to five options that should stay visible; use Select beyond that.",
    "Always give the group a name with aria-label or aria-labelledby.",
  ],
  usage: {
    imports: `import { Radio, RadioGroup } from "@/components/moonlit/radio-group";`,
    code: `<RadioGroup defaultValue="weekly" aria-label="Payout schedule">
  <label className="flex items-center gap-3">
    <Radio value="daily" /> Daily
  </label>
  <label className="flex items-center gap-3">
    <Radio value="weekly" /> Weekly
  </label>
  <label className="flex items-center gap-3">
    <Radio value="monthly" /> Monthly
  </label>
</RadioGroup>`,
  },
};
