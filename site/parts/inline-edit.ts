import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "inline-edit",
  name: "Inline edit",
  kind: "Component",
  purpose: "Renames a title or short value where it stands.",
  behaviour: "The words stay exactly where they are and a fine writing rule is drawn out under them from the point you clicked; the save shows Saving… then a pen tick.",
  file: "registry/moonlit/inline-edit.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "default", label: "Enter to save" },
    { id: "confirm", label: "Save and Cancel" },
    { id: "failed", label: "Save fails" },
  ],
  checklist: [
    "The field has the text's exact metrics, so nothing moves",
    "A click puts the caret where you clicked; Enter or Space on the text selects it all",
    "Enter saves, Escape cancels; both return focus to the text",
    "Leaving the field drops a changed draft by default (blurBehavior)",
    "Saving and saved states, announced politely; a failed save rolls back and offers to retry",
    "Empty values are refused unless allowEmpty; validate adds your own rule",
    "Enter is ignored while an IME is composing",
  ],
  keys: [
    ["Enter / Space", "On the text: edit, all selected"],
    ["Enter", "Save"],
    ["Esc", "Cancel and return focus"],
  ],
  props: [
    ["label", "string", "Accessible name, such as “Project name”"],
    ["value · defaultValue", "string", ""],
    ["onSave", "(next) => void | Promise", "Return a promise to show Saving…; reject to roll back"],
    ["confirm", "boolean", "Explicit Save and Cancel buttons"],
    ["blurBehavior", "\"cancel\" | \"save\"", "Default \"cancel\""],
    ["validate · allowEmpty", "", ""],
    ["as · textClassName", "", "Keep a heading a heading; set its type"],
  ],
  motion: [
    ["Writing rule", "1 px, drawn out from the click point (start edge for keys) · scale 0 → 1 · 640 ms cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off by opacity in 440 ms"],
    ["Saving", "the new words ease to 55% opacity as “Saving…” fades in · 400 ms"],
    ["Saved tick", "pen tick drawn once · 360 ms cubic-bezier(.4,.1,.12,1); the note is held 1.8 s, then dries off in 440 ms"],
    ["Hover", "4% tint behind the text, pencil fades in · in 280 ms, out 440 ms"],
  ],
  rules: [
    "Use it for values that are read far more often than changed; use a form when several fields save together.",
    "Always pass `label`; the visible text is not a name for the field.",
    "Keep the default blur behaviour unless saving on blur is what people expect there.",
  ],
  usage: {
    imports: `import { InlineEdit } from "@/components/moonlit/inline-edit";`,
    code: `<InlineEdit
  as="h2"
  label="Project name"
  defaultValue="Spring catalogue"
  onSave={(name) => fetch("/api/project", { method: "PATCH", body: JSON.stringify({ name }) })}
  textClassName="text-2xl font-semibold"
/>`,
  },
};
