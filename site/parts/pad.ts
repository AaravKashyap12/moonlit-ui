import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "pad",
  name: "XY pad",
  kind: "Component",
  purpose: "Sets two numbers in one drag, on a map of what each place would give.",
  behaviour:
    "The pad is filled with samples, each drawn with the two numbers of its own place. You see every result at once, press the one you like, and then drag to find the exact spot between.",
  file: "registry/moonlit/xy-pad.tsx",
  deps: [],
  states: [
    { id: "shadow", label: "A shadow" },
    { id: "letter", label: "A letter" },
    { id: "button", label: "A button" },
  ],
  checklist: [
    "You draw the sample: anything that two numbers make",
    "Press a sample for exactly its numbers. Drag for anything between",
    "Samples by the puck stand aside for it",
    "Fewer samples on a phone, each as large as ever",
    "Underneath it is two sliders, each with its name, for keyboards and screen readers",
    "All four arrow keys work from either slider",
    "Reduced motion: it is simply there",
  ],
  keys: [
    ["← →", "The one that goes across"],
    ["↑ ↓", "The one that goes up"],
    ["Shift with an arrow", "Ten steps"],
  ],
  props: [
    ["x, y", "{ label, min, max, step, unit }", "Required. Across from the left, up from the bottom"],
    ["sample", "(x, y) => ReactNode", "Required. Draws the result, about 40 px across"],
    ["value, defaultValue, onValueChange", "{ x, y }", "The two numbers"],
    ["onValueCommit", "(value) => void", "When it is let go"],
    ["across, up", "number = 7, 5", "How many samples, at the most"],
    ["label", "string", "Read out for the whole"],
  ],
  motion: [
    ["A press", "sends the puck there in 340 ms, and the samples close up behind it"],
    ["A drag", "is under the hand at once"],
  ],
  rules: [
    "Keep sample the same function from one drawing to the next, so that the map is drawn once.",
    "Use it when the two numbers change one another’s effect. If not, two sliders are clearer.",
    "Show the real thing at its real size beside it.",
  ],
  usage: {
    imports: `import { XYPad } from "@/components/moonlit/xy-pad";`,
    code: `const card = (x: number, y: number) => (
  <i style={{ width: 28, height: 20, borderRadius: 5, background: "#fff", boxShadow: \`0 \${x}px \${y}px rgb(0 0 0 / .25)\` }} />
);

<XYPad
  x={{ label: "Height", min: 0, max: 16, unit: "px" }}
  y={{ label: "Softness", min: 0, max: 24, unit: "px" }}
  sample={card}
  onValueChange={({ x, y }) => setShadow(x, y)}
/>`,
  },
};
