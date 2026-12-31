import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "upload",
  name: "Upload queue",
  kind: "Component",
  purpose: "Tracks several files in flight and recovers the ones that fail.",
  behaviour:
    "Each row’s rule is its progress: ink fills along it on a spring, finished rows settle with a drawn tick, and a failed row says why and offers Retry in place.",
  file: "registry/moonlit/upload-queue.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [{ id: "queue", label: "Queue" }],
  checklist: [
    "Each row has a progressbar named by its file, with “Waiting”, “Uploaded” and “Failed at 62%” as value text",
    "Outcomes are announced politely, then one summary when the queue settles",
    "The failure reason is written in the row, not hidden in a tooltip",
    "Retry and Cancel act on one file; focus moves to whatever replaces the pressed control",
    "The ink never runs ahead of the bytes: critically damped, no overshoot",
    "Status text keeps its width: tabular figures, one line",
    "Reduced motion: the ink jumps, the tick appears without drawing, swaps fade",
  ],
  keys: [
    ["Tab", "Move between Cancel and Retry controls"],
    ["Enter Space", "Cancel or retry that file"],
  ],
  props: [
    ["items", "UploadItem[]", "{ id, name, size (bytes), progress 0–1, status, error? }"],
    ["status", "“queued” | “uploading” | “done” | “error”", "Mark done only when the server confirms"],
    ["onRetry", "(id) => void", "Set that file back to uploading from 0"],
    ["onCancel", "(id) => void", "Remove that file from items"],
    ["aria-label", "string", "Name the list, e.g. “Uploads”"],
  ],
  motion: [
    ["Ink", "scaleX on a 2 px rule · spring k170 c26, critically damped · ~700 ms; retry rewinds on k260 c32.5"],
    ["Done", "the last stretch lands on k230 c30.5 (~500 ms); the moment it lands the pen draws the tick (640 ms cubic-bezier(.5,0,.12,1)) while the ink sets back into the rule (opacity 760 ms, 120 ms behind)"],
    ["Failed", "ink turns brick in 360 ms and holds where it stopped"],
    ["Status text", "out 220 ms (opacity, scale .985, 2 px blur) · in 400 ms cubic-bezier(.2,.8,.12,1)"],
    ["Action swap", "icon scale .8 → 1, blur 3 → 0, spring .36 s bounce 0; Retry from .96 with 2 px blur"],
    ["Removed row", "fades 200 ms and folds away on a spring .44 s, bounce 0; whatever holds the list closes up with it"],
  ],
  rules: [
    "Only mark a file done when the server has it; the tick means saved.",
    "Write the failure as what happened and what was kept: “Connection lost. Nothing was saved.”",
    "Keep the file in the list after a failure so Retry stays where the person is looking.",
  ],
  usage: {
    imports: `import { useState } from "react";
import { UploadQueue, type UploadItem } from "@/components/moonlit/upload-queue";`,
    code: `const [items, setItems] = useState<UploadItem[]>([
  { id: "a", name: "cover-final.tif", size: 92_400_000, progress: 0.4, status: "uploading" },
  { id: "b", name: "plates-cmyk.pdf", size: 212_000_000, progress: 0.62, status: "error",
    error: "Connection lost. Nothing was saved." },
]);

<UploadQueue
  aria-label="Uploads"
  items={items}
  onRetry={(id) => restart(id)}
  onCancel={(id) => setItems((all) => all.filter((f) => f.id !== id))}
/>`,
  },
};
