import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "what-it-read",
  name: "What it read",
  kind: "Component",
  purpose: "Shows which pages of your files it opened, and which it never looked at.",
  behaviour:
    "Every page of every file is a small sheet: inked where it read, blank where it never opened, and standing out of the row where the answer came from. Point at one and it says which page it is and from what part. Draw across blank ones and it reads those too.",
  file: "registry/moonlit/what-it-read.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "contract", label: "Two long files" },
    { id: "short", label: "All of it" },
    { id: "trouble", label: "Trouble" },
    { id: "huge", label: "Very many pages" },
    { id: "empty", label: "Nothing" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "A page counts as read only when it was read in full; skimmed is said apart",
    "With very many pages a sheet stands for several, and is only as good as the worst read of them",
    "Pages that couldn’t be read, and files that couldn’t be opened, say so",
    "A finger drawn along the pages chooses; drawn up or down, the page scrolls",
    "There’s no gap between two sheets for a finger to fall into",
    "The time it says is for the pages not read yet, and not for all you drew across",
  ],
  keys: [
    ["Tab", "To the pages of each file"],
    ["← →", "From page to page; Shift takes in more"],
    ["Page Up, Page Down", "Ten pages at a time"],
    ["Enter", "Choose them, then read them"],
    ["Escape", "Leave them"],
  ],
  props: [
    ["files", "ReadFile[]", "id, name, pages, and ranges: read, skimmed, lost, asked; used; parts; error"],
    ["onRead", "(file, [from, to]) => void", "Without it, pages can’t be chosen"],
    ["onOpen", "(file, page) => void", "Puts Open beside a single page"],
    ["each", "number", "Seconds a page takes it · 1.5"],
    ["pagesRead, pagesLeft", "(file, range?) => number", "From pages-read, without React"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["A page read", "inks in · 440 ms · ease-quiet"],
    ["Under the pointer", "lifts at once, settles in 400 ms"],
    ["Reduced motion", "none"],
  ],
  rules: ["Give it what was really opened, from your own reader, and never what the model says it read.", "Name the parts if the file has them: “not opened” means more with “Ending it early” beside it."],
  usage: {
    imports: `import { WhatItRead } from "@/components/moonlit/what-it-read";`,
    code: `<WhatItRead
  files={[
    {
      id: "lease", name: "lease.pdf", pages: 212,
      read: [[1, 6], [41, 46]], skimmed: [[7, 12]], used: [3, 44],
      parts: [{ title: "Payment", from: 41 }],
    },
  ]}
  onRead={(file, [from, to]) => readMore(file, from, to)}
/>`,
  },
};
