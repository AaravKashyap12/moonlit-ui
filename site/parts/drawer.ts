import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "drawer",
  name: "Drawer",
  kind: "Component",
  purpose: "Opens a record beside the page without leaving it.",
  behaviour:
    "A physical sheet: it follows the drag with its real speed, settles on a spring, and the page behind steps back with it. On a phone it rests half-open first.",
  file: "registry/moonlit/drawer.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  wide: true,
  states: [
    { id: "side", label: "Side sheet" },
    { id: "phone", label: "Phone, peek" },
  ],
  checklist: [
    "Side sheet on wide screens, bottom sheet under 640 px",
    "On a phone it opens half-way; drag, scroll, the grabber or tabbing below the fold opens it fully",
    "Follows the finger 1:1, rubber-bands past its rest, and can be caught mid-flight",
    "A flick dismisses on speed alone (over 0.11 px/ms), not only on distance",
    "A fast scroll never dismisses it: a pull from the top waits until the scroll has rested 100 ms",
    "Labelled Close button, Escape and outside press; focus moves in and returns to the trigger",
    "The page behind and the dim are tied to the sheet’s position, so they track a drag exactly",
    "Reduced motion: the sheet fades, the page does not move; dragging still tracks",
  ],
  keys: [
    ["Esc", "Close"],
    ["Tab", "Move within the sheet (focus stays inside)"],
    ["↑ ↓ on the grabber", "Expand or collapse the bottom sheet"],
  ],
  props: [
    ["Drawer", "open, defaultOpen, onOpenChange, modal", "Base UI Dialog.Root"],
    ["DrawerStage", "motion.div props", "Wrap the page; it steps back with the sheet"],
    ["DrawerTrigger / DrawerClose", "Base UI Dialog.Trigger / Close props", "Several triggers can share one drawer"],
    ["DrawerContent", "title, description, footer", "The header and pinned footer"],
    ["DrawerContent side", "\"auto\" | \"right\" | \"left\" | \"bottom\"", "auto: right on wide screens, bottom on phones"],
    ["DrawerContent detents", "number[]", "Bottom-sheet rests as fractions of the height. Default [0.5, 0.94]"],
    ["DrawerContent container", "HTMLElement", "Render inside an element instead of the page"],
  ],
  motion: [
    ["Open", "spring, no bounce · side 460 ms, bottom 520 ms visual duration · from its own edge"],
    ["Close (button, Esc, outside)", "spring, no bounce, 320 ms, from whatever speed the sheet has; past the edge it is gone"],
    ["Drag", "1:1 with the pointer; past the rest, friction rises toward a 64 px limit"],
    ["Release", "spring { duration 0.5, bounce 0.2 } seeded with the pointer’s velocity; nearest rest after 200 ms of coast"],
    ["Flick out", "spring, no bounce, 280 ms, keeps the release velocity"],
    ["Page behind", "scale 1 → .97 (side) or .945 and 10 px down (bottom), linked to the sheet’s position"],
    ["Dim", "linked to position; 72% at the peek, full when expanded"],
    ["Between rests", "grabber, keys or scroll: spring, no bounce, 420 ms"],
    ["Close button", "tint in 280 ms, out 440 ms; press scale .96 on pointerdown in 160 ms, out 260 ms"],
    ["Reduced motion", "opacity 120 ms, no travel, no step back"],
  ],
  rules: [
    "Use a drawer to inspect or edit one record beside its list; use a dialog for a decision that must interrupt.",
    "Wrap the page in DrawerStage only once, at the top of the layout.",
    "Keep the essential action in the footer so it is reachable at the peek.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { Drawer, DrawerContent, DrawerStage, DrawerTrigger } from "@/components/moonlit/drawer";`,
    code: `<Drawer>
  <DrawerStage>
    <DrawerTrigger render={<Button variant="secondary" />}>Open INV-2041</DrawerTrigger>
  </DrawerStage>
  <DrawerContent
    title="Northfield Studio"
    description="Due 14 Dec"
    footer={<Button size="sm">Mark as paid</Button>}
  >
    <p>3 line items · £4,800.00</p>
  </DrawerContent>
</Drawer>`,
  },
};
