import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dropdown",
  name: "Dropdown menu",
  kind: "Component",
  purpose: "Actions for one thing, from its button.",
  behaviour:
    "Each row answers where you pressed it. Copy a link and the row itself says “Link copied”. Void an invoice and the row asks first: press again and it’s done. No second dialog, and no message in a far corner.",
  file: "registry/moonlit/dropdown-menu.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "default", label: "Actions" },
    { id: "options", label: "Checks & radios" },
  ],
  checklist: [
    "Arrow keys, Home, End and type-ahead",
    "A row can ask before it acts. Moving to another row withdraws the question, and a double click never counts as a yes",
    "A row can say what happened, or that it failed; both are announced, and the menu waits for them to be read",
    "Every answer has its place from the start, so the menu never changes width",
    "The guide glides for the pointer and snaps for keys",
    "Checks and radio dots stay separate from the highlight",
    "The action runs at once; the menu closes after the keycap press, and a second click never runs it twice",
    "Destructive items in the destructive ink",
    "Submenus open from their row",
  ],
  keys: [
    ["↑ ↓", "Move the guide"],
    ["Enter / Space", "Choose; the keycap presses. Where a row asks first, press again"],
    ["Escape", "Close and return focus"],
  ],
  props: [
    ["align, side, sideOffset", "on DropdownMenuContent", ""],
    ["done", "ReactNode on DropdownMenuItem", "What the row says when the action has run, such as “Copied”"],
    ["confirm", "ReactNode on DropdownMenuItem", "What it asks first, such as “Void INV-2041?”"],
    ["onClick", "() => unknown", "Return a promise and the row waits for it. If it fails, the row says `failed` and the menu stays"],
    ["failed", "ReactNode", "“That didn’t work” by default"],
    ["destructive", "boolean on DropdownMenuItem", ""],
    ["DropdownMenuShortcut", "keys: string[]", "Kbd keycaps that press when the item is chosen; `mod` is ⌘ on Mac, Ctrl elsewhere"],
    ["closeOnClick", "boolean on DropdownMenuItem", "false keeps the menu open"],
  ],
  motion: [
    ["Open", "scale .97 → 1 and a fade from the trigger (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1): readable within 80 ms, then it settles"],
    ["Guide", "360 ms · cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys"],
    ["Answer", "the row rolls up like a strip of paper · 400 ms · cubic-bezier(.2,.8,.12,1); a result stays 950 ms, then the menu closes"],
    ["Check and radio dot", "ink in by opacity · 360 ms; out 220 ms"],
    ["Keycap press", "1 px · 100 ms on pointerdown; held while the menu closes; 260 ms release if cancelled"],
    ["Close", "starts 150 ms after the choice · 220 ms · cubic-bezier(.2,.8,.12,1), scale .985"],
    ["Reduced motion", "opacity only · 100 ms; the guide jumps"],
  ],
  rules: ["Use confirm for something small that is a nuisance to undo. For something that can’t be undone and matters, use Confirm dialog.", "Keep an answer to two or three words. Use done where nothing on the page shows the result; where the page already does, leave it out.", "Group related items and label the groups.", "Show shortcuts with DropdownMenuShortcut.", "Put destructive items last, after a separator."],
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
      Duplicate <DropdownMenuShortcut keys={["mod", "J"]} />
    </DropdownMenuItem>
    {/* the row says so itself, once the promise is kept */}
    <DropdownMenuItem done="Link copied" onClick={() => navigator.clipboard.writeText(location.href)}>
      Copy link
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    {/* and asks first, where that matters */}
    <DropdownMenuItem destructive confirm="Void INV-2041?" done="Voided" onClick={() => fetch("/invoices/2041", { method: "DELETE" })}>
      Void invoice
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`,
  },
};
