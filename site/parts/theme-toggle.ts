import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "theme-toggle",
  name: "Theme toggle",
  kind: "Component",
  purpose: "Light, dark or system.",
  behaviour: "The light belongs to it. Going dark, the day draws back into the button you pressed; going light, it spreads out from there. The sun in it becomes the moon as you watch.",
  file: "registry/moonlit/theme-toggle.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "button", label: "Button" },
    { id: "sky", label: "Sky" },
    { id: "segmented", label: "Segmented" },
    { id: "dropdown", label: "Dropdown" },
  ],
  checklist: [
    "No flash on load",
    "Follows the system, or starts in the theme you name on <html>",
    "The button stays live above the change, so its own movement is seen from the first frame",
    "Rapid presses end on the last choice, one change at a time",
    "Fade fallback without View Transitions",
    "Immediate switch under reduced motion and forced colours",
  ],
  keys: [["Enter / Space", "Change the theme"]],
  props: [
    ["variant", "button · sky · segmented · dropdown", "In the sky the sun sets while the moon rises"],
    ["data-default-theme", "light · dark", "On <html>: the theme before anybody has chosen. Without it, the system’s"],
    ["setReinkDefaults", "{ duration }", "Site-wide: how long the light takes"],
  ],
  motion: [
    ["The light", "900 ms, 720 ms below 768 px · from or to the button, with an edge as soft as a fifth of its reach"],
    ["Button", "rays in 420 ms, the bite of the moon 820 ms; back, the rays come out last, over 760 ms"],
    ["Sky", "the sun sets and the moon rises, 900 ms each, 120 ms apart"],
    ["Fallback", "160 ms colour fade without View Transitions"],
    ["Reduced motion", "immediate switch"],
  ],
  rules: ["Mount one toggle per page header."],
  setup: {
    say: "Add its script to the root layout, so a page never opens in the wrong theme first",
    code: `import { themeScript } from "@/components/moonlit/use-theme";

<html lang="en" suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
  </head>`,
  },
  usage: {
    imports: `import { ThemeToggle } from "@/components/moonlit/theme-toggle";`,
    code: `<ThemeToggle />
<ThemeToggle variant="segmented" />`,
  },
};
