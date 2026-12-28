import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "checkbox",
  name: "Checkbox",
  kind: "Component",
  purpose: "Turns an option on or off, or marks a task done.",
  behaviour: "A ledger tick written with a pen: a short stroke into the elbow, then a long stroke that thins as the pen lifts. Tasks are crossed out with a hand line.",
  file: "registry/moonlit/checkbox.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "settings", label: "Settings" },
    { id: "tasks", label: "Tasks" },
    { id: "states", label: "States" },
  ],
  checklist: [
    "Indeterminate parent with child options",
    "Label click toggles; Space toggles",
    "Task label stays readable when crossed out (AA)",
    "Strike follows wrapped lines, one after another",
    "Disabled and invalid",
    "44 px hit area on touch",
    "Reduced motion: marks appear without drawing",
  ],
  keys: [["Space", "Toggle"]],
  props: [
    ["Checkbox", "Base UI Checkbox.Root props", "checked, defaultChecked, indeterminate, disabled"],
    ["CheckboxItem", "Checkbox props + children", "Checkbox with its label"],
    ["variant", "default · task (CheckboxItem)", "task crosses the label out"],
  ],
  motion: [
    ["Ledger tick", "short then long stroke, mask stroke-dashoffset 1 → 0 · 360 ms · cubic-bezier(.4,.1,.12,1), the short stroke within the first 80; a transition, so ticking again mid-fade picks up where the pen was"],
    ["Press", "box scale .95 on pointerdown · 160 ms; release 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Indeterminate dash", "draws in 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Untick", "fades in 220 ms"],
    ["Task strike", "left to right · 640 ms across all lines · cubic-bezier(.5,0,.12,1), so it ends after the tick; label to muted in 440 ms"],
  ],
  rules: [
    "A checkbox waits for Save; use a switch for settings that apply at once.",
    "Use the task variant only for work that gets done, never for settings.",
  ],
  usage: {
    imports: `import { Checkbox, CheckboxItem } from "@/components/moonlit/checkbox";`,
    code: `<CheckboxItem defaultChecked>Attach the invoice as a PDF</CheckboxItem>
<CheckboxItem variant="task">Chase INV-2039</CheckboxItem>
<label className="flex items-center gap-2">
  <Checkbox /> Copy me on every send
</label>`,
  },
};
