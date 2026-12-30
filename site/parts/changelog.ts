import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "changelog",
  name: "Changelog",
  kind: "Section",
  wide: true,
  purpose: "What changed, and what stands between your version and the latest.",
  behaviour:
    "Say which version you have. A line is drawn under everything you have missed, what you already have folds away, and the changes you must make by hand are gathered from every release in between into one list to tick off, beside the command that does the rest. Looking down the list of versions shows it before you choose.",
  file: "registry/moonlit/changelog.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "all", label: "Everything" },
    { id: "since", label: "Since 3.9.1" },
  ],
  checklist: [
    "Reads as an ordinary changelog until you say what you have",
    "Things to change by hand come first, oldest first, with the code before and after",
    "What you already have is folded, not gone: press its title to read it",
    "How far behind you are is announced when it changes",
    "Long lines of code scroll inside themselves, never the page",
  ],
  keys: [
    ["↑ ↓", "In the list of versions: see what each would mean"],
    ["Space", "Tick a change as done"],
  ],
  props: [
    ["releases", "Release[]", "Newest first: version, date, title, text and changes"],
    ["changes[].kind", "\"new\" | \"better\" | \"fixed\" | \"breaks\"", "A change that breaks things can carry was and now: the code before and after"],
    ["have, defaultHave, onHaveChange", "string | null", "The version someone has. Remember it for them"],
    ["command", "(from, to) => string", "The command that takes them to the latest"],
    ["title, sub, locale", "string, ReactNode, string", ""],
  ],
  motion: [
    ["Folding", "each release opens and closes by its own height · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Counts", "digits roll · 520 ms"],
    ["Reduced motion", "things fade, nothing moves"],
  ],
  rules: [
    "Write each change for the person who will meet it, not for the person who made it.",
    "Mark anything that needs work with kind \"breaks\", however small, and give the code.",
    "If you know the version someone has, pass it as have.",
  ],
  usage: {
    imports: `import { Changelog } from "@/components/moonlit/changelog";`,
    code: `<Changelog
  releases={releases}
  defaultHave={installedVersion}
  command={(from, to) => \`npm install your-package@\${to}\`}
/>`,
  },
};
