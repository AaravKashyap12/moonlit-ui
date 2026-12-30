import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "window",
  name: "Window",
  kind: "Component",
  purpose: "Things side by side in one room, moved and sized by hand.",
  behaviour:
    "Throw a window and the place it is going to is drawn ahead of it: a side, a corner, the whole room, or just here. Let go when the drawing is right. It can’t end up half out of sight.",
  file: "registry/moonlit/window.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "loose", label: "Loose" },
    { id: "side", label: "Side by side" },
  ],
  checklist: [
    "The landing place comes from the speed and direction of the hand, and is always where it really goes",
    "Beside a window that has one side, it takes exactly what is left",
    "Drag the edge between two windows and both change at once; a double press makes them equal",
    "It thins on the move, so you see what you are about to cover",
    "Pull it off a side and it has its own size again, still under the hand",
    "The room can change size: windows on a side keep it, and loose ones stay in sight",
    "All of it by keyboard, from the title",
    "In a narrow room there are halves, top and bottom, and no quarters",
    "Reduced motion: it goes straight there; the drawing still shows",
  ],
  keys: [
    ["Arrows", "On the title: move it"],
    ["Shift and arrows", "Larger, smaller"],
    ["Alt ← · Alt → · Alt ↓", "To a side, or the bottom half"],
    ["Arrows · Enter", "On the edge between two: move it, or make them equal"],
    ["Enter · Alt ↑", "Fill the room; Enter again to go back"],
  ],
  props: [
    ["WindowRoom", "children", "The room. Give it a size"],
    ["Window", "title, icon, children", "One window"],
    ["defaultPlace", "{ x, y, width, height }", "Where it is to begin with, in px"],
    ["defaultZone", "\"left\" · \"top-right\" · \"full\" …", "Begin on a side or in a corner instead"],
    ["onPlaceChange", "(place) => void", "When it has come to rest"],
    ["onClose", "() => void", "Gives it a cross"],
  ],
  motion: [
    ["Under the hand", "follows it exactly"],
    ["Let go", "a spring with no overshoot, about 460 ms, from the speed it already has"],
    ["Landing place", "slides from one to the next over 340 ms"],
    ["Thinning", "280 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For tools people arrange for a day’s work. For one question, use a Dialog.",
    "Start them where they don’t cover each other.",
    "Keep the places, with onPlaceChange, and put them back next time.",
    "Three to five windows. After that people want tabs.",
  ],
  usage: {
    imports: `import { Window, WindowRoom } from "@/components/moonlit/window";`,
    code: `<WindowRoom className="h-dvh">
  <Window title="Letter" defaultPlace={{ x: 40, y: 40, width: 340, height: 240 }} onClose={close}>
    <Letter />
  </Window>
  <Window title="Tides" defaultPlace={{ x: 0, y: 0, width: 300, height: 220 }} defaultZone="right">
    <Tides />
  </Window>
</WindowRoom>`,
  },
};
