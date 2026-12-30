import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "canvas",
  name: "Canvas",
  kind: "Component",
  purpose: "A sheet larger than the screen, to move about on and look at closely or from far off.",
  behaviour:
    "Whatever is out of sight keeps its name at the edge of the screen, on the side it lies, with an arrow and how far. Press it and you are taken there. You can’t get lost.",
  file: "registry/moonlit/canvas.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "start", label: "At the cover" },
    { id: "lost", label: "Looking at nothing" },
  ],
  checklist: [
    "Even on an empty stretch of the sheet you can see which way everything is",
    "Things that lie the same way share one name, and pressing it shows them all",
    "A wheel moves, ⌘ or Ctrl with it changes the size, round the pointer; two fingers do both",
    "Let go while moving and it slides on a little",
    "Buttons for smaller, larger, full size and everything",
    "Tab into something out of sight and the sheet goes to it",
    "Buttons, links and fields on the sheet work as usual; they don’t drag it",
    "Reduced motion: it goes straight there",
  ],
  keys: [
    ["Arrows", "Move the sheet"],
    ["+ −", "Larger, smaller"],
    ["0", "Show everything"],
    ["Tab", "What is on the sheet, then the names at the edge"],
  ],
  props: [
    ["Canvas", "label, children", "The sheet. Give it a height"],
    ["defaultView", "{ x, y, zoom }", "What is in the middle to begin with. Without it, everything is shown"],
    ["controls", "boolean = true", "The buttons for size"],
    ["CanvasItem", "id, label, x, y, children", "One thing: its name at the edge, and where its top left corner is"],
    ["data-canvas-hold", "attribute", "On something of yours that is dragged itself, so that it doesn’t drag the sheet"],
  ],
  motion: [
    ["Under the hand, and the wheel", "exactly"],
    ["To a name", "closes in on it in about 0.6 s"],
    ["Slide", "about 0.7 s, from the speed it had"],
    ["Names", "move along the edge with the sheet"],
    ["Reduced motion", "straight there"],
  ],
  rules: [
    "Name things for what they are: “What it costs”, not “Frame 12”.",
    "Name groups rather than every small thing; twenty names is a lot of edge.",
    "Start on what matters, not in the middle of nowhere.",
    "Keep where each person was, and put them back there.",
  ],
  usage: {
    imports: `import { Canvas, CanvasItem } from "@/components/moonlit/canvas";`,
    code: `<Canvas label="Plan for the book" className="h-dvh">
  <CanvasItem id="cover" label="Cover" x={0} y={0}>
    <img src="/cover.webp" alt="" width={280} />
  </CanvasItem>
  <CanvasItem id="costs" label="What it costs" x={900} y={-200}>
    <Costs />
  </CanvasItem>
</Canvas>`,
  },
};
