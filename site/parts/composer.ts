import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "composer",
  name: "Composer",
  kind: "Component",
  purpose: "Writes and sends a message, with attachments, from the foot of a thread.",
  behaviour:
    "A ruled sheet that grows a line at a time as you write, then scrolls. Enter sends and Shift+Enter breaks the line; a failed send keeps the draft with Retry beside it, and a sent draft lifts off the sheet.",
  file: "registry/moonlit/composer.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "reply", label: "Reply" },
    { id: "attached", label: "With attachments" },
    { id: "failed", label: "Send fails" },
  ],
  checklist: [
    "A native textarea: undo, spellcheck, autofill and dictation all work",
    "Grows a ruled line at a time up to maxRows, then scrolls with its rules; growth never animates",
    "Enter sends, Shift+Enter is a new line, ⌘/Ctrl+Enter also sends; nothing is sent during IME composition",
    "Send is disabled while the draft is empty or over the limit",
    "While sending, the draft is read-only and Send shows its loading plate",
    "A failed send keeps the draft and shows the reason with Retry (role=alert); Retry keeps focus in the draft",
    "Attach, or paste files; each is a removable chip, and removal moves focus to the next chip or the draft",
    "Character count is soft: typing past maxLength is allowed, sending is not, and crossing the limit is announced once",
    "Sent, attached and removed are announced politely",
    "Reduced motion: no lift, travel or scale; fades of 120 ms",
  ],
  keys: [
    ["Enter", "Send"],
    ["Shift + Enter", "New line"],
    ["⌘ / Ctrl + Enter", "Send (or the only way, with sendOn=\"mod-enter\")"],
    ["⌘V / Ctrl+V", "Paste files as attachments"],
    ["Tab", "Attach, Send, then each chip's Remove"],
  ],
  props: [
    ["onSend", "({ text, files }) => void | Promise", "Reject to keep the draft and show Retry"],
    ["value · defaultValue · onValueChange", "string", "The draft"],
    ["files · defaultFiles · onFilesChange", "File[]", "The attachments"],
    ["maxLength", "number", "Soft limit; the hint counts and turns brick past it"],
    ["minRows · maxRows", "number = 2 · 8", "Ruled lines when empty; lines before it scrolls"],
    ["sendOn", "\"enter\" | \"mod-enter\"", "Default \"enter\""],
    ["attach · accept · maxSize · maxFiles", "boolean · string[] · number · number", "Attach is on by default; maxFiles 10"],
    ["label · placeholder", "string", "label is the field's accessible name, default \"Message\""],
    ["errorMessage", "(error) => string", "Default: the error's message, or \"Couldn't send.\""],
  ],
  motion: [
    ["Send press", "Button's depth: the face sets 1 px deeper on pointerdown · 70 ms; back up 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Sending", "the Button's loading plate drifts; the draft dims to muted ink in 400 ms, and comes back the same way if it fails"],
    ["Draft lifts off", "opacity 0, y −8 px, blur 2 px · 520 ms · cubic-bezier(.2,.8,.12,1), while the sheet clears underneath"],
    ["Growth", "none: a ruled line is added as you type"],
    ["Focus", "the sheet's edge inks in by an overlay's opacity · 280 ms; out 440 ms"],
    ["Chip in", "scale .96 → 1 on a spring (bounce 0, visual 400 ms), opacity 340 ms; neighbours close up on the same spring"],
    ["Chip out", "opacity, scale .96, blur 2 px · 220 ms"],
    ["Failure notice", "height on a spring (bounce 0, visual 400 ms), opacity 400 ms; leaves in 280 ms"],
    ["Reduced motion", "opacity only · 120 ms"],
  ],
  rules: [
    "Reject the promise from onSend on failure; the composer keeps the draft and offers Retry.",
    "Give it a label that names what is being written: \"Reply to Ines\", \"Add a note\".",
    "Upload attachments in onSend; the composer ends at selection.",
    "Don't place it inside another form.",
  ],
  usage: {
    imports: `import { Composer } from "@/components/moonlit/composer";`,
    code: `<Composer
  label="Add a note"
  placeholder="Add a note…"
  maxLength={500}
  accept={["application/pdf", "image/*"]}
  onSend={async ({ text, files }) => {
    const res = await fetch("/api/notes", { method: "POST", body: toFormData(text, files) });
    if (!res.ok) throw new Error("The note wasn't saved.");
  }}
/>`,
  },
};
