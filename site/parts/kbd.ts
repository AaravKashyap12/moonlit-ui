import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "kbd",
  name: "Shortcut keys",
  kind: "Component",
  purpose: "Shows a keyboard shortcut beside the action it runs.",
  behaviour:
    "Keycaps cut like metal sorts. When the shortcut is really pressed anywhere on the page, the caps sink 1.5 px onto their base, their shadow collapses, and each rises as its key is let go.",
  file: "registry/moonlit/kbd.tsx",
  deps: [],
  states: [
    { id: "actions", label: "Actions" },
    { id: "labels", label: "Labels" },
  ],
  checklist: [
    "Native kbd elements, nested for a chord, with the full key names for screen readers",
    "mod is ⌘ on Mac and Ctrl elsewhere; glyphs follow the platform after hydration",
    "Presses only when the whole chord matches, with exactly its modifiers",
    "Each cap rises when its own key is released; a quick tap is held 90 ms so it can be seen",
    "Bare keys (E, /) are ignored while typing in a field; chords with ⌘, Ctrl or Alt still count",
    "static makes a plain label; onTrigger makes it the shortcut’s handler",
    "Reduced motion: no travel, the shadow fades",
  ],
  keys: [["The shown shortcut", "Presses the caps"]],
  props: [
    ["KbdShortcut", "keys: string[]", "mod, shift, alt, ctrl, cmd, enter, esc, tab, space, arrows, or a character"],
    ["static", "boolean", "Never reacts to the keyboard"],
    ["onTrigger", "(event) => void", "Runs the action and prevents the browser default"],
    ["pressed", "boolean", "Press the caps from outside"],
    ["size", "sm · md", "19 or 22 px tall"],
    ["Kbd", "kbd props + pressed, size", "One cap"],
  ],
  motion: [
    ["Press", "face translate 0 → 1.5 px · 60 ms · cubic-bezier(.23,1,.32,1); shadow opacity 1 → 0 · 60 ms"],
    ["Release", "per key, on --moon-ease-thud · 390 ms; shadow back over 360 ms, the legend’s ink over 440 ms"],
    ["Hold", "at least 90 ms down, so a fast tap still shows"],
    ["Reduced motion", "no travel; shadow and legend colour by opacity · 100 ms"],
  ],
  rules: [
    "Only show a shortcut that really works on that page.",
    "Put modifiers first, in the platform’s order: ⌃ ⌥ ⇧ ⌘ on Mac.",
    "Use static for shortcuts listed in help text or docs, where the page doesn’t handle them.",
  ],
  usage: {
    imports: `import { KbdShortcut } from "@/components/moonlit/kbd";`,
    code: `<button onClick={archive}>
  Archive <KbdShortcut keys={["E"]} size="sm" onTrigger={archive} />
</button>
<KbdShortcut keys={["mod", "K"]} />
<KbdShortcut keys={["shift", "?"]} static />`,
  },
};
