import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tree",
  name: "Tree view",
  kind: "Component",
  purpose: "Navigates a real hierarchy of folders and documents.",
  behaviour:
    "Opening a folder draws its branch down from the chevron and lets the children cascade in on short ticks; closing folds it back all at once.",
  file: "registry/moonlit/tree.tsx",
  deps: ["motion"],
  states: [
    { id: "files", label: "Files" },
    { id: "outline", label: "Outline" },
  ],
  checklist: [
    "role=tree, treeitem and group, with aria-level, aria-setsize, aria-posinset and aria-expanded",
    "One tab stop: roving focus remembers the last item",
    "↑ ↓ ← → Home End, typeahead and * follow the WAI-ARIA tree pattern",
    "Expansion, selection and focus each have their own mark",
    "Closing a folder that holds focus returns focus to the folder",
    "Keyboard opens skip the cascade; the children arrive together",
    "44 px rows on touch",
    "Reduced motion: no travel or drawing, children fade in 120 ms",
  ],
  keys: [
    ["↑ ↓", "Previous or next visible item"],
    ["→", "Open a folder, then go to its first child"],
    ["←", "Close a folder, or go to the parent"],
    ["Home End", "First or last visible item"],
    ["Enter Space", "Open or close a folder; choose an item"],
    ["a–z", "Jump to the next item starting with the letters typed"],
    ["*", "Open every folder at this level"],
  ],
  props: [
    ["items", "TreeNode[]", "{ id, label, children?, meta?, textValue?, disabled? }; children makes a folder"],
    ["expanded / defaultExpanded", "string[]", "Open folder ids; onExpandedChange(ids)"],
    ["selected / defaultSelected", "string | null", "The chosen item; onSelectedChange(id)"],
    ["aria-label", "string", "Or aria-labelledby. Required"],
  ],
  motion: [
    ["Group opens", "measured height · spring visualDuration .46 s, bounce 0 · from the keyboard .2 s"],
    ["Cascade", "first six children at 0, 50, 96, 138, 176, 210 ms · opacity and 4 px drop · 440 ms cubic-bezier(.2,.8,.12,1); the rest arrive with the sixth"],
    ["Branches", "rail scaleY from the top, then each tick scaleX 60 ms behind its child · 560 ms · same curve, so the pen finishes last"],
    ["Group closes", "height on a spring .36 s, bounce 0; all children fade together in 220 ms"],
    ["Chevron", "rotate 90° · 360 ms cubic-bezier(.2,.8,.12,1)"],
    ["Selection", "plate glides from the last item · spring .42 s, bounce 0; label ink 360 ms"],
    ["Hover", "row tint 280 ms in, 440 ms out, fine pointers only"],
  ],
  rules: [
    "Use a tree only for a real hierarchy people expand; for one level of links use a list.",
    "Give every node a stable id; ids drive focus, expansion and selection.",
    "Folders open and close; items are chosen. Do not make a folder do both.",
  ],
  usage: {
    imports: `import { Tree, type TreeNode } from "@/components/moonlit/tree";`,
    code: `const files: TreeNode[] = [
  {
    id: "spreads",
    label: "Spreads",
    children: [
      { id: "cover", label: "01 Cover.indd", meta: "4.2 MB" },
      { id: "contents", label: "02 Contents.indd", meta: "1.8 MB" },
    ],
  },
  { id: "notes", label: "Notes.md", meta: "6 KB" },
];

<Tree
  items={files}
  defaultExpanded={["spreads"]}
  defaultSelected="cover"
  aria-label="Project files"
/>`,
  },
};
