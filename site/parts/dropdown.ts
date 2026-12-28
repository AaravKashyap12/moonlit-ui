import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dropdown",
  name: "Dropdown menu",
  kind: "Component",
  purpose: "Actions from a trigger.",
  behaviour: "A 2 px ink rule in the margin marks the highlighted row, and a chosen item presses its keycap before the menu closes.",
  file: "registry/moonlit/dropdown-menu.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "default", label: "Actions" },
    { id: "options", label: "Checks & radios" },
  ],
  checklist: [
    "Arrow keys, Home, End and type-ahead",
    "The guide glides for the pointer and snaps for keys",
    "Checks and radio dots stay separate from the highlight",
    "The action runs at once; the menu closes after the keycap press, and a second click never runs it twice",
    "Destructive items in the destructive ink",
    "Submenus open from their row",
  ],
  keys: [
    ["↑ ↓", "Move the guide"],
    ["Enter / Space", "Choose; the keycap presses"],
    ["Escape", "Close and return focus"],
  ],
  props: [
    ["align, side, sideOffset", "on DropdownMenuContent", ""],
    ["destructive", "boolean on DropdownMenuItem", ""],
    ["DropdownMenuShortcut", "keys: string[]", "Kbd keycaps that press when the item is chosen; `mod` is ⌘ on Mac, Ctrl elsewhere"],
    ["closeOnClick", "boolean on DropdownMenuItem", "false keeps the menu open"],
  ],
  motion: [
    ["Open", "scale .97 → 1 and a fade from the trigger (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1): readable within 80 ms, then it settles"],
    ["Guide", "360 ms · cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys"],
    ["Check and radio dot", "ink in by opacity · 360 ms; out 220 ms"],
    ["Keycap press", "1 px · 100 ms on pointerdown; held while the menu closes; 260 ms release if cancelled"],
    ["Close", "starts 150 ms after the choice · 220 ms · cubic-bezier(.2,.8,.12,1), scale .985"],
    ["Reduced motion", "opacity only · 100 ms; the guide jumps"],
  ],
  rules: ["Group related items and label the groups.", "Show shortcuts with DropdownMenuShortcut.", "Put destructive items last, after a separator."],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/moonlit/dropdown-menu";`,
    code: `<DropdownMenu>
  <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>Actions</DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem>
      Send reminder <DropdownMenuShortcut keys={["R"]} />
    </DropdownMenuItem>
    <DropdownMenuItem>
      Download PDF <DropdownMenuShortcut keys={["mod", "D"]} />
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem destructive>Void invoice</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`,
  },
};
