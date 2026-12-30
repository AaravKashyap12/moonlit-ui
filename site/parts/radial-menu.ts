import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "radial-menu",
  name: "Radial menu",
  kind: "Component",
  purpose: "Puts up to eight tools round the pointer, where the hand can learn them.",
  behaviour:
    "Hold and a ring opens; move towards a tool and let go. Once you know the way, press and flick, and the ring never opens. Either way a stroke of ink says what it did.",
  file: "registry/moonlit/radial-menu.tsx",
  deps: [],
  wide: true,
  states: [
    { id: "board", label: "On a drawing" },
    { id: "open", label: "Open" },
  ],
  checklist: [
    "Only the direction counts, so there is nothing to aim at",
    "The ring opens for somebody who stops to think, and not for somebody who is on the way",
    "The slow way leaves the same stroke as the quick one, so using it teaches it",
    "Right button, or press and hold with any pointer; a press that moves at once still belongs to what is under it",
    "A plain right click leaves the ring open to be clicked",
    "Near an edge the ring moves in so it can be seen whole; the direction still counts from the press",
    "By keyboard: the menu key or Shift F10, arrows round the ring, 1 to 8 straight to one, Escape to leave",
    "What it did is said aloud",
  ],
  keys: [
    ["Menu · Shift F10", "Open in the middle"],
    ["← → ↑ ↓", "Round the ring"],
    ["1 to 8", "Straight to one, from the top and clockwise"],
    ["Enter · Space", "Do it"],
    ["Esc", "Leave"],
  ],
  props: [
    ["label", "string", "Names the menu"],
    ["items", "{ id, label, icon, onSelect, disabled, active }[]", "Four to eight, from the top and clockwise"],
    ["onSelect", "(id) => void", "One of them was chosen"],
    ["open, onOpenChange", "boolean", "Open it in the middle, from a button elsewhere"],
    ["hold", "number = 230", "How long before the ring opens, in ms"],
    ["children", "ReactNode", "What it works on"],
  ],
  motion: [
    ["Ring", "opens from the press over 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Choice", "turns blue at once, with the hand"],
    ["Stroke and name", "stay for about 0.8 s, then fade"],
    ["Reduced motion", "the ring is simply there"],
  ],
  rules: [
    "Never change the order: the hand remembers it. Turn things off instead of taking them away.",
    "Put opposites opposite: undo left, redo right.",
    "Give the same tools a place people can see as well; not everybody will find this one.",
    "Leave out anything that can’t be undone.",
  ],
  usage: {
    imports: `import { Eraser, PenLine, Redo2, Undo2 } from "lucide-react";
import { RadialMenu } from "@/components/moonlit/radial-menu";`,
    code: `<RadialMenu
  label="Drawing tools"
  items={[
    { id: "pen", label: "Pen", icon: <PenLine />, active: tool === "pen" },
    { id: "redo", label: "Redo", icon: <Redo2 />, disabled: !canRedo },
    { id: "rubber", label: "Rubber", icon: <Eraser />, active: tool === "rubber" },
    { id: "undo", label: "Undo", icon: <Undo2 />, disabled: !canUndo },
  ]}
  onSelect={use}
>
  <Canvas />
</RadialMenu>`,
  },
};
