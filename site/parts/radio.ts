import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "radio",
  name: "Radio",
  kind: "Component",
  purpose: "Picks one option from a few that stay in view.",
  behaviour:
    "There is only one dot, so choosing something else means it has to go there. It lifts out of one ring and drops into the next. If that choice needs one more answer, its own line opens to ask.",
  file: "registry/moonlit/radio-group.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "list", label: "List" },
    { id: "cards", label: "Cards" },
  ],
  checklist: [
    "Arrow keys move and choose at once; Tab leaves the group",
    "The dot starts from wherever it is, even in mid-air, and lands in the right ring however the value was changed",
    "A detail that is closed can’t be tabbed into, and keeps what was put in it",
    "Arrow keys inside a detail belong to its own field, not to the radios",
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
    ["RadioDetail", "value", "What an option still needs to ask. Give it the same value as its radio"],
  ],
  motion: [
    ["Dot", "travels from ring to ring · 480 to 570 ms by distance, 300 from the keyboard; it stretches on the way and is round when it lands. Side by side, it hops over the words"],
    ["Detail", "height on the glide spring, 700 ms and nearly there by 300; its contents come up 120 ms behind"],
    ["Press", "ring scale .95 (cards .985) on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Ring ink", "hairline by opacity · in 280 ms, out 440 ms"],
  ],
  rules: [
    "Use radios for up to five options that should stay visible; use Select beyond that.",
    "Ask the follow-up where the choice is made. If it takes more than one line of fields, give it a step of its own.",
    "Always give the group a name with aria-label or aria-labelledby.",
  ],
  usage: {
    imports: `import { Radio, RadioDetail, RadioGroup } from "@/components/moonlit/radio-group";`,
    code: `<RadioGroup defaultValue="weekly" aria-label="Payout schedule">
  <label className="flex items-center gap-3">
    <Radio value="daily" /> Daily
  </label>
  <label className="flex items-center gap-3">
    <Radio value="weekly" /> Weekly
  </label>
  <div>
    <label className="flex items-center gap-3">
      <Radio value="monthly" /> Monthly
    </label>
    {/* opens while Monthly is chosen */}
    <RadioDetail value="monthly" className="pl-8">
      <label>
        On day <input type="number" name="day" min={1} max={28} defaultValue={1} />
      </label>
    </RadioDetail>
  </div>
</RadioGroup>`,
  },
};
