import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "popover",
  name: "Popover",
  kind: "Component",
  purpose: "Edits a few settings in a panel beside the control that opened it.",
  behaviour:
    "A panel often opens over the very thing it changes. So take it by the grip and pull it aside: it stays open while you work, tied to its button by a line. Drop it near the button and it takes its place again.",
  file: "registry/moonlit/popover.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "setup", label: "Settings" },
    { id: "edge", label: "At the edge" },
  ],
  checklist: [
    "With `movable`, a grip at the top pulls it off. It stays inside the window, and a press outside no longer closes it",
    "The grip is a button: the arrow keys move it, Shift moves it further, Home puts it back",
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
    ["← → ↑ ↓", "On the grip: move the panel 16 px, or 64 with Shift"],
    ["Home", "On the grip: put it back by its button"],
    ["Esc", "Close and return focus"],
  ],
  props: [
    ["Popover", "Base UI Popover.Root props", "open, defaultOpen, onOpenChange, modal"],
    ["PopoverTrigger", "Base UI Popover.Trigger props", "render={<Button />} to use your own control"],
    ["PopoverContent", "side?, align?, sideOffset = 10, collisionBoundary?, arrow = true", "Portal, positioner, arrow and panel"],
    ["movable", "boolean on PopoverContent", "Adds the grip"],
    ["defaultMoved", "{ x, y } on PopoverContent", "Opens, then moves this far from its place"],
    ["container", "HTMLElement on PopoverContent", "Where the panel is put, if not at the end of the page"],
    ["PopoverTitle / PopoverDescription", "Base UI props", "Label and describe the panel"],
    ["PopoverClose", "Base UI Popover.Close props", "Closes the panel"],
  ],
  motion: [
    ["Open", "scale .97 → 1 from the arrow's tip and opacity · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Line", "hangs a little and swings as the panel is moved, on a damped spring; still under reduced motion"],
    ["Let go near home", "within 28 px it returns · 620 ms, quick at first"],
    ["Close", "scale .985 and opacity · 220 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Arrow", "follows the trigger along the panel's edge with no lag; fades in 280 ms when it can't aim"],
    ["Keyboard open", "no growth; opacity 80 ms. Escape closes at once"],
    ["Reduced motion", "opacity only · 100 ms"],
  ],
  rules: [
    "Make it movable when it changes something on the page behind it: a drawing, a photograph, a layout. A menu or a short note doesn’t need it.",
    "Use a popover for a few related settings; use a dialog for anything longer or blocking.",
    "Give the panel a PopoverTitle so it has an accessible name.",
    "Inside a scrolling area, pass the area as collisionBoundary so the panel stays in it.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/moonlit/popover";`,
    code: `<Popover>
  <PopoverTrigger render={<Button variant="secondary" size="sm" />}>Bleed 3 mm</PopoverTrigger>
  {/* movable: it can be pulled off the page it changes */}
  <PopoverContent movable className="w-64">
    <PopoverTitle>Bleed</PopoverTitle>
    <PopoverDescription>Extra image past the trim, so nothing white shows.</PopoverDescription>
    {/* fields */}
  </PopoverContent>
</Popover>`,
  },
};
