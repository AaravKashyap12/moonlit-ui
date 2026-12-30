import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "log-viewer",
  name: "Log viewer",
  kind: "Component",
  purpose: "Follows a log, and folds the lines that say the same thing into one.",
  behaviour:
    "Fold it and hundreds of lines slide together into the few sentences they really are. What differed between them becomes a gap that says how it varied, and a strip shows when each one was said.",
  file: "registry/moonlit/log-viewer.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "live", label: "As it comes" },
    { id: "folded", label: "Folded" },
    { id: "empty", label: "Nothing yet" },
  ],
  checklist: [
    "Lines are the same if they match once numbers, ids and quoted words are taken out",
    "An amount says its range, such as 14 to 193 ms; an id says how many there were",
    "All the strips share one stretch of time, so what happened together lines up",
    "Kinds stay in the order they first appeared, so something new arrives at the end",
    "It follows the newest line only while you are at the end; scroll up and it waits, and counts what you missed",
    "Find, and show or hide each level; the counts of lines and kinds keep up",
    "Press a sentence for its last few lines, or a line to read all of it",
    "The log isn't read out as it arrives, which would never stop; it can be walked with the arrow keys",
    "Reduced motion: it folds at once",
  ],
  keys: [
    ["Tab", "To the search, the levels, Fold, then the list"],
    ["↑ ↓", "Line by line"],
    ["Home / End", "First or last line"],
    ["Enter", "Open the line, or the sentence"],
  ],
  props: [
    ["lines", "LogLine[]", "id, at, level, text; oldest first, new ones at the end"],
    ["label", "string", "Names the log"],
    ["folded / defaultFolded / onFoldedChange", "boolean", "Lines that say the same thing are written once"],
    ["height", "number = 344", "Of the list, in pixels"],
    ["empty", "ReactNode", "Shown before anything has been logged"],
  ],
  motion: [
    ["Folding", "each line you can see slides to its sentence · 600 ms · cubic-bezier(.77,0,.175,1); the sentences come up as they arrive"],
    ["Unfolding", "the same, the other way"],
    ["New lines", "no motion: this happens all day"],
  ],
  rules: [
    "Write logs as sentences with the varying parts as numbers, ids or quoted words, and they fold by themselves.",
    "Times are shown in UTC.",
    "It draws the latest 1,500 lines. Keep the rest on the server.",
  ],
  usage: {
    imports: `import { LogViewer } from "@/components/moonlit/log-viewer";`,
    code: `<LogViewer
  label="Orders service log"
  lines={[
    { id: "1", at: "2026-12-30T14:02:11Z", level: "info", text: "GET /orders/1043 200 in 38ms" },
    { id: "2", at: "2026-12-30T14:02:13Z", level: "info", text: "GET /orders/7721 200 in 112ms" },
    { id: "3", at: "2026-12-30T14:02:14Z", level: "error", text: "Payment 4410 failed: could not reach the bank after 3 tries" },
  ]}
/>`,
  },
};
