import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "file-library",
  name: "File library",
  kind: "Section",
  wide: true,
  purpose: "A folder that knows which of the six posters is the real one.",
  behaviour:
    "Files whose names differ only by “final”, “v2”, “copy” and the like are put in one pile, with the newest on top. Press a pile and it is spread out in the order it was made. If the one called final isn’t the last, it says so. Say which is the real one, take out what doesn’t belong, or put the rest away.",
  file: "registry/moonlit/file-library.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "piles", label: "In piles" },
    { id: "open", label: "A pile, spread out" },
    { id: "files", label: "Every file" },
    { id: "tidy", label: "Nothing to pile" },
  ],
  checklist: [
    "Leaves names that only look alike alone: IMG_2041 and IMG_2042 are two photographs",
    "Finds the same file saved twice, if you give it a checksum",
    "Nothing is renamed, moved or deleted. A pile is only a way of looking",
    "Every guess can be put right, and stays right",
    "The papers go from where they lay to where they lie next",
  ],
  keys: [
    ["Enter · Space", "Spreads a pile out, or gathers it"],
    ["Tab", "From one version to the next, and what can be done"],
  ],
  props: [
    ["files", "LibraryFile[]", "name, modified, who, size, hash, a picture and its shape"],
    ["defaultView", "\"things\" | \"files\"", ""],
    ["defaultOpen", "string", "A pile to begin with, by its name in small letters"],
    ["onOpenFile, onReal, onApart", "(file) => void", ""],
    ["onAway", "(files, away) => void", "The older ones, put away or taken out"],
    ["locale", "string", ""],
  ],
  motion: [
    ["The papers", "go from the pile to their places and back · 640 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Under a pointer", "a pile loosens a little · 520 ms"],
    ["Reduced motion", "they are simply where they are"],
  ],
  rules: [
    "Give real pictures of the files. Telling two versions apart is the whole point.",
    "If somebody says a file is something else, remember it: pass pile next time.",
  ],
  usage: {
    imports: `import { FileLibrary } from "@/components/moonlit/file-library";`,
    code: `<FileLibrary
  files={[
    { id: "1", name: "poster FINAL.pdf", modified: new Date("2026-12-08"), who: "Ines", picture: <img src="/1.png" alt="" /> },
    { id: "2", name: "poster v3 edited.pdf", modified: new Date("2026-12-16"), who: "Tomas", picture: <img src="/2.png" alt="" /> },
    { id: "3", name: "guest list.csv", modified: new Date("2026-12-04") },
  ]}
  onOpenFile={(file) => open(file.id)}
/>`,
  },
};
