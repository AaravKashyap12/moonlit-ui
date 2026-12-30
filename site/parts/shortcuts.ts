import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "shortcuts",
  name: "Shortcuts",
  kind: "Component",
  purpose: "Shows every keyboard shortcut an app has, on a keyboard.",
  behaviour:
    "Each key says what it does. Hold ⌘ or ⇧ and they change to what they do with it. Press any key and it is told to you large, and not done, so you can try them all.",
  file: "registry/moonlit/shortcuts.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
  ],
  checklist: [
    "Answers “what does this key do?” as well as “which key does this?”",
    "Nothing is done while it is open: a key only says what it would do",
    "The number on ⌘ and ⇧ is how many more there are behind each",
    "The modifiers can be pressed on the screen too, and stay down until pressed again",
    "⌘ on a Mac and Ctrl elsewhere, from the same list",
    "Opens with ? unless somebody is typing",
    "On a phone, where there is no keyboard, it is a list",
    "A screen reader gets the whole list, and hears each key as it is pressed",
  ],
  keys: [
    ["?", "Open it"],
    ["Any key", "Say what it does"],
    ["⌘ · ⇧ · ⌥", "Held: what the keys do with it"],
    ["Esc", "Close"],
  ],
  props: [
    ["shortcuts", "{ keys, label }[]", "keys: [\"mod\", \"K\"]. mod is ⌘ on a Mac and Ctrl elsewhere"],
    ["title", "string = \"What the keys do\"", "Over the board"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is there"],
    ["hotkey", "string | null = \"?\"", "What opens it"],
    ["container", "HTMLElement", "Keeps it inside one element"],
  ],
  motion: [
    ["Board", "comes up 22 px over 520 ms"],
    ["Keys changing", "at once, with the words fading in over 340 ms"],
    ["A key pressed", "goes down 1.5 px at once, and comes up with the real one"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "One to three short words on a key: “Archive”, “New note”.",
    "Give single letters to what people do most.",
    "Keep to what the browser leaves you: ⌘T and ⌘W are not yours.",
    "Say it in one place: make this list the one your app listens from.",
  ],
  usage: {
    imports: `import { Shortcuts } from "@/components/moonlit/shortcuts";`,
    code: `<Shortcuts
  shortcuts={[
    { keys: ["N"], label: "New note" },
    { keys: ["E"], label: "Archive" },
    { keys: ["mod", "K"], label: "Find anything" },
    { keys: ["mod", "shift", "Z"], label: "Redo" },
  ]}
/>`,
  },
};
