import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "bottom-sheet",
  name: "Bottom sheet",
  kind: "Component",
  purpose: "Shares the screen with a map, a picture or a player, and comes to rest at the stops you name.",
  behaviour:
    "Pull it up and what is behind moves into the room that is left, so the part that matters is never covered. The sheet and its contents are one scroll, with no join between them.",
  file: "registry/moonlit/bottom-sheet.tsx",
  deps: [],
  states: [
    { id: "low", label: "Lowest" },
    { id: "half", label: "Half" },
    { id: "full", label: "Highest" },
  ],
  checklist: [
    "What matters behind it stays in the middle of the room left, frame by frame, under the finger",
    "One native scroll carries the sheet and then its contents, so it has the phone’s own weight and can be caught at any moment",
    "It is part of the screen, not a dialog: the map above can still be used, and nothing is dimmed",
    "The grip is a slider with named stops: “Steps”, not “1 of 3”",
    "Tab into something below the fold and the sheet comes up to show it",
    "With a mouse, drag its heading; let go and it carries on at your speed to the nearest stop",
    "Two variables, --moon-sheet-cover and --moon-sheet-up, let your own things follow it too",
    "Reduced motion: it goes straight to each stop",
  ],
  keys: [
    ["↑ ↓", "On the grip: one stop up or down"],
    ["Home · End", "Lowest · highest"],
    ["Enter", "Up a stop, and from the highest back down"],
  ],
  props: [
    ["SheetStage", "children", "The screen they share. Give it a height"],
    ["SheetRoom", "focus, top = 0, pad = 28, scale = [0.45, 1.5]", "What is behind, and the part of it to keep in view, in px of its own contents"],
    ["BottomSheet", "label, heading, children", "The heading is always in sight; the rest follows"],
    ["stops", "{ at, label }[]", "Where it rests: px, or a share of the height up to 1"],
    ["stop, defaultStop, onStopChange", "number", "Which stop it is at, from 0"],
  ],
  motion: [
    ["Under a finger", "the browser’s own scroll, with its own momentum"],
    ["Button, keys, after a mouse", "a spring with no overshoot, about 480 ms, from the speed it already has"],
    ["Behind", "follows the sheet exactly; a new focus glides in over about 600 ms"],
    ["Reduced motion", "straight there"],
  ],
  rules: [
    "Put the answer in the heading (“14 min”) so the lowest stop is already useful.",
    "Two or three stops. More are hard to find by hand.",
    "To ask something and go away again, use a Drawer or a Dialog; this one stays.",
    "Name stops for what they show.",
  ],
  usage: {
    imports: `import { BottomSheet, SheetRoom, SheetStage } from "@/components/moonlit/bottom-sheet";`,
    code: `<SheetStage className="h-dvh">
  <SheetRoom focus={{ x: 120, y: 80, width: 400, height: 300 }} top={64}>
    <Map width={900} height={980} />
  </SheetRoom>
  <BottomSheet
    label="Walk to the printworks"
    stops={[
      { at: 104, label: "Time" },
      { at: 0.5, label: "Steps" },
      { at: 0.9, label: "Everything" },
    ]}
    heading={<h2>14 min</h2>}
  >
    <Steps />
  </BottomSheet>
</SheetStage>`,
  },
};
