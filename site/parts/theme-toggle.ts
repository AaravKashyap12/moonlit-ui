import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "theme-toggle",
  name: "Theme toggle",
  kind: "Component",
  purpose: "Light, dark or system.",
  behaviour: "Re-inks the page: a slim ink roller crosses it, and the new theme is laid down right behind its edge.",
  file: "registry/moonlit/theme-toggle.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "roller", label: "Roller" },
    { id: "sky", label: "Sky" },
    { id: "segmented", label: "Segmented" },
    { id: "dropdown", label: "Dropdown" },
  ],
  checklist: [
    "No flash on load",
    "System preference followed",
    "The new sheet and the roller move as one edge, both directions",
    "Rapid presses converge on the last choice, one roll at a time",
    "Fade fallback without View Transitions",
    "Immediate switch under reduced motion and forced colours",
  ],
  keys: [["Enter / Space", "Re-ink"]],
  props: [
    ["variant", "roller · sky · segmented · dropdown", "sky is a sun that turns into the moon"],
    ["setReinkDefaults", "{ duration }", "Site-wide roller options"],
  ],
  motion: [
    ["Re-ink", "640 ms, 500 ms below 768 px · cubic-bezier(.65,0,.35,1) · 12 px drum, the sheet 2 px under it, 24 px overscan"],
    ["Button", "on hover the disc turns a quarter · 640 ms · cubic-bezier(.2,.8,.12,1); presses to .97 in 160 ms, back up over 260 ms"],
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
