import type { Part } from "./types";

export const part: Part = {
  id: "window",
  name: "Window",
  purpose: "Several things open in one room, moved by hand, where nothing ever covers anything.",
  behaviour:
    "Put a window down where another one lies, and that one makes room: it moves over by as little as will do, and goes back if you change your mind. Throw one and the place it’s going to is drawn ahead of it: a side, a corner, the whole room, or just here. Let go when the drawing is right. They’re drawn as papers, with an edge in ink, and the shade of each is a few level lines. The one in your hand is in your live colour, and its shade is further off.",
  file: "registry/moonlit/window.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "loose", label: "Loose" },
    { id: "side", label: "Side by side" },
  ],
  checklist: [
    "The landing place comes from the speed and direction of the hand, and is always where it really goes",
    "Beside a window that has one side, it takes exactly what is left",
    "Drag the edge between two windows and both change at once; a double press makes them equal",
    "Nothing covers anything. What is in the way moves over before yours arrives, or gets smaller if there’s no room to move",
    "A side is shared, top and bottom, if that’s the only way for all of them to have a place",
    "One that was made smaller is its own size again as soon as there’s room",
    "Pull it off a side and it has its own size again, still under the hand",
    "The room can change size: windows on a side keep it, and loose ones stay in sight",
    "All of it by keyboard, from the title",
    "In a narrow room they stand one under another, and change places",
    "If there are more than there’s room for, they lie on one another as they do elsewhere",
    "Reduced motion: they go straight there; the drawing still shows",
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
    ["overlap", "boolean", "On WindowRoom: they may cover each other, as windows do elsewhere"],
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
    ["The others", "the same spring, from the moment the drawing comes near them"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For tools people arrange for a day’s work. For one question, use a Dialog.",
    "Start them where they’d like to be. If that’s on one another, they’ll make room.",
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
