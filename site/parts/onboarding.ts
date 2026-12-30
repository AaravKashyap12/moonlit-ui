import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "onboarding",
  name: "Onboarding",
  kind: "Section",
  wide: true,
  purpose: "A first screen with one box in it: paste anything, and it becomes a workspace.",
  behaviour:
    "Paste an email, a list or last week's notes as they are. Each line goes to its place while you watch: people to people, dates to dates in the order they come, jobs to whoever they were given to. What it couldn't read is kept as a note, and anything it got wrong is moved with one press.",
  file: "registry/moonlit/onboarding.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "mess", label: "A mess" },
    { id: "blank", label: "An empty box" },
  ],
  checklist: [
    "Reads addresses, names, days in most ways of writing them, lists, and “Mei to send…”",
    "Everything is read on the page itself; nothing is sent anywhere",
    "Nothing is thrown away: a line it can't read becomes a note",
    "The pasted text stays beside the result, so the two can be compared",
    "Bring your own reader, and it can take its time",
  ],
  keys: [["⌘ Enter", "Sort it out"]],
  props: [
    ["onDone", "({ name, items }) => void", "The workspace: each item has a kind, its text, and an email, a day or a person where there was one"],
    ["read", "(text) => Sorted | Promise<Sorted>", "Your own reader, in place of the one that comes with it"],
    ["defaultText", "string", "What is in the box at first. Give it \"\" for an empty one"],
    ["title, sub, action", "ReactNode, ReactNode, string", ""],
    ["readMess", "(text) => Sorted", "The reader by itself, from the same file"],
  ],
  motion: [
    ["A line", "travels to its place · 620 ms · cubic-bezier(.2,.8,.12,1), one every 130 ms"],
    ["Reduced motion", "everything is in its place at once"],
  ],
  rules: [
    "Start with the box empty, and offer an example beside it, not in it.",
    "Ask only for what you can't read here, and ask for it later.",
  ],
  usage: {
    imports: `import { Onboarding } from "@/components/moonlit/onboarding";`,
    code: `<Onboarding defaultText="" onDone={({ name, items }) => createWorkspace(name, items)} />`,
  },
};
