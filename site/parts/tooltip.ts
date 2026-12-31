import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tooltip",
  name: "Tooltip",
  kind: "Component",
  purpose: "Names an icon-only control and its shortcut.",
  behaviour:
    "It unfolds from the edge nearest its trigger. In a toolbar there is only one: it glides from button to button and its label crossfades, instead of closing and reopening.",
  file: "registry/moonlit/tooltip.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "toolbar", label: "Toolbar" },
    { id: "rail", label: "Side rail" },
  ],
  checklist: [
    "One shared tooltip per toolbar: after the first, neighbours open at once and it glides there",
    "Unfolds from the side that faces the trigger, using Base UI’s --transform-origin",
    "Shortcut keycaps inside the slip",
    "Opens at once on keyboard focus; arrow keys move along the toolbar and the tip follows without gliding",
    "Escape dismisses it",
    "Hover waits 500 ms for intent; for 400 ms after one closes, the next opens at once",
    "Every button keeps its own aria-label; the tooltip is for sighted users",
    "Hidden on touch, where there is no hover",
  ],
  keys: [
    ["Tab", "Focus the toolbar; the tip opens at once"],
    ["← → (↑ ↓ in a rail)", "Move between buttons"],
    ["Esc", "Dismiss"],
  ],
  props: [
    ["Tooltip", "label, keys?, side?, delay?", "Wraps one trigger element"],
    ["TooltipToolbar", "side?, orientation?", "Base UI Toolbar.Root; its buttons share one tooltip"],
    ["TooltipToolbarButton", "label, keys?, pressed?", "The label is the accessible name and the tip"],
    ["TooltipProvider", "delay = 500, timeout = 400", "Put once near the root"],
    ["TooltipKeys", "keys: string[]", "Keycaps, if you compose your own content"],
  ],
  motion: [
    ["Open", "opacity, scale .97 × .86 → 1 and 4 px toward the trigger; 2 px blur clears · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Close", "opacity and scale .98 × .94 · 220 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Glide between buttons", "spring, no bounce, 340 ms visual duration, from where it is; the surface reaches its new width first (200 ms), so the label is never cut"],
    ["Label swap", "old: opacity, scale .985, 2 px blur · 220 ms; new, overlapping: 6 px from the direction of travel, on the glide’s spring"],
    ["Keyboard and instant opens", "no unfold or glide; opacity 80 ms"],
    ["Buttons", "tint in 280 ms, out 440 ms; press scale .97 on pointerdown in 120 ms, out 260 ms"],
    ["Reduced motion", "opacity 100 ms only"],
  ],
  rules: [
    "Use a tooltip only to name an icon or show its shortcut; never put essential information in one.",
    "Give every trigger an aria-label matching the tip.",
    "Group adjacent icon buttons in a TooltipToolbar so they share one tooltip.",
  ],
  usage: {
    imports: `import { Bold, Download, Italic } from "lucide-react";
import { Button } from "@/components/moonlit/button";
import { Tooltip, TooltipProvider, TooltipToolbar, TooltipToolbarButton } from "@/components/moonlit/tooltip";`,
    code: `<TooltipProvider>
  <TooltipToolbar aria-label="Formatting">
    <TooltipToolbarButton label="Bold" keys={["⌘", "B"]}>
      <Bold aria-hidden />
    </TooltipToolbarButton>
    <TooltipToolbarButton label="Italic" keys={["⌘", "I"]}>
      <Italic aria-hidden />
    </TooltipToolbarButton>
  </TooltipToolbar>
  <Tooltip label="Download PDF" keys={["⌘", "D"]}>
    <Button size="icon" variant="ghost" aria-label="Download PDF">
      <Download />
    </Button>
  </Tooltip>
</TooltipProvider>`,
  },
};
