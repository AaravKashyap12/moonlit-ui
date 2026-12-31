import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "compare",
  name: "Image comparison",
  kind: "Component",
  purpose: "Checks an edit, a retouch or a proof against the original.",
  behaviour: "A hairline splits two registered pictures; it tracks the pointer 1:1, settles on a spring with the speed it was let go at, and the corner captions fade as it passes.",
  file: "registry/moonlit/image-compare.tsx",
  deps: ["motion"],
  states: [
    { id: "restoration", label: "Restoration" },
    { id: "detail", label: "Detail" },
  ],
  checklist: [
    "The divider is a role=slider with value, range and “62% before, 38% after”",
    "Drag anywhere; a press on the picture glides the line there, then tracks 1:1",
    "Rubber-bands past the edges instead of stopping dead",
    "On touch, a vertical swipe still scrolls the page",
    "Double-click the handle to spring back to 50%",
    "Captions fade as the line reaches them, or once their side shows under 12%; they give way 4 px at most; small marks at the top and bottom show 50% during a drag",
    "The captions are decorative: the slider’s value text names both sides at every position",
    "The reveal is transform-only; both pictures must share one geometry",
    "Reduced motion: the line jumps, the grip does not scale",
  ],
  keys: [
    ["← →", "Move 1%"],
    ["Shift + ← →", "Move 10%"],
    ["Page Up / Down", "Move 10%"],
    ["Home / End", "All after / all before"],
  ],
  props: [
    ["before, after", "ReactNode", "Two pictures with the same geometry and their own alt text"],
    ["position / defaultPosition", "number = 50", "Percent from the left"],
    ["onPositionChange", "(position) => void", "Whole percents while dragging, exact on release"],
    ["labels", "[string, string] | false", "Corner captions; default Before, After"],
    ["label", "string", "Accessible name of the divider"],
    ["aspectRatio", "string = “3 / 2”", ""],
  ],
  motion: [
    ["Drag", "1:1 with the pointer, no easing; rubber band up to 10 px past an edge"],
    ["Release", "spring k300 c35 (~450 ms, no overshoot), seeded with the release velocity"],
    ["Press on the picture", "line glides to the finger on the same spring, then tracks"],
    ["Keys", "spring k1500 c78 (~150 ms, critically damped); a 90 px/s knock at a limit"],
    ["Double-click home", "spring k130 c23 (~700 ms, no overshoot)"],
    ["Grip", "pointerdown: scale .94 in 120 ms ease-out, chevrons part 2 px; release: spring 360 ms, bounce .12"],
    ["Captions", "opacity follows the line over the last 28 px, and the side’s share from 12% down to 4%; as they fade they give way up to 4 px toward their own edge (none under reduced motion)"],
  ],
  rules: [
    "Both pictures must be the same crop and size, or the comparison misleads.",
    "Name what changed in a caption next to the frame; the labels say only which side is which.",
  ],
  usage: {
    imports: `import { ImageCompare } from "@/components/moonlit/image-compare";`,
    code: `<ImageCompare
  label="Restoration divider"
  before={<img src="/plates/14-scan.jpg" alt="Boathouse at night, the scan as received" />}
  after={<img src="/plates/14-restored.jpg" alt="Boathouse at night, restored" />}
/>`,
  },
};
