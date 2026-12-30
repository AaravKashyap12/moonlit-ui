import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "memory",
  name: "Memory",
  kind: "Component",
  purpose: "Shows someone what an AI knows about them, where each piece came from, and lets them take it back.",
  behaviour:
    "It reads as a few plain sentences about you. Press any of it for the words of yours it came from. What it only worked out is on a dotted line. Take something back and it's blacked out, along with every guess that rested on nothing else, and for a few seconds the bars can be lifted.",
  file: "registry/moonlit/memory.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "you", label: "What it knows" },
    { id: "said", label: "Where it came from" },
    { id: "guess", label: "A guess" },
    { id: "empty", label: "Nothing" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Said and guessed never look the same, and a guess is announced as one",
    "Before anything goes, what would go with it is lit and counted",
    "fallsWith is the same rule with no React in it, for your server",
    "Nothing is reported as forgotten until the time to undo has passed",
    "Each phrase can be put right in the person's own words",
    "Works by keyboard, with Delete to take a phrase back",
    "Reduced motion: the bars are simply there",
  ],
  keys: [
    ["Tab", "From phrase to phrase"],
    ["Enter / Space", "Where it came from"],
    ["Delete", "Take it back"],
    ["Escape", "Let go"],
  ],
  props: [
    ["facts", "{ id, text, from?, guess?, because?, used? }[]", "text is a sentence with the phrase in braces: “You run {a print studio}.”"],
    ["onForget", "(ids) => void", "After the time to undo, with everything that goes"],
    ["onConfirm", "(id) => void", "A guess they say is right"],
    ["onChange", "(id, words) => void", "New words for a phrase"],
    ["grace", "number = 6000", "Milliseconds in which it can be undone"],
    ["defaultHeld", "string", "Start with one in hand"],
    ["fallsWith", "(facts, ids) => ids", "What goes with these, from memory-rests"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Blacking out", "a bar runs along the words, line after line · 520 ms · ease-pen"],
    ["Lifting it", "400 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Really delete it: from what's sent, from search indexes and from backups you control.", "Keep the person's own words with every fact, or call it a guess.", "Write in the second person, as you'd say it to their face."],
  usage: {
    imports: `import { Memory } from "@/components/moonlit/memory";`,
    code: `<Memory
  facts={[
    { id: "studio", text: "You run {a print studio in Leeds}.", from: { quote: "I run a small print studio in Leeds.", when: "4 November" } },
    { id: "early", text: "You probably {start before eight}.", guess: true, because: ["studio"] },
  ]}
  onForget={forget}
/>`,
  },
};
