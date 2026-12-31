import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "switch",
  name: "Switch",
  kind: "Component",
  purpose: "Turns a setting on or off, taking effect at once.",
  behaviour: "A lever: the paper block stretches toward where it is going while pressed, then slides to the far stop as the track inks in.",
  file: "registry/moonlit/switch.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "settings", label: "Settings" },
    { id: "states", label: "States" },
  ],
  checklist: [
    "On and off read without colour: the thumb’s position and an inked track",
    "Label click and Space toggle",
    "Re-toggling mid-throw reverses from where the thumb is",
    "Two sizes; disabled",
    "44 px hit area on touch",
    "Reduced motion: the thumb jumps; the ink fades 100 ms",
  ],
  keys: [["Space", "Toggle"]],
  props: [
    ["Switch", "Base UI Switch.Root props", "checked, defaultChecked, onCheckedChange, disabled"],
    ["size", "sm · md", "md is 40 × 22 px, sm is 32 × 18 px"],
  ],
  motion: [
    ["Press", "thumb stretches 3 px toward the far stop on pointerdown (scale, transform only) · 160 ms"],
    ["Pressed depth", "with the stretch, the block sets 1 px deeper and its contact shadow fades out · 70 ms; back 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Slide", "to the far stop · 360 ms · cubic-bezier(.2,.8,.12,1); 90 ms from the keyboard; reverses mid-way"],
    ["Track ink", "fill by opacity, with the slide · 360 ms"],
  ],
  rules: [
    "A switch takes effect at once; a checkbox waits for Save.",
    "Label the setting, not the state: “Payment reminders”, not “Turn on reminders”.",
  ],
  usage: {
    imports: `import { Switch } from "@/components/moonlit/switch";`,
    code: `<label className="flex items-center justify-between gap-6">
  Payment reminders
  <Switch defaultChecked />
</label>`,
  },
};
