import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "context-menu",
  name: "Context menu",
  kind: "Component",
  purpose: "Actions for the thing under the pointer.",
  behaviour:
    "It remembers. Duplicate one file, and when you right-click the next, Duplicate is already under the pointer: one more click does it, or Enter. Rows can ask first and answer in place, as in Dropdown menu.",
  file: "registry/moonlit/context-menu.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [{ id: "default", label: "Proofs list" }],
  checklist: [
    "Right-click, long press, or the visible ⋯ button opens the same menu",
    "With `remember`, the last choice opens under the pointer and is highlighted. Near the edge of the window it goes as close as it can",
    "A destructive row is never put under the pointer, and letting go of the right button there never chooses it",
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
    ["Enter", "Choose; the keycaps press. Straight after a right-click, repeat the last choice"],
    ["Esc", "Close and return focus"],
  ],
  props: [
    ["ContextMenuTrigger", "div", "The area that opens the menu"],
    ["ContextMenuOverflowTrigger", "button", "Visible ⋯ that opens it under itself; give it an aria-label"],
    ["remember", "string on ContextMenu", "Opens with the last choice under the pointer. Give menus that share it the same name, such as “files”"],
    ["done, failed, confirm", "ReactNode on ContextMenuItem", "The row answers in place, as in Dropdown menu"],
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
    "Use remember where people do the same thing to several items in a row: files, layers, messages. Leave it off a menu that is opened once in a while.",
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
    code: `<ContextMenu remember="files">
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
