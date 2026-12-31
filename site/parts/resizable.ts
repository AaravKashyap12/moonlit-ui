import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "resizable",
  name: "Resizable",
  kind: "Component",
  purpose: "Lets people share space between two or three panels.",
  behaviour: "A ruled seam with a wide invisible grip: the panels follow the pointer 1:1 and stop at their limits, and the rule thickens a hair while it is held.",
  file: "registry/moonlit/resizable.tsx",
  deps: [],
  states: [
    { id: "editor", label: "Three panels" },
    { id: "stacked", label: "Stacked" },
  ],
  checklist: [
    "A hairline seam with a 13 px invisible grip, 23 px on touch",
    "Only the two panels beside a seam change; each stops at its minimum and maximum",
    "The seam is a separator with its value: arrows step 5 %, Shift 1 %",
    "Home and End go to the limits; Enter or a double-click restores the default sizes",
    "Side by side or stacked; the demo stacks below 640 px",
    "No text is selected and the cursor holds while dragging",
    "Reduced motion: the rule changes at once",
  ],
  keys: [
    ["← → (↑ ↓ when stacked)", "Move the seam 5 %"],
    ["Shift + arrows", "Move it 1 %"],
    ["Home / End", "Smallest or largest the panel before it can be"],
    ["Enter", "Restore the default sizes"],
  ],
  props: [
    ["ResizablePanelGroup", "direction, onLayout", "horizontal or vertical; onLayout gets every size in % after a change"],
    ["ResizablePanel", "defaultSize, minSize, maxSize, id", "Percent of the group; minSize defaults to 10"],
    ["ResizableHandle", "aria-label", "Name it after the panel before it, e.g. “Resize sidebar”"],
  ],
  motion: [
    ["Rule on hover", "1 → 2 px (scale) and darker ink · 280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1)"],
    ["Rule held", "2 px and darker still from pointerdown · 100 ms · cubic-bezier(.23,1,.32,1)"],
    ["Panels", "follow the pointer 1:1; keys move them at once; nothing glides"],
    ["Reduced motion", "the rule’s ink fades in 100 ms; no other change"],
  ],
  rules: [
    "Panels and seams must be direct children of the group, in order.",
    "Set a minSize on every panel so its content never crushes.",
    "Give long content its own scroll inside the panel; panels clip.",
  ],
  usage: {
    imports: `import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/moonlit/resizable";`,
    code: `<ResizablePanelGroup direction="horizontal" className="h-[400px]">
  <ResizablePanel defaultSize={25} minSize={15} maxSize={40}>
    Pages
  </ResizablePanel>
  <ResizableHandle aria-label="Resize pages" />
  <ResizablePanel defaultSize={75} minSize={40}>
    Spread
  </ResizablePanel>
</ResizablePanelGroup>`,
  },
};
