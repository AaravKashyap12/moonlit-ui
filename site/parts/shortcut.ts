import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "shortcut",
  name: "Shortcut recorder",
  kind: "Component",
  purpose: "Sets a keyboard shortcut, and shows which keys are still free before you try one.",
  behaviour:
    "Hold ⌘ and the keys that are free with it stand up on a small keyboard; those in use stay down with a dot. Point at one and it says what has it. Press the keys, or tap the drawn ones.",
  file: "registry/moonlit/shortcut-recorder.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "set", label: "Set" },
    { id: "empty", label: "None yet" },
    { id: "clash", label: "Used twice" },
  ],
  checklist: [
    "Shows what is free as soon as a modifier is held, and changes as you add Shift or Option",
    "Says which command has a key, and lets you take it from there",
    "Marks the ones the browser keeps for itself",
    "A letter alone is refused, and it says what to hold with it",
    "Goes by the key, not by what Shift or Option make of it",
    "Can be set by tapping the drawn keys, so a phone will do",
    "Tab still leaves, Escape stops, Backspace alone removes the shortcut",
    "Shows ⌘ on a Mac and Ctrl elsewhere, from the same value",
    "The field says the shortcut in words, and the answer is read out",
    "Reduced motion: keys are up or down, and nothing travels",
  ],
  keys: [
    ["Enter · Space", "Start"],
    ["Any keys", "Record them"],
    ["Backspace", "Remove the shortcut"],
    ["Escape", "Stop, and keep the old one"],
  ],
  props: [
    ["label", "string", "Required. What it does: Open search"],
    ["value, defaultValue, onValueChange", "string", "“mod+shift+k”. mod is ⌘ on a Mac and Ctrl elsewhere; an empty string is none"],
    ["taken", "{ keys, label }[]", "Shortcuts in use, and by what"],
    ["onTake", "(from) => void", "Someone took one that was in use: clear it from the other command"],
    ["browser", "boolean = true", "Mark the ones the browser keeps"],
  ],
  motion: [
    ["Holding a modifier", "free keys rise 1 px over 260 ms, 9 ms later for each key of distance"],
    ["A key going down", "70 ms"],
    ["Recorded", "the caps drop into the field, 45 ms apart, with a small thud"],
    ["Waiting", "one dot breathes while it records, and only then"],
  ],
  rules: [
    "Pass every shortcut in your app, not only the ones people can change.",
    "Show the shortcut beside its command in menus as well, with Kbd.",
    "Don’t use a letter alone: people who speak to their computer set those off by accident.",
  ],
  usage: {
    imports: `import { ShortcutRecorder } from "@/components/moonlit/shortcut-recorder";`,
    code: `<ShortcutRecorder
  label="Open search"
  defaultValue="mod+k"
  taken={[{ keys: "mod+s", label: "Save" }]}
  onValueChange={save}
/>`,
  },
};
