import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dial",
  name: "Dial",
  kind: "Component",
  purpose: "Turns a value up or down, where the feel matters more than the number.",
  behaviour: "It turns from wherever you take hold of it, so nothing jumps to the pointer. Let go while it is moving and it runs on, slows, and comes to rest on a step.",
  file: "registry/moonlit/dial.tsx",
  deps: [],
  states: [
    { id: "volume", label: "Volume" },
    { id: "desk", label: "Three together" },
    { id: "disabled", label: "Disabled" },
  ],
  checklist: [
    "A real slider to a screen reader: name, value, range and the printed value",
    "Turns by the angle moved, from where it was taken hold of; it never jumps to the pointer",
    "Turned past either end it stops, and comes back only once the hand has",
    "Let go outside the window, it lets go",
    "Only the arc and the mark change as it turns; the page isn't drawn again for each step of the way",
    "A finger turns it without scrolling the page",
    "Reduced motion: it stops where it is let go, and keys move it at once",
  ],
  keys: [
    ["→ ↑", "One step up"],
    ["← ↓", "One step down"],
    ["Shift + arrow · Page Up / Down", "Ten steps, or largeStep"],
    ["Home · End", "Lowest · highest"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "number", "While it turns"],
    ["onValueCommit", "(value) => void", "Once it has come to rest: save here"],
    ["min, max, step, largeStep", "number", "0 to 100 by 1; largeStep is ten steps"],
    ["size", "number = 88", "Width in px"],
    ["label", "ReactNode", "Printed under it. Or pass aria-label"],
    ["format", "(value) => string", "What is printed and read out"],
    ["disabled, name", "", "name adds it to a form"],
  ],
  motion: [
    ["Turning", "none: the mark is where the hand is"],
    ["Let go moving", "runs on from the speed it had, losing it at 5.2 a second, then onto the nearest step"],
    ["Settling", "a spring, stiffness 260 and damping 27, with next to no overshoot"],
    ["Cap", "scale .965 in 90 ms as it is taken hold of; 260 ms back"],
  ],
  rules: [
    "Use it for sound, light, blur or grain: things people set by ear or eye. For an exact number use a Number stepper.",
    "Keep it 64 px or wider, so that a finger can turn it.",
    "Set --moon-dial-ink to give the arc its own colour.",
  ],
  usage: {
    imports: `import { Dial } from "@/components/moonlit/dial";`,
    code: `<Dial
  label="Volume"
  defaultValue={40}
  format={(v) => \`\${v}%\`}
  onValueCommit={save}
/>`,
  },
};
