import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "split-button",
  name: "Split button",
  kind: "Component",
  purpose: "A default action with its alternatives one press away.",
  behaviour:
    "One pill parted by a hairline: each half presses on its own, both share one out-of-register plate, and the chevron’s menu grows from it as wide as the pill.",
  file: "registry/moonlit/split-button.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "primary", label: "Primary" },
    { id: "secondary", label: "Secondary" },
  ],
  checklist: [
    "Two buttons with their own names: the action’s label, and the chevron’s (e.g. “More send options”)",
    "Both halves are at least 40 × 40 px, 44 px on touch",
    "The alternatives are a real menu: arrow keys, type-ahead, Escape returns focus to the chevron",
    "The menu lines up with the pill’s end and is never narrower than the pill",
    "Each half can be disabled on its own",
  ],
  keys: [
    ["Tab", "Action, then chevron"],
    ["Enter / Space", "Run the action, or open the menu"],
    ["↓ on the chevron", "Open the menu"],
    ["↑ ↓ · Enter", "Pick an alternative"],
    ["Esc", "Close and return to the chevron"],
  ],
  props: [
    ["variant", '"primary" | "secondary" on SplitButton', ""],
    ["size", '"md" | "lg" on SplitButton', "40 or 44 px tall"],
    ["label", "string on SplitButtonMenu", "Required: the chevron’s accessible name"],
    ["align · side · sideOffset", "on SplitButtonMenu", "Passed to the menu; align defaults to end"],
    ["children", "DropdownMenuItem rows in SplitButtonMenu", "The alternatives"],
  ],
  motion: [
    ["Press", "the held half darkens; the pill presses like Button, 1 px deeper · 70 ms on pointerdown · back up 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Hover", "per-half tint · in 280 ms, out 440 ms; the shared plate drifts into register · 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Chevron", "turns 180° with the menu · 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Menu", "our dropdown: scale .97 → 1 and a fade from the chevron (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1); closes in 220 ms"],
    ["Reduced motion", "no sink and no turn; colour changes only"],
  ],
  rules: [
    "Use it only when one action is clearly the default; otherwise use a dropdown menu.",
    "Name the chevron for what it holds (“More send options”), not “Open menu”.",
    "Keep the alternatives close variants of the action, and end a label with … when it asks for more input.",
  ],
  usage: {
    imports: `import { DropdownMenuItem } from "@/components/moonlit/dropdown-menu";
import { SplitButton, SplitButtonAction, SplitButtonMenu } from "@/components/moonlit/split-button";`,
    code: `<SplitButton>
  <SplitButtonAction onClick={send}>Send invoice</SplitButtonAction>
  <SplitButtonMenu label="More send options">
    <DropdownMenuItem onClick={schedule}>Schedule send…</DropdownMenuItem>
    <DropdownMenuItem onClick={saveDraft}>Send as draft</DropdownMenuItem>
  </SplitButtonMenu>
</SplitButton>`,
  },
};
