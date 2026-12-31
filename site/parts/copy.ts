import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "copy",
  name: "Copy button",
  kind: "Component",
  purpose: "Copies a value to the clipboard and says whether it worked.",
  behaviour: "A carbon copy: the top sheet slides off, a tick is drawn on it and the words turn over into “Copied”, letter by letter, only once the clipboard write has really succeeded.",
  file: "registry/moonlit/copy-button.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "default", label: "Install & code" },
    { id: "variants", label: "Icon & label" },
    { id: "failed", label: "Refused" },
  ],
  checklist: [
    "Success only after the clipboard write resolves",
    "Refused or missing clipboard shows Failed, not Copied",
    "Outcome announced in a polite status region",
    "Labelled variant keeps its width while the words turn",
    "Icon-only variant is named",
    "44 px hit area on touch",
    "Turns back from wherever it is if the state changes halfway",
    "Reduced motion: the final mark and word, with a short fade",
    "On a data-copy-surface, the edge inks once on success, never on failure",
  ],
  keys: [
    ["Tab", "Focus"],
    ["Enter / Space", "Copy"],
  ],
  props: [
    ["value", "string · () => string | Promise<string>", "A function that throws or rejects shows the failed state"],
    ["variant", "icon · label", "icon is 32 px, with “Copied” turning in beside it; label shows words that turn into “Copied”"],
    ["children", "string = “Copy”", "The label variant’s resting words"],
    ["label", "string = “Copy”", "Accessible name; start it with the visible word"],
    ["duration", "number = 2200", "ms before it returns to rest"],
    ["onCopied, onError", "(text) => void · (error) => void", ""],
    ["data-copy-surface", "attribute on an ancestor", "That bar or block’s edge inks once on success"],
    ["--copy-tag-surface", "colour = var(--card)", "What the icon’s “Copied” sits on; match the surface behind the button"],
  ],
  motion: [
    ["Words turn over", "each letter rolls up one line and the next takes its place · 760 ms · cubic-bezier(.42,0,.1,1) · 24 ms apart, at most 240 ms across the word"],
    ["Sheet slides off", "2.25, −2.25 px (≈3 px) · 440 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Tick is drawn", "380 ms, after the sheet has started moving (140 ms)"],
    ["Press", "scale .97 on pointerdown · 140 ms; comes back up over 260 ms"],
    ["Surface edge", "on success the data-copy-surface edge inks once and dries: up in ~180 ms, gone by 760 ms, opacity only"],
    ["Returns", "after 2.2 s · the words turn back the same way, the sheet returns in 520 ms"],
    ["Interrupted", "transitions only, so every step reverses from where it is"],
  ],
  rules: [
    "Keep feedback on the button; don’t add a toast for an ordinary copy.",
    "Name icon-only buttons by what they copy: “Copy install command”.",
    "Keep the copied value visible and selectable, so a refused write has a way out.",
  ],
  usage: {
    imports: `import { CopyButton } from "@/components/moonlit/copy-button";`,
    code: `<CopyButton value="INV-2041" label="Copy invoice number" />
<CopyButton value="INV-2041" variant="label">Copy invoice number</CopyButton>

{/* the bar's edge inks once when the copy succeeds */}
<div data-copy-surface className="flex items-center gap-3 rounded-[10px] border pl-3.5 pr-1.5">
  <code className="flex-1 truncate">{command}</code>
  <CopyButton value={command} variant="label" label="Copy install command" />
</div>`,
  },
};
