import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "file",
  name: "File drop",
  kind: "Component",
  purpose: "Takes files by drag, paste or Browse, and lists what was added.",
  behaviour:
    "While a file it can take is held over it, a hairline draws itself around the edge and the surface inhales; a file it can't take gets one small shake and a plain reason. Accepted files slip out underneath as thin cards.",
  file: "registry/moonlit/file-drop.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "files", label: "Attachments" },
    { id: "image", label: "One image" },
  ],
  checklist: [
    "Images show themselves in their row",
    "Browse is always visible; the whole target also opens the chooser for a pointer",
    "Paste files while focus is inside",
    "Type and size limits said up front and in every refusal, in plain words",
    "During a drag only the type is known; size is checked on drop",
    "Duplicates are skipped; maxFiles is enforced, and 1 replaces the file",
    "Every add, refusal and removal is announced politely",
    "Removing a card moves focus to the next card, or back to Browse",
    "Reduced motion: no inhale, no shake, no travel; fades only",
  ],
  keys: [
    ["Tab", "Reach Browse, then each Remove"],
    ["Enter / Space", "Browse, or remove the focused file"],
    ["⌘V / Ctrl+V", "Paste files"],
  ],
  props: [
    ["value · defaultValue · onValueChange", "File[]", "Newest first"],
    ["accept", "string[]", "MIME types and extensions: ['application/pdf', 'image/*', '.fig']"],
    ["acceptLabel", "string", "How to say the types in a sentence; derived when omitted"],
    ["maxSize · maxFiles", "number", "Bytes and count"],
    ["onReject", "(rejections: { file, reason }[]) => void", ""],
    ["title", "string", "The line in the target"],
  ],
  motion: [
    ["Edge draws in", "stroke-dashoffset 1 → 0 around the edge · 640 ms · cubic-bezier(.2,.8,.12,1); lets go in 440 ms"],
    ["Inhale", "surface scale 1 → 1.012 and a deeper tint (pseudo-element opacity) · 520 ms; exhale 440 ms; text never scales"],
    ["Refusal", "one shake, translate −4 / 3 / −2 / 1 px · 420 ms, each swing eased (a one-shot); the reason crossfades in place of the hint"],
    ["Hint ↔ reason", "old leaves in 220 ms (opacity, scale .985, blur 2 px); new arrives on a spring (bounce 0, visual 400 ms) from y 3 px"],
    ["Card slips in", "y −8 px, scale .98 → 1, spring (bounce .08, visual 440 ms); stagger 45 ms, at most 6"],
    ["Card leaves", "opacity, scale .985, blur 2 px · 220 ms; its place folds away on the same spring, and whatever holds the list with it"],
    ["Remove press", "scale .96 on pointerdown · 100 ms; releases over 260 ms"],
  ],
  rules: [
    "Say the limits before the drop, in the hint, not only after a refusal.",
    "Pass acceptLabel when the MIME list would read badly in a sentence.",
    "Upload in your own code: this part ends at selection.",
  ],
  usage: {
    imports: `import { useState } from "react";
import { FileDrop } from "@/components/moonlit/file-drop";`,
    code: `function Attachments() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <FileDrop
      value={files}
      onValueChange={setFiles}
      accept={["application/pdf", "image/png", "image/jpeg"]}
      acceptLabel="PDF, PNG or JPG"
      maxSize={20_000_000}
      maxFiles={6}
    />
  );
}`,
  },
};
