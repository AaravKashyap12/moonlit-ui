import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "popover",
  name: "Popover",
  kind: "Component",
  purpose: "Edits a few settings in a panel beside the control that opened it.",
  behaviour:
    "The panel grows out of its trigger from the arrow's tip. When an edge pushes the panel aside, the arrow slides along its edge to stay aimed at the trigger.",
  file: "registry/moonlit/popover.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "setup", label: "Settings" },
    { id: "edge", label: "At the edge" },
  ],
  checklist: [
    "Grows from Base UI's --transform-origin, which sits at the arrow's tip",
    "Shifted by a boundary, the arrow follows the trigger frame for frame; it fades if the trigger is past the corner",
    "Keep it inside any element with collisionBoundary; it hides when its trigger scrolls out of view",
    "Focus moves into the panel and returns to the trigger on close",
    "Escape and an outside press dismiss it",
    "Opened from the keyboard it appears at once; Escape closes at once",
    "Reopening mid-close reverses from where it is",
    "Reduced motion: opacity only",
  ],
  keys: [
    ["Enter / Space", "Open from the trigger"],
    ["Tab", "Move through the panel"],
    ["Esc", "Close and return focus"],
  ],
  props: [
    ["Popover", "Base UI Popover.Root props", "open, defaultOpen, onOpenChange, modal"],
    ["PopoverTrigger", "Base UI Popover.Trigger props", "render={<Button />} to use your own control"],
    ["PopoverContent", "side?, align?, sideOffset = 10, collisionBoundary?, arrow = true", "Portal, positioner, arrow and panel"],
    ["PopoverTitle / PopoverDescription", "Base UI props", "Label and describe the panel"],
    ["PopoverClose", "Base UI Popover.Close props", "Closes the panel"],
  ],
  motion: [
    ["Open", "scale .97 → 1 from the arrow's tip and opacity · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Close", "scale .985 and opacity · 220 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Arrow", "follows the trigger along the panel's edge with no lag; fades in 280 ms when it can't aim"],
    ["Keyboard open", "no growth; opacity 80 ms. Escape closes at once"],
    ["Reduced motion", "opacity only · 100 ms"],
  ],
  rules: [
    "Use a popover for a few related settings; use a dialog for anything longer or blocking.",
    "Give the panel a PopoverTitle so it has an accessible name.",
    "Inside a scrolling area, pass the area as collisionBoundary so the panel stays in it.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/moonlit/popover";`,
    code: `<Popover>
  <PopoverTrigger render={<Button variant="secondary" size="sm" />}>Bleed 3 mm</PopoverTrigger>
  <PopoverContent className="w-64">
    <PopoverTitle>Bleed</PopoverTitle>
    <PopoverDescription>Extra image past the trim, so nothing white shows.</PopoverDescription>
    {/* fields */}
  </PopoverContent>
</Popover>`,
  },
};
