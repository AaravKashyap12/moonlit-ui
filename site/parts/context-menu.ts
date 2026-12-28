import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "context-menu",
  name: "Context menu",
  kind: "Component",
  purpose: "Actions for the thing under the pointer.",
  behaviour: "The dropdown's paper card grows from the point you clicked, a 2 px guide marks the row, and a chosen item presses its keycaps before the menu lets go.",
  file: "registry/moonlit/context-menu.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [{ id: "default", label: "Proofs list" }],
  checklist: [
    "Right-click, long press, or the visible ⋯ button opens the same menu",
    "Grows from the pointer; from the ⋯ button it opens under the button",
    "Arrow keys, Home, End and type-ahead; focus returns on close",
    "Shortcuts print as Kbd keycaps and press when the item is chosen",
    "The action runs at once; the menu closes 150 ms later and never runs it twice",
    "Destructive items in the destructive ink",
  ],
  keys: [
    ["Shift F10 / Menu key", "Open on the focused area"],
    ["Enter / Space", "On ⋯: open the menu"],
    ["↑ ↓", "Move the guide"],
    ["Enter", "Choose; the keycaps press"],
    ["Esc", "Close and return focus"],
  ],
  props: [
    ["ContextMenuTrigger", "div", "The area that opens the menu"],
    ["ContextMenuOverflowTrigger", "button", "Visible ⋯ that opens it under itself; give it an aria-label"],
    ["destructive", "boolean on ContextMenuItem", ""],
    ["ContextMenuShortcut", "keys: string[]", "Kbd keycaps; `mod` is ⌘ on Mac, Ctrl elsewhere"],
  ],
  motion: [
    ["Open", "scale .97 → 1 and a fade from the pointer (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Guide", "360 ms · cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys"],
    ["Keycaps", "down 1.5 px in 60 ms on pointerdown or choice; held while the menu closes"],
    ["Close", "starts 150 ms after the choice · 220 ms · cubic-bezier(.2,.8,.12,1), scale .985"],
    ["⋯ button", "tint in 280 ms, out 440 ms; press scale .97 in 160 ms, out 260 ms"],
  ],
  rules: [
    "Always pair a context menu with a visible ⋯ button; right-click alone hides the actions.",
    "Keep it to one short list; put the destructive item last, after a separator.",
    "Show a shortcut only if it really works elsewhere in the app.",
  ],
  usage: {
    imports: `import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuOverflowTrigger,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/moonlit/context-menu";`,
    code: `<ContextMenu>
  <ContextMenuTrigger className="flex items-center gap-3 p-3">
    Spring catalogue
    <ContextMenuOverflowTrigger aria-label="Actions for Spring catalogue" className="ml-auto" />
  </ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem>
      Duplicate <ContextMenuShortcut keys={["mod", "D"]} />
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem destructive>Move to bin</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,
  },
};
